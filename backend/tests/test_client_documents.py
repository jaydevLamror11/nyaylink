import uuid

from sqlalchemy import select, text

from app.models import DocumentShare, User
from tests.helpers import client_login, make_advocate, sign_in_advocate, slot
from tests.test_bookings_leads import book
from tests.test_documents import PDF, PNG, body, upload


async def client_with_lead(sm, new_client, phone="9876543210", **adv):
    """A signed-in client who has booked an advocate. Returns (client, advocate_client, lead_id)."""
    lawyer, _, email = await make_advocate(sm, **adv)
    citizen = await new_client()
    await client_login(citizen, phone=phone)
    r = await book(citizen, lawyer, slot(1, 10))
    assert r.status_code == 201, r.text
    advocate = await new_client()
    await sign_in_advocate(advocate, email)
    return citizen, advocate, r.json()["leadId"]


# ---- the client's own vault ---------------------------------------------------------------------

async def test_a_client_has_a_private_vault_with_a_50_mb_quota(client, sm, fake_s3):
    user_id = await client_login(client)
    doc_id, r = await upload(client, fake_s3, category="agreements")
    assert r.status_code == 200 and r.json()["sharedWith"] == []
    assert fake_s3.keys() == [f"vault/{user_id}/{doc_id}"]
    assert (await client.get(f"/documents/{doc_id}/download")).content == PDF
    async with sm() as s:
        user = await s.get(User, uuid.UUID(user_id))
        assert user.storage_used_bytes == len(PDF) and user.storage_quota_bytes == 50 * 1024 * 1024
        await s.execute(text("UPDATE users SET storage_quota_bytes = 1000, storage_used_bytes = 600"))
        await s.commit()
    assert (await client.post("/documents/upload-url", json=body(size=400))).status_code == 201
    r = await client.post("/documents/upload-url", json=body(size=401))
    assert r.status_code == 409 and r.json()["error"]["code"] == "vault_full"


async def test_client_delete_frees_quota_and_listing_is_private(client, sm, fake_s3, new_client):
    user_id = await client_login(client)
    doc_id, _ = await upload(client, fake_s3)
    assert [d["id"] for d in (await client.get("/documents")).json()] == [doc_id]
    assert (await client.delete(f"/documents/{doc_id}")).status_code == 204
    async with sm() as s:
        assert (await s.get(User, uuid.UUID(user_id))).storage_used_bytes == 0
    assert fake_s3.keys() == []

    other = await new_client()
    await client_login(other, phone="9123456780", name="Someone Else")
    mine, _ = await upload(client, fake_s3)
    assert (await other.get("/documents")).json() == []
    assert (await other.get(f"/documents/{mine}/download")).status_code == 404
    assert (await other.delete(f"/documents/{mine}")).status_code == 404


async def test_a_client_cannot_see_an_advocates_vault_and_vice_versa(client, sm, fake_s3, new_client):
    advocate = await new_client()
    _, _, email = await make_advocate(sm)
    await sign_in_advocate(advocate, email)
    adv_doc, _ = await upload(advocate, fake_s3)
    await client_login(client)
    assert (await client.get("/documents")).json() == []
    assert (await client.get(f"/documents/{adv_doc}/download")).status_code == 404
    client_doc, _ = await upload(client, fake_s3, PNG, "x.png", "image/png")
    assert (await advocate.get(f"/documents/{client_doc}/download")).status_code == 404
    assert (await advocate.delete(f"/documents/{client_doc}")).status_code == 404


async def test_a_client_cannot_attach_a_document_to_a_lead_at_upload(client, sm):
    await client_login(client)
    r = await client.post("/documents/upload-url", json=body(leadId=str(uuid.uuid4())))
    assert r.status_code == 422


# ---- sharing -------------------------------------------------------------------------------------

async def test_unshared_documents_are_invisible_to_the_advocate(client, sm, fake_s3, new_client):
    citizen, advocate, lead_id = await client_with_lead(sm, new_client)
    doc_id, _ = await upload(citizen, fake_s3)
    await advocate.post(f"/leads/{lead_id}/accept")
    assert (await advocate.get(f"/leads/{lead_id}/documents")).json() == []
    for path in (f"/leads/{lead_id}/documents/{doc_id}/download", f"/documents/{doc_id}/download"):
        assert (await advocate.get(path)).status_code == 404


async def test_shared_but_not_accepted_is_404(client, sm, fake_s3, new_client):
    citizen, advocate, lead_id = await client_with_lead(sm, new_client)
    doc_id, _ = await upload(citizen, fake_s3)
    r = await citizen.post(f"/documents/{doc_id}/share", json={"leadId": lead_id})
    assert r.status_code == 200 and r.json()["sharedWith"] == [lead_id]
    assert (await advocate.get(f"/leads/{lead_id}/documents")).status_code == 404
    assert (await advocate.get(f"/leads/{lead_id}/documents/{doc_id}/download")).status_code == 404
    # a declined lead never opens up either
    await advocate.post(f"/leads/{lead_id}/decline", json={})
    assert (await advocate.get(f"/leads/{lead_id}/documents/{doc_id}/download")).status_code == 404


