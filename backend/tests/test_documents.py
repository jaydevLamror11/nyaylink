import datetime as dt
import io
import uuid
import zipfile

import pytest
from sqlalchemy import select, text

from app.core import crypto
from app.core.config import get_settings
from app.models import AdvocateProfile, Document, Lead
from app.services.filetypes import DOCX_MIME, detect_mime
from tests.helpers import make_advocate, sign_in_advocate

PDF = b"%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n" + b"A secret clause about the tenant. " * 20
PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64
JPG = b"\xff\xd8\xff\xe0" + b"\x00" * 64


def make_docx() -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("[Content_Types].xml", "<Types/>")
        z.writestr("word/document.xml", "<w:document/>")
    return buf.getvalue()


def body(name="plea.pdf", mime="application/pdf", size=len(PDF), **extra):
    return {"fileName": name, "mimeType": mime, "sizeBytes": size, **extra}


async def advocate(client, sm, **kw):
    profile_id, user_id, email = await make_advocate(sm, **kw)
    await sign_in_advocate(client, email)
    return profile_id, user_id


async def upload(client, fake_s3, data=PDF, name="plea.pdf", mime="application/pdf", **extra):
    """upload-url -> PUT -> complete. Returns (document id, complete response)."""
    r = await client.post("/documents/upload-url", json=body(name, mime, len(data), **extra))
    assert r.status_code == 201, r.text
    info = r.json()
    key = info["uploadUrl"].split("/documents/", 1)[1].split("?", 1)[0]
    fake_s3.upload(key, data)
    return info["documentId"], await client.post(f"/documents/{info['documentId']}/complete")


# ---- upload-url -------------------------------------------------------------

async def test_upload_url_returns_a_presigned_put_for_an_incoming_key(client, sm, fake_s3):
    await advocate(client, sm)
    r = await client.post("/documents/upload-url", json=body())
    assert r.status_code == 201
    d = r.json()
    assert d["method"] == "PUT" and d["expiresIn"] == 600 and d["headers"] == {"Content-Type": "application/pdf"}
    assert "/documents/incoming/" in d["uploadUrl"] and "expires=600" in d["uploadUrl"]
    async with sm() as s:
        row = (await s.execute(select(Document))).scalar_one()
    assert row.status == "pending" and row.object_key.startswith("incoming/") and row.encrypted_data_key is None
    assert fake_s3.keys() == []  # nothing is written by this call


@pytest.mark.parametrize("name,mime", [
    ("a.exe", "application/octet-stream"), ("a.txt", "text/plain"), ("a.pdf", "image/png"),
    ("a.png", "application/pdf"), ("a", "application/pdf"), ("a.webp", "image/webp"),
])
async def test_upload_url_rejects_other_types_and_mismatched_names(client, sm, name, mime):
    await advocate(client, sm)
    r = await client.post("/documents/upload-url", json=body(name, mime))
    assert r.status_code == 415 and r.json()["error"]["code"] == "file_type"


@pytest.mark.parametrize("name,mime", [
    ("a.pdf", "application/pdf"), ("a.JPG", "image/jpeg"), ("a.jpeg", "image/jpeg"), ("a.png", "image/png"),
    ("a.docx", DOCX_MIME),
])
async def test_upload_url_accepts_pdf_jpg_png_docx(client, sm, name, mime):
    await advocate(client, sm)
    assert (await client.post("/documents/upload-url", json=body(name, mime))).status_code == 201


async def test_upload_url_enforces_the_10_mb_limit(client, sm):
    await advocate(client, sm)
    ok = await client.post("/documents/upload-url", json=body(size=10 * 1024 * 1024))
    assert ok.status_code == 201
    r = await client.post("/documents/upload-url", json=body(size=10 * 1024 * 1024 + 1))
    assert r.status_code == 413 and r.json()["error"]["code"] == "file_too_large"
    assert (await client.post("/documents/upload-url", json=body(size=0))).status_code == 422


async def test_upload_url_enforces_the_quota(client, sm):
    profile_id, _ = await advocate(client, sm)
    async with sm() as s:
        await s.execute(text("UPDATE advocate_profiles SET storage_quota_bytes = 1000, storage_used_bytes = 600"))
        await s.commit()
    assert (await client.post("/documents/upload-url", json=body(size=400))).status_code == 201
    r = await client.post("/documents/upload-url", json=body(size=401))
    assert r.status_code == 409 and r.json()["error"]["code"] == "vault_full"


