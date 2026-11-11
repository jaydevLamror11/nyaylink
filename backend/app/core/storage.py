"""S3-compatible object storage (Neon Object Storage today; may move to Cloudflare R2).

Neon requires path-style addressing. The checksum settings are required so
presigned PUT uploads work. Neon does NOT enforce bucket lifecycle rules, so
expiry (e.g. audio after 30 days) is done by our cleanup job via delete_objects.
"""
from collections.abc import Sequence
from functools import lru_cache

import boto3
from botocore.config import Config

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
