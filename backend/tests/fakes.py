"""An in-memory stand-in for the boto3 S3 client. Tests never touch real storage."""
import datetime as dt
import io

from botocore.exceptions import ClientError


def _missing(code: str, op: str) -> ClientError:
    return ClientError({"Error": {"Code": code, "Message": "missing"}, "ResponseMetadata": {"HTTPStatusCode": 404}}, op)


class FakeS3:
    def __init__(self):
        self.objects: dict[str, bytes] = {}
        self.modified: dict[str, dt.datetime] = {}
        self.calls: list[str] = []
        self.fail_on: set[str] = set()  # operation names that raise a storage error

    # ---- test helpers -------------------------------------------------------
    def upload(self, key: str, data: bytes, modified: dt.datetime | None = None) -> None:
        """What the browser's PUT to the presigned URL does."""
        self.objects[key] = data
        self.modified[key] = modified or dt.datetime.now(dt.timezone.utc)

    def keys(self, prefix: str = "") -> list[str]:
        return sorted(k for k in self.objects if k.startswith(prefix))

    def _check(self, op: str) -> None:
        self.calls.append(op)
        if op in self.fail_on:
            raise ClientError({"Error": {"Code": "InternalError", "Message": "boom"}}, op)

    # ---- the boto3 surface the app uses -------------------------------------
    def generate_presigned_url(self, op, Params, ExpiresIn):
        self.calls.append("presign")
        return f"https://fake-s3.test/{Params['Bucket']}/{Params['Key']}?expires={ExpiresIn}&type={Params['ContentType']}"

    def head_object(self, Bucket, Key):
        self._check("head_object")
        if Key not in self.objects:
            raise _missing("404", "HeadObject")
        return {"ContentLength": len(self.objects[Key])}

    def get_object(self, Bucket, Key):
        self._check("get_object")
        if Key not in self.objects:
            raise _missing("NoSuchKey", "GetObject")
        return {"Body": io.BytesIO(self.objects[Key])}

    def put_object(self, Bucket, Key, Body, ContentType=None):
        self._check("put_object")
        self.upload(Key, bytes(Body))

    def delete_object(self, Bucket, Key):
        self._check("delete_object")
        self.objects.pop(Key, None)
        self.modified.pop(Key, None)

    def list_objects_v2(self, Bucket, Prefix="", ContinuationToken=None):
        self._check("list_objects_v2")
        return {"Contents": [{"Key": k, "LastModified": self.modified[k]} for k in self.keys(Prefix)], "IsTruncated": False}
