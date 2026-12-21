# Vercel Backend Readiness

**Current result:** The frontend is reachable, but Vercel does not route requests to FastAPI. This report records the dashboard inspection and the Vercel wiring added on `audit-fixes`.

## Status

| Area | Status | Finding |
|---|---|---|
| Production frontend | REACHABLE | `https://medical-passport.vercel.app/` serves the landing page. |
| Production API | BROKEN | `/api/health/live` and `/api/health/ready` return Vercel 404 `DNS_HOSTNAME_RESOLVED_PRIVATE`, not FastAPI health JSON. |
| Vercel project | FRONTEND-ONLY | Dashboard shows Root Directory `frontend`, Next.js preset, and production branch `main`. |
| Preview | FRONTEND-ONLY | The `audit-fixes` preview serves the frontend; its API health path also returns the Vercel private-destination 404. |
| Service configuration in Git | ADDED | Root `vercel.json` declares Next.js and FastAPI services, API/health routing, and the server-side `BACKEND_URL` binding. |
| Vercel Blob adapter | LOCALLY TESTABLE | A private Blob adapter encrypts before upload; synthetic client tests exercise save, read, rotate, and delete. No live Blob store is connected. |
| Backend environment | NOT CONFIGURED | No PostgreSQL, Redis, ClamAV, SMTP/Resend, private Blob store, or production secrets are configured in Vercel. |
| Browser/API workflows | NOT VERIFIED | The API cannot start and serve health until the Vercel project and backend environment are configured. |

## Required Vercel setup

The repo now configures both services in one Vercel project. Set the existing project's Root Directory to the repository root and Framework Preset to **Services** after preparing backend Preview settings. Keep `main` as the production branch; the `audit-fixes` branch should deploy as Preview. Do not change Production until Preview passes.

## Required environment variable names

Set secrets only in the appropriate Vercel project/environment settings. Never set backend secrets as `NEXT_PUBLIC_*`.

**Backend Preview and Production (values must be obtained/generated and tested by the project owner):**

- `APP_ENV=production`
- `SECRET_KEY`
- `DATABASE_URL` (managed PostgreSQL `postgresql+psycopg://` URL with provider-required SSL options)
- `CORS_ORIGINS` (exact frontend HTTPS origin only)
- `PUBLIC_APP_URL` (frontend HTTPS origin)
- `COOKIE_SECURE=true`
- `TRUSTED_PROXY_COUNT` (derive from verified proxy topology; current production validator requires at least 1)
- `REDIS_URL`
- `MALWARE_SCAN=clamav`, `CLAMAV_HOST`, `CLAMAV_PORT`, `CLAMAV_TIMEOUT_SECONDS`
- `EMAIL_PROVIDER` (`smtp` or `resend`, not `console`), plus the selected provider’s existing settings
- `DOCUMENT_ENCRYPTION_KEYS` (generated Fernet key list; maintain a secure backup and rotation plan)
- `BLOB_STORE_ID` from a private Vercel Blob store connected to the project; Vercel supplies OIDC credentials.
- `DOCUMENT_STORAGE_BACKEND=vercel_blob`; local filesystem storage is not suitable for Vercel functions.
- `DOCUMENT_MAX_SIZE_BYTES=4194304` and frontend `NEXT_PUBLIC_DOCUMENT_MAX_SIZE_MB=4`; Vercel's standard 4.5 MB body limit includes multipart overhead, so the app limits hosted files to 4 MiB.
- Keep `DEMO_MODE=false` in Production.

**Frontend Preview and Production:** `BACKEND_URL` is supplied by the service binding in root `vercel.json`; do not set a localhost API origin on Vercel.

## Safe continuation order

1. Prepare Preview values for isolated PostgreSQL, Redis, a reachable ClamAV service, SMTP/Resend, private Blob, Fernet keys, and exact HTTPS origins. Use a fresh synthetic-only database.
2. Change Root Directory to the repository root and Framework Preset to Services.
3. Deploy `audit-fixes` as Preview. Check `/healthz`, `/readyz`, and the full synthetic browser flow, including upload, OCR, QR, and deletion.
4. Keep Production on `main` until Preview is verified and the owner reviews the release. Do not copy local demo data.

## References

- [Vercel Services with FastAPI and Next.js](https://vercel.com/kb/guide/python-backend-on-vercel)
- [Vercel Services routing](https://vercel.com/docs/services/routing)
- [Private Vercel Blob and OIDC](https://vercel.com/docs/vercel-blob/private-storage)
- [Vercel Blob Python SDK](https://vercel.com/docs/vercel-blob/python-sdk-reference)
- [Supported Vercel Python versions](https://vercel.com/docs/functions/runtimes/python/python-version)
