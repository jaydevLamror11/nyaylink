"""Application-level file encryption: AES-256-GCM with a random data key per file.

Object layout:  nonce (12 bytes) || ciphertext || tag.
The data key is wrapped with the master key (derived from FILE_ENCRYPTION_KEY) using AES-GCM and stored as
"<key version>:<base64(nonce || wrapped key)>". The version prefix lets the master key be rotated later: add a
new version to KEYRING and keep the old ones for unwrapping. The document id is bound in as associated data,
so an object or wrapped key copied onto another document does not decrypt.
"""
import base64
import os
from dataclasses import dataclass

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF

from app.core.config import get_settings

CURRENT_KEY_VERSION = "v1"
_NONCE = 12


class CryptoError(Exception):
    """The data could not be decrypted (wrong key, tampering, or a malformed value). Never carries content."""


def derive_master_key(secret: str) -> bytes:
    # Any secret string becomes a 32-byte key, whatever its format.
    return HKDF(algorithm=hashes.SHA256(), length=32, salt=None, info=b"nyaylink:file-key:v1").derive(secret.encode())


def master_key(version: str = CURRENT_KEY_VERSION) -> bytes:
    secret = get_settings().file_encryption_key
    if not secret:
        raise RuntimeError("FILE_ENCRYPTION_KEY is not set")
    if version != "v1":
        raise CryptoError("Unknown key version")
    return derive_master_key(secret)


def rewrap_key(wrapped_key: str, document_id: str, old_secret: str, new_secret: str) -> str:
    """Re-wrap a file's data key under a new master secret. The stored object itself is not touched."""
    try:
        version, _, b64 = wrapped_key.partition(":")
        if version != CURRENT_KEY_VERSION:
            raise CryptoError("Unknown key version")
        wrapped = base64.b64decode(b64, validate=True)
        data_key = AESGCM(derive_master_key(old_secret)).decrypt(wrapped[:_NONCE], wrapped[_NONCE:], _aad(document_id))
    except (InvalidTag, ValueError) as exc:
        raise CryptoError("Could not unwrap") from exc
    nonce = os.urandom(_NONCE)
    new = nonce + AESGCM(derive_master_key(new_secret)).encrypt(nonce, data_key, _aad(document_id))
    return f"{CURRENT_KEY_VERSION}:{base64.b64encode(new).decode()}"


@dataclass(frozen=True)
class Encrypted:
    blob: bytes  # what is stored in the bucket
    wrapped_key: str  # what is stored in the database


def _aad(document_id: str) -> bytes:
    return document_id.encode()


def encrypt_file(plaintext: bytes, document_id: str) -> Encrypted:
    data_key = AESGCM.generate_key(bit_length=256)
    nonce = os.urandom(_NONCE)
    blob = nonce + AESGCM(data_key).encrypt(nonce, plaintext, _aad(document_id))
    wrap_nonce = os.urandom(_NONCE)
    wrapped = wrap_nonce + AESGCM(master_key()).encrypt(wrap_nonce, data_key, _aad(document_id))
    return Encrypted(blob=blob, wrapped_key=f"{CURRENT_KEY_VERSION}:{base64.b64encode(wrapped).decode()}")


def decrypt_file(blob: bytes, wrapped_key: str, document_id: str) -> bytes:
    try:
        version, _, b64 = wrapped_key.partition(":")
        wrapped = base64.b64decode(b64, validate=True)
        data_key = AESGCM(master_key(version)).decrypt(wrapped[:_NONCE], wrapped[_NONCE:], _aad(document_id))
        return AESGCM(data_key).decrypt(blob[:_NONCE], blob[_NONCE:], _aad(document_id))
    except (InvalidTag, ValueError) as exc:
        raise CryptoError("Could not decrypt") from exc