async def test_documents_need_a_signed_in_advocate_or_client(client, sm):
    assert (await client.post("/documents/upload-url", json=body())).status_code == 401
    assert (await client.get("/documents")).status_code == 401
    from tests.helpers import make_admin, sign_in_as
    sign_in_as(client, await make_admin(sm), "admin")
    assert (await client.get("/documents")).status_code == 403


async def test_a_lead_of_another_advocate_is_rejected(client, sm, new_client):
    mine, _ = await advocate(client, sm, name="Mine")
    other_profile, _, _ = await make_advocate(sm, name="Other")
    async with sm() as s:
        lead = Lead(advocate_id=uuid.UUID(other_profile))
        s.add(lead)
        await s.commit()
        other_lead = str(lead.id)
        own = Lead(advocate_id=uuid.UUID(mine))
        s.add(own)
        await s.commit()
        own_lead = str(own.id)
    r = await client.post("/documents/upload-url", json=body(leadId=other_lead))
    assert r.status_code == 404 and r.json()["error"]["code"] == "lead_not_found"
    assert (await client.post("/documents/upload-url", json=body(leadId="not-a-uuid"))).status_code == 404
    assert (await client.post("/documents/upload-url", json=body(leadId=str(uuid.uuid4())))).status_code == 404
    assert (await client.post("/documents/upload-url", json=body(leadId=own_lead))).status_code == 201
    assert (await client.get("/documents", params={"leadId": other_lead})).status_code == 404


# ---- complete, download, round trip -------------------------------------------

async def test_complete_encrypts_stores_and_downloads_back(client, sm, fake_s3):
    profile_id, user_id = await advocate(client, sm)
    doc_id, r = await upload(client, fake_s3, category="pleadings", note="for Ravi")
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["id"] == doc_id and d["name"] == "plea.pdf" and d["size"] == len(PDF) and d["mimeType"] == "application/pdf"
    assert d["category"] == "pleadings" and d["note"] == "for Ravi"

    # one object per file, under the vault key; the incoming object is gone
    assert fake_s3.keys() == [f"vault/{profile_id}/{doc_id}"]
    stored = fake_s3.objects[f"vault/{profile_id}/{doc_id}"]
    assert stored != PDF and b"secret clause" not in stored and len(stored) == len(PDF) + 12 + 16
    async with sm() as s:
        row = await s.get(Document, uuid.UUID(doc_id))
        used = (await s.execute(select(AdvocateProfile.storage_used_bytes))).scalar_one()
    assert row.status == "complete" and row.object_key == f"vault/{profile_id}/{doc_id}"
    assert row.encrypted_data_key.startswith("v1:") and used == len(PDF)

    dl = await client.get(f"/documents/{doc_id}/download")
    assert dl.status_code == 200 and dl.content == PDF
    assert dl.headers["content-type"] == "application/pdf" and dl.headers["cache-control"] == "no-store"
    assert 'filename="plea.pdf"' in dl.headers["content-disposition"]
    assert dl.headers["content-disposition"].startswith("attachment;")


async def test_download_filename_is_safely_encoded(client, sm, fake_s3):
    await advocate(client, sm)
    doc_id, _ = await upload(client, fake_s3)
    r = await client.patch(f"/documents/{doc_id}", json={"name": 'नोटिस "final"; x.pdf'})
    assert r.status_code == 200
    cd = (await client.get(f"/documents/{doc_id}/download")).headers["content-disposition"]
    assert cd.startswith('attachment; filename="')
    assert '"final"' not in cd and "\n" not in cd
    assert "filename*=UTF-8''%E0%A4%A8" in cd and "%22final%22" in cd


async def test_each_file_gets_its_own_data_key(client, sm, fake_s3):
    await advocate(client, sm)
    await upload(client, fake_s3)
    await upload(client, fake_s3)
    async with sm() as s:
        keys = (await s.execute(select(Document.encrypted_data_key))).scalars().all()
    assert len(set(keys)) == 2
    assert len(set(fake_s3.objects.values())) == 2


