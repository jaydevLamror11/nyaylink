"""Document vault limits and the category ids an advocate can file under (src/lib/vault/categories.ts)."""

MAX_FILE_BYTES = 10 * 1024 * 1024
UPLOAD_URL_TTL_SECONDS = 600
STALE_UPLOAD_SECONDS = 3600  # incoming/ objects and pending rows older than this are removed by the cleanup job
ADVOCATE_DOCUMENT_CATEGORIES = frozenset("pleadings orders client_docs agreements research templates other".split())
CLIENT_DOCUMENT_CATEGORIES = frozenset("identity property agreements notices receipts evidence other".split())
DOCUMENT_CATEGORIES = ADVOCATE_DOCUMENT_CATEGORIES | CLIENT_DOCUMENT_CATEGORIES  # what the schema accepts; the role is checked in the route
