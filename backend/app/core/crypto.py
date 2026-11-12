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


def master_key(version: str = CURRENT_KEY_VERSION) -> bytes:
    secret = get_settings().file_encryption_key
    if not secret:
        raise RuntimeError("FILE_ENCRYPTION_KEY is not set")
    if version != "v1":
        raise CryptoError("Unknown key version")
    # Any secret string becomes a 32-byte key, whatever its format.
    return HKDF(algorithm=hashes.SHA256(), length=32, salt=None, info=b"nyaylink:file-key:v1").derive(secret.encode())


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