@pytest.mark.parametrize("data,name,mime", [
    (PNG, "a.png", "image/png"), (JPG, "a.jpg", "image/jpeg"), (make_docx(), "a.docx", DOCX_MIME),
])
async def test_other_types_round_trip(client, sm, fake_s3, data, name, mime):
    await advocate(client, sm)
    doc_id, r = await upload(client, fake_s3, data, name, mime)
    assert r.status_code == 200 and r.json()["mimeType"] == mime
    assert (await client.get(f"/documents/{doc_id}/download")).content == data


async def _assert_discarded(sm, fake_s3):
    assert fake_s3.keys() == []
    async with sm() as s:
        assert (await s.execute(select(Document))).first() is None
        assert (await s.execute(select(AdvocateProfile.storage_used_bytes))).scalar_one() == 0


async def test_magic_bytes_must_match_the_declared_type(client, sm, fake_s3):
    await advocate(client, sm)
    # a PNG renamed and declared as a PDF
    _, r = await upload(client, fake_s3, PNG, "a.pdf", "application/pdf")
    assert r.status_code == 415 and r.json()["error"]["code"] == "file_type"
    await _assert_discarded(sm, fake_s3)
    # plain text declared as a PDF
    _, r = await upload(client, fake_s3, b"just some text", "a.pdf", "application/pdf")
    assert r.status_code == 415
    await _assert_discarded(sm, fake_s3)
    # a zip that is not a Word document
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("hello.txt", "hi")
    _, r = await upload(client, fake_s3, buf.getvalue(), "a.docx", DOCX_MIME)
    assert r.status_code == 415
    await _assert_discarded(sm, fake_s3)


async def test_the_real_size_is_checked_not_the_declared_one(client, sm, fake_s3):
    await advocate(client, sm)
    r = await client.post("/documents/upload-url", json=body(size=10))  # declares 10 bytes
    doc_id = r.json()["documentId"]
    key = r.json()["uploadUrl"].split("/documents/", 1)[1].split("?", 1)[0]
    fake_s3.upload(key, PDF)  # uploads far more
    r = await client.post(f"/documents/{doc_id}/complete")
    assert r.status_code == 422 and r.json()["error"]["code"] == "size_mismatch"
    await _assert_discarded(sm, fake_s3)

    r = await client.post("/documents/upload-url", json=body(size=10 * 1024 * 1024))
    key = r.json()["uploadUrl"].split("/documents/", 1)[1].split("?", 1)[0]
    fake_s3.upload(key, PDF + b"x" * (10 * 1024 * 1024))
    r = await client.post(f"/documents/{r.json()['documentId']}/complete")
    assert r.status_code == 413 and r.json()["error"]["code"] == "file_too_large"
    assert "get_object" not in fake_s3.calls[-6:]  # an oversized object is rejected without reading it


async def test_complete_without_an_uploaded_file_discards_the_row(client, sm, fake_s3):
    await advocate(client, sm)
    r = await client.post("/documents/upload-url", json=body())
    r = await client.post(f"/documents/{r.json()['documentId']}/complete")
    assert r.status_code == 400 and r.json()["error"]["code"] == "upload_missing"
    await _assert_discarded(sm, fake_s3)


async def test_the_quota_is_enforced_when_completing(client, sm, fake_s3):
    await advocate(client, sm)
    r = await client.post("/documents/upload-url", json=body())  # passes while the vault is empty
    info = r.json()
    key = info["uploadUrl"].split("/documents/", 1)[1].split("?", 1)[0]
    fake_s3.upload(key, PDF)
    async with sm() as s:  # the vault fills up in the meantime
        await s.execute(text(f"UPDATE advocate_profiles SET storage_quota_bytes = {len(PDF) + 5}, storage_used_bytes = 10"))
        await s.commit()
    r = await client.post(f"/documents/{info['documentId']}/complete")
    assert r.status_code == 409 and r.json()["error"]["code"] == "vault_full"
    assert fake_s3.keys() == []
    async with sm() as s:
        assert (await s.execute(select(AdvocateProfile.storage_used_bytes))).scalar_one() == 10
        assert (await s.execute(select(Document))).first() is None