async def test_shared_and_accepted_downloads_read_only_then_unshare_revokes(client, sm, fake_s3, new_client):
    citizen, advocate, lead_id = await client_with_lead(sm, new_client)
    shared, _ = await upload(citizen, fake_s3, note="private reminder")
    private, _ = await upload(citizen, fake_s3, PNG, "id.png", "image/png")
    await citizen.post(f"/documents/{shared}/share", json={"leadId": lead_id})
    await advocate.post(f"/leads/{lead_id}/accept")

    listed = (await advocate.get(f"/leads/{lead_id}/documents")).json()
    assert [d["id"] for d in listed] == [shared] and "note" not in listed[0] and "sharedWith" not in listed[0]
    dl = await advocate.get(f"/leads/{lead_id}/documents/{shared}/download")
    assert dl.status_code == 200 and dl.content == PDF and dl.headers["cache-control"] == "no-store"
    assert (await advocate.get(f"/leads/{lead_id}/documents/{private}/download")).status_code == 404
    # read-only: nothing else works on a client's document
    assert (await advocate.patch(f"/documents/{shared}", json={"note": "x"})).status_code == 404
    assert (await advocate.delete(f"/documents/{shared}")).status_code == 404
    assert (await advocate.post(f"/documents/{shared}/share", json={"leadId": lead_id})).status_code == 403

    r = await citizen.delete(f"/documents/{shared}/share/{lead_id}")
    assert r.status_code == 200 and r.json()["sharedWith"] == []
    assert (await advocate.get(f"/leads/{lead_id}/documents")).json() == []
    assert (await advocate.get(f"/leads/{lead_id}/documents/{shared}/download")).status_code == 404
    assert (await citizen.get(f"/documents/{shared}/download")).content == PDF  # still the client's


async def test_another_advocate_gets_404(client, sm, fake_s3, new_client):
    citizen, advocate, lead_id = await client_with_lead(sm, new_client)
    doc_id, _ = await upload(citizen, fake_s3)
    await citizen.post(f"/documents/{doc_id}/share", json={"leadId": lead_id})
    await advocate.post(f"/leads/{lead_id}/accept")
    _, _, other_email = await make_advocate(sm, name="Other Advocate")
    other = await new_client()
    await sign_in_advocate(other, other_email)
    assert (await other.get(f"/leads/{lead_id}/documents")).status_code == 404
    assert (await other.get(f"/leads/{lead_id}/documents/{doc_id}/download")).status_code == 404
    assert (await other.get(f"/documents/{doc_id}/download")).status_code == 404


async def test_only_your_own_lead_can_be_shared_with(client, sm, fake_s3, new_client):
    citizen, _, lead_id = await client_with_lead(sm, new_client)
    other_citizen, _, other_lead = await client_with_lead(sm, new_client, phone="9123456780", name="Other Adv")
    doc_id, _ = await upload(citizen, fake_s3)
    for lead in (other_lead, str(uuid.uuid4()), "nope"):
        assert (await citizen.post(f"/documents/{doc_id}/share", json={"leadId": lead})).status_code == 404
    async with sm() as s:
        assert (await s.execute(select(DocumentShare))).first() is None
    assert (await citizen.post(f"/documents/{doc_id}/share", json={"leadId": lead_id})).status_code == 200
    assert (await citizen.post(f"/documents/{doc_id}/share", json={"leadId": lead_id})).json()["sharedWith"] == [lead_id]  # idempotent
    # another client cannot share (or unshare) your document
    assert (await other_citizen.post(f"/documents/{doc_id}/share", json={"leadId": other_lead})).status_code == 404
    assert (await other_citizen.delete(f"/documents/{doc_id}/share/{lead_id}")).status_code == 404


async def test_client_listing_by_lead_and_delete_removes_shares(client, sm, fake_s3, new_client):
    citizen, advocate, lead_id = await client_with_lead(sm, new_client)
    a, _ = await upload(citizen, fake_s3)
    b, _ = await upload(citizen, fake_s3)
    await citizen.post(f"/documents/{a}/share", json={"leadId": lead_id})
    assert [d["id"] for d in (await citizen.get("/documents", params={"leadId": lead_id})).json()] == [a]
    assert len((await citizen.get("/documents")).json()) == 2
    await advocate.post(f"/leads/{lead_id}/accept")
    assert (await citizen.delete(f"/documents/{a}")).status_code == 204
    assert (await advocate.get(f"/leads/{lead_id}/documents")).json() == []
    async with sm() as s:
        assert (await s.execute(select(DocumentShare))).first() is None


async def test_categories_are_checked_per_role(client, sm, fake_s3, new_client):
    await client_login(client)
    assert (await client.post("/documents/upload-url", json=body(category="identity"))).status_code == 201
    assert (await client.post("/documents/upload-url", json=body(category="pleadings"))).status_code == 422
    advocate = await new_client()
    _, _, email = await make_advocate(sm)
    await sign_in_advocate(advocate, email)
    assert (await advocate.post("/documents/upload-url", json=body(category="identity"))).status_code == 422
    assert (await advocate.post("/documents/upload-url", json=body(category="pleadings"))).status_code == 201
