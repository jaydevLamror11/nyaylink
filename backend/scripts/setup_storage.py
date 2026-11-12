"""Create the private buckets and apply CORS. Safe to run repeatedly.

Run from /backend:  python scripts/setup_storage.py   (or python -m scripts.setup_storage)
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))  # so `app` imports when run as a file

from botocore.exceptions import ClientError

from app.core.config import get_settings
from app.core.storage import get_s3_client


def cors_rules(frontend_origin: str) -> dict:
    origins = list(dict.fromkeys([frontend_origin.rstrip("/"), "http://localhost:3000"]))
    return {
        "CORSRules": [
            {
                "AllowedOrigins": origins,
                "AllowedMethods": ["PUT", "GET", "HEAD"],
                "AllowedHeaders": ["*"],
                "ExposeHeaders": ["ETag"],
                "MaxAgeSeconds": 3600,
            }
        ]
    }


def bucket_exists(client, bucket: str) -> bool:
    try:
        client.head_bucket(Bucket=bucket)
        return True
    except ClientError as exc:
        status = exc.response.get("ResponseMetadata", {}).get("HTTPStatusCode")
        if status in (404, 301) or exc.response.get("Error", {}).get("Code") in ("404", "NoSuchBucket"):
            return False
        raise


def main() -> int:
    s = get_settings()
    client = get_s3_client()
    ok = True
    for bucket in (s.storage_bucket_documents, s.storage_bucket_audio):
        try:
            if bucket_exists(client, bucket):
                print(f"{bucket}: exists")
            else:
                client.create_bucket(Bucket=bucket)  # buckets are private by default
                print(f"{bucket}: created")
            client.put_bucket_cors(Bucket=bucket, CORSConfiguration=cors_rules(s.frontend_origin))
            print(f"{bucket}: CORS applied")
        except ClientError as exc:
            ok = False
            err = exc.response.get("Error", {})
            print(f"{bucket}: FAILED ({err.get('Code', 'error')})")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