async def test_storage_failure_during_complete_is_cleaned_up(client, sm, fake_s3):
    await advocate(client, sm)
    r = await client.post("/documents/upload-url", json=body())
    key = r.json()["uploadUrl"].split("/documents/", 1)[1].split("?", 1)[0]
    fake_s3.upload(key, PDF)
    fake_s3.fail_on = {"put_object"}
    r = await client.post(f"/documents/{r.json()['documentId']}/complete")
    assert r.status_code == 502 and r.json()["error"]["code"] == "storage_unavailable"
    fake_s3.fail_on = set()
    await _assert_discarded(sm, fake_s3)


async def test_completing_twice_is_harmless(client, sm, fake_s3):
    await advocate(client, sm)
    doc_id, first = await upload(client, fake_s3)
    again = await client.post(f"/documents/{doc_id}/complete")
    assert again.status_code == 200 and again.json()["id"] == first.json()["id"]
    async with sm() as s:
        assert (await s.execute(select(AdvocateProfile.storage_used_bytes))).scalar_one() == len(PDF)


# ---- encryption ---------------------------------------------------------------

def test_encrypt_decrypt_round_trip():
    enc = crypto.encrypt_file(PDF, "doc-1")
    assert crypto.decrypt_file(enc.blob, enc.wrapped_key, "doc-1") == PDF
    assert enc.wrapped_key.startswith("v1:")


def test_wrong_master_key_cannot_decrypt(monkeypatch):
    enc = crypto.encrypt_file(PDF, "doc-1")
    monkeypatch.setenv("FILE_ENCRYPTION_KEY", "a-completely-different-master-key")
    get_settings.cache_clear()
    with pytest.raises(crypto.CryptoError):
        crypto.decrypt_file(enc.blob, enc.wrapped_key, "doc-1")


def test_tampering_and_other_documents_cannot_decrypt():
    enc = crypto.encrypt_file(PDF, "doc-1")
    with pytest.raises(crypto.CryptoError):
        crypto.decrypt_file(enc.blob, enc.wrapped_key, "doc-2")  # bound to its document
    flipped = bytearray(enc.blob)
    flipped[20] ^= 1
    with pytest.raises(crypto.CryptoError):
        crypto.decrypt_file(bytes(flipped), enc.wrapped_key, "doc-1")
    with pytest.raises(crypto.CryptoError):
        crypto.decrypt_file(enc.blob, "v9:" + enc.wrapped_key[3:], "doc-1")  # unknown key version
    with pytest.raises(crypto.CryptoError):
        crypto.decrypt_file(enc.blob, "garbage", "doc-1")


async def test_download_fails_cleanly_with_the_wrong_master_key(client, sm, fake_s3, monkeypatch):
    await advocate(client, sm)
    doc_id, _ = await upload(client, fake_s3)
    monkeypatch.setenv("FILE_ENCRYPTION_KEY", "rotated-without-rewrapping")
    get_settings.cache_clear()
    r = await client.get(f"/documents/{doc_id}/download")
    assert r.status_code == 500 and r.content and PDF[:20] not in r.content


def test_magic_byte_detection():
    assert detect_mime(PDF) == "application/pdf" and detect_mime(PNG) == "image/png"
    assert detect_mime(JPG) == "image/jpeg" and detect_mime(make_docx()) == DOCX_MIME
    assert detect_mime(b"") is None and detect_mime(b"PK\x03\x04junk") is None and detect_mime(b"MZ\x90\x00") is None


# ---- ownership ----------------------------------------------------------------

async def test_other_advocates_get_404_for_download_update_delete_and_complete(client, sm, fake_s3, new_client):
    await advocate(client, sm, name="Owner")
    doc_id, _ = await upload(client, fake_s3)
    pending = (await client.post("/documents/upload-url", json=body())).json()["documentId"]

    other = await new_client()
    await advocate(other, sm, name="Intruder")
    for r in (
        await other.get(f"/documents/{doc_id}/download"),
        await other.delete(f"/documents/{doc_id}"),
        await other.patch(f"/documents/{doc_id}", json={"note": "mine now"}),
        await other.post(f"/documents/{pending}/complete"),
        await other.delete(f"/documents/{pending}"),
        await other.get(f"/documents/{uuid.uuid4()}/download"),
        await other.get("/documents/not-a-uuid/download"),
    ):
        assert r.status_code == 404, r.text
    assert (await other.get("/documents")).json() == []
    assert (await client.get(f"/documents/{doc_id}/download")).content == PDF  # untouched


# ---- list, update, delete -----------------------------------------------------

