"""S3-compatible object storage (Neon Object Storage today; may move to Cloudflare R2).

Neon requires path-style addressing. The checksum settings are required so
presigned PUT uploads work. Neon does NOT enforce bucket lifecycle rules, so
expiry (e.g. audio after 30 days) is done by our cleanup job via delete_objects.
"""
import asyncio
from collections.abc import Sequence
from datetime import datetime
from functools import lru_cache

import boto3
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError

from app.core.config import get_settings


@lru_cache
def get_s3_client():
    s = get_settings()
    if not (s.storage_endpoint_url and s.storage_access_key_id and s.storage_secret_access_key):
        raise RuntimeError("Storage settings (STORAGE_*) are not set")
    return boto3.client(
        "s3",
        endpoint_url=s.storage_endpoint_url,
        region_name=s.storage_region,
        aws_access_key_id=s.storage_access_key_id,
        aws_secret_access_key=s.storage_secret_access_key,
        config=Config(
            signature_version="s3v4",
            s3={"addressing_style": "path"},
            request_checksum_calculation="when_required",
            response_checksum_validation="when_required",
            retries={"max_attempts": 3, "mode": "standard"},  # never more than 3 attempts per call
        ),
    )


def presigned_put(bucket: str, key: str, content_type: str, expires: int = 600) -> str:
    return get_s3_client().generate_presigned_url(
        "put_object",
        Params={"Bucket": bucket, "Key": key, "ContentType": content_type},
        ExpiresIn=expires,
    )


def presigned_get(bucket: str, key: str, filename: str, expires: int = 300) -> str:
    safe = filename.replace('"', "").replace("\r", "").replace("\n", "")
    return get_s3_client().generate_presigned_url(
        "get_object",
        Params={
            "Bucket": bucket,
            "Key": key,
            "ResponseContentDisposition": f'attachment; filename="{safe}"',
        },
        ExpiresIn=expires,
    )


def delete_objects(bucket: str, keys: Sequence[str]) -> int:
    """Batch delete (up to 1000 keys per request). Returns the number deleted."""
    deleted = 0
    client = get_s3_client()
    for i in range(0, len(keys), 1000):
        chunk = keys[i : i + 1000]
        resp = client.delete_objects(
            Bucket=bucket, Delete={"Objects": [{"Key": k} for k in chunk], "Quiet": True}
        )
        deleted += len(chunk) - len(resp.get("Errors", []))
    return deleted


class StorageError(Exception):
    """The object store failed (after the client's 3 attempts). Carries no key, file name or content."""


class ObjectStore:
    """One bucket, with async wrappers around the blocking boto3 calls.

    The boto client is injected so tests can use an in-memory fake instead of real storage.
    """

    def __init__(self, client, bucket: str):
        self._client = client
        self.bucket = bucket

    async def _call(self, fn, **kwargs):
        try:
            return await asyncio.to_thread(fn, **kwargs)
        except (ClientError, BotoCoreError) as exc:
            raise StorageError(type(exc).__name__) from None

    def presigned_put(self, key: str, content_type: str, expires: int = 600) -> str:
        return self._client.generate_presigned_url(
            "put_object", Params={"Bucket": self.bucket, "Key": key, "ContentType": content_type}, ExpiresIn=expires
        )

    async def size_of(self, key: str) -> int | None:
        """Object size in bytes, or None if there is no such object."""
        try:
            resp = await asyncio.to_thread(self._client.head_object, Bucket=self.bucket, Key=key)
        except ClientError as exc:
            if exc.response.get("Error", {}).get("Code") in ("404", "NoSuchKey", "NotFound"):
                return None
            raise StorageError("ClientError") from None
        except BotoCoreError as exc:
            raise StorageError(type(exc).__name__) from None
        return int(resp["ContentLength"])

    async def get(self, key: str, max_bytes: int) -> bytes:
        """Read an object; fails rather than returning more than max_bytes."""
        resp = await self._call(self._client.get_object, Bucket=self.bucket, Key=key)
        data = await asyncio.to_thread(resp["Body"].read, max_bytes + 1)
        if len(data) > max_bytes:
            raise StorageError("TooLarge")
        return data

    async def put(self, key: str, data: bytes) -> None:
        await self._call(self._client.put_object, Bucket=self.bucket, Key=key, Body=data,
                         ContentType="application/octet-stream")

    async def delete(self, key: str) -> None:
        await self._call(self._client.delete_object, Bucket=self.bucket, Key=key)

    async def list_older_than(self, prefix: str, cutoff: datetime) -> list[str]:
        """Keys under prefix last modified before cutoff (used only by the cleanup job)."""
        keys: list[str] = []
        token = None
        while True:
            kwargs = {"Bucket": self.bucket, "Prefix": prefix}
            if token:
                kwargs["ContinuationToken"] = token
            resp = await self._call(self._client.list_objects_v2, **kwargs)
            keys += [o["Key"] for o in resp.get("Contents", []) if o["LastModified"] < cutoff]
            if not resp.get("IsTruncated"):
                return keys
            token = resp["NextContinuationToken"]


def document_store() -> ObjectStore:
    return ObjectStore(get_s3_client(), get_settings().storage_bucket_documents)


def audio_store() -> ObjectStore:
    return ObjectStore(get_s3_client(), get_settings().storage_bucket_audio)