async def test_list_comes_from_the_database_and_hides_pending_uploads(client, sm, fake_s3):
    profile_id, _ = await advocate(client, sm)
    async with sm() as s:
        lead = Lead(advocate_id=uuid.UUID(profile_id))
        s.add(lead)
        await s.commit()
        lead_id = str(lead.id)
    a, _ = await upload(client, fake_s3, name="a.pdf", leadId=lead_id)
    b, _ = await upload(client, fake_s3, name="b.pdf")
    await client.post("/documents/upload-url", json=body("pending.pdf"))  # never completed
    fake_s3.upload("vault/stray/object", b"x")  # a bucket object with no row must not show up
    calls_before = len(fake_s3.calls)
    r = await client.get("/documents")
    assert [d["id"] for d in r.json()] == [b, a] and all("fileName" not in d for d in r.json())
    r = await client.get("/documents", params={"leadId": lead_id})
    assert [d["id"] for d in r.json()] == [a] and r.json()[0]["leadId"] == lead_id
    assert len(fake_s3.calls) == calls_before  # listing never talks to the bucket


async def test_update_changes_name_category_and_note(client, sm, fake_s3):
    await advocate(client, sm)
    doc_id, _ = await upload(client, fake_s3)
    r = await client.patch(f"/documents/{doc_id}", json={"name": "Reply to notice.pdf", "category": "orders", "note": "  "})
    assert r.status_code == 200 and r.json()["name"] == "Reply to notice.pdf" and r.json()["category"] == "orders"
    assert "note" not in r.json()
    assert (await client.patch(f"/documents/{doc_id}", json={"category": "nope"})).status_code == 422


async def test_delete_removes_the_object_and_frees_quota(client, sm, fake_s3):
    profile_id, _ = await advocate(client, sm)
    doc_id, _ = await upload(client, fake_s3)
    other_id, _ = await upload(client, fake_s3, PNG, "x.png", "image/png")
    async with sm() as s:
        assert (await s.execute(select(AdvocateProfile.storage_used_bytes))).scalar_one() == len(PDF) + len(PNG)
    assert (await client.delete(f"/documents/{doc_id}")).status_code == 204
    assert fake_s3.keys() == [f"vault/{profile_id}/{other_id}"]
    async with sm() as s:
        assert (await s.execute(select(AdvocateProfile.storage_used_bytes))).scalar_one() == len(PNG)
        assert await s.get(Document, uuid.UUID(doc_id)) is None
    assert (await client.get(f"/documents/{doc_id}/download")).status_code == 404
    assert (await client.delete(f"/documents/{doc_id}")).status_code == 404


async def test_delete_keeps_the_row_if_storage_fails(client, sm, fake_s3):
    await advocate(client, sm)
    doc_id, _ = await upload(client, fake_s3)
    fake_s3.fail_on = {"delete_object"}
    assert (await client.delete(f"/documents/{doc_id}")).status_code == 502
    fake_s3.fail_on = set()
    assert (await client.get(f"/documents/{doc_id}/download")).content == PDF


# ---- internal cleanup ---------------------------------------------------------

async def test_cleanup_removes_stale_incoming_objects_and_pending_rows(client, sm, fake_s3):
    from tests.conftest import FIXED_NOW
    await advocate(client, sm)
    done, _ = await upload(client, fake_s3)
    stale = (await client.post("/documents/upload-url", json=body("stale.pdf"))).json()["documentId"]
    fresh = (await client.post("/documents/upload-url", json=body("fresh.pdf"))).json()["documentId"]
    async with sm() as s:
        rows = {str(d.id): d for d in (await s.execute(select(Document))).scalars()}
        stale_key, fresh_key = rows[stale].object_key, rows[fresh].object_key
        await s.execute(text("UPDATE documents SET created_at = :t WHERE id = :i"),
                        {"t": FIXED_NOW - dt.timedelta(hours=2), "i": uuid.UUID(stale)})
        await s.commit()
    old = FIXED_NOW - dt.timedelta(hours=2)
    fake_s3.upload(stale_key, PDF, modified=old)
    fake_s3.upload(fresh_key, PDF, modified=FIXED_NOW + dt.timedelta(minutes=1))
    fake_s3.upload("incoming/orphan", PDF, modified=old)  # no row any more
    vault_before = fake_s3.keys("vault/")

    assert (await client.post("/internal/cleanup")).status_code == 403
    assert (await client.post("/internal/cleanup", headers={"x-cleanup-secret": "wrong"})).status_code == 403
    r = await client.post("/internal/cleanup", headers={"x-cleanup-secret": "test-cleanup-secret"})
    assert r.status_code == 200
    assert r.json() | {"pendingRowsDeleted": 1} == r.json() and r.json()["pendingRowsDeleted"] == 1
    assert r.json()["orphanObjectsDeleted"] == 1
    assert fake_s3.keys("incoming/") == [fresh_key] and fake_s3.keys("vault/") == vault_before
    async with sm() as s:
        ids = {str(i) for i in (await s.execute(select(Document.id))).scalars()}
    assert ids == {done, fresh}


async def test_cleanup_needs_a_configured_secret(client, monkeypatch):
    monkeypatch.delenv("CLEANUP_SECRET")
    get_settings.cache_clear()
    r = await client.post("/internal/cleanup", headers={"x-cleanup-secret": ""})
    assert r.status_code == 503


# ---- hygiene ------------------------------------------------------------------

async def test_nothing_sensitive_is_logged(client, sm, fake_s3, caplog):
    import logging
    caplog.set_level(logging.DEBUG)
    await advocate(client, sm)
    doc_id, _ = await upload(client, fake_s3, name="Secret-Divorce-Petition.pdf")
    await client.get(f"/documents/{doc_id}/download")
    fake_s3.fail_on = {"delete_object"}
    await client.delete(f"/documents/{doc_id}")
    text_logged = caplog.text
    assert "Secret-Divorce" not in text_logged and "secret clause" not in text_logged


def test_rewrap_moves_a_file_to_a_new_master_key_without_touching_the_object(monkeypatch):
    enc = crypto.encrypt_file(PDF, "doc-1")
    old = get_settings().file_encryption_key
    rewrapped = crypto.rewrap_key(enc.wrapped_key, "doc-1", old, "the-new-master-key")
    assert rewrapped != enc.wrapped_key and rewrapped.startswith("v1:")
    monkeypatch.setenv("FILE_ENCRYPTION_KEY", "the-new-master-key")
    get_settings.cache_clear()
    try:
        assert crypto.decrypt_file(enc.blob, rewrapped, "doc-1") == PDF  # same blob, new wrap
        with pytest.raises(crypto.CryptoError):
            crypto.rewrap_key(rewrapped, "doc-1", old, "x")  # the old secret no longer unwraps it
    finally:
        monkeypatch.undo()
        get_settings.cache_clear()


async def test_rotate_script_rewraps_every_key_and_a_dry_run_changes_nothing(client, sm, monkeypatch):
    from scripts import rotate_file_key

    profile_id, user_id, _ = await make_advocate(sm)
    old = get_settings().file_encryption_key
    async with sm() as s:
        doc = Document(
            owner_user_id=user_id, uploaded_by=user_id, file_name="a.pdf", mime_type="application/pdf",
            size_bytes=len(PDF), object_key="vault/x/y", status="complete",
        )
        s.add(doc)
        await s.flush()
        enc = crypto.encrypt_file(PDF, str(doc.id))
        doc.encrypted_data_key = enc.wrapped_key
        await s.commit()
        doc_id = doc.id
    monkeypatch.setenv("OLD_FILE_ENCRYPTION_KEY", old)
    monkeypatch.setenv("NEW_FILE_ENCRYPTION_KEY", "rotated-master-key")

    async def stored():
        async with sm() as s:
            return (await s.execute(select(Document.encrypted_data_key).where(Document.id == doc_id))).scalar_one()

    assert await rotate_file_key.main(apply=False) == 0
    assert await stored() == enc.wrapped_key
    assert await rotate_file_key.main(apply=True) == 0
    new_wrapped = await stored()
    assert new_wrapped != enc.wrapped_key
    assert crypto.rewrap_key(new_wrapped, str(doc_id), "rotated-master-key", "again")  # now wrapped under the new secret
    monkeypatch.setenv("OLD_FILE_ENCRYPTION_KEY", "wrong-old-key")
    assert await rotate_file_key.main(apply=True) == 1  # nothing unwraps: refuses, changes nothing
    assert await stored() == new_wrapped
