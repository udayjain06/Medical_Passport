# Vercel Demo Deployment Readiness

**Assessment:** Deployment is blocked. No deployment, Git push, or production configuration change was performed.

## Status

| Area | Status | Finding |
|---|---|---|
| Git branch and working tree | VERIFIED | Inspected on `main` at `b9a93ba` (`demo`); this report is the only new uncommitted file. |
| Existing Vercel project link | BLOCKED | No `.vercel/project.json` exists at the repository, frontend, or backend roots. |
| Vercel CLI/authentication | BLOCKED | `vercel` is not installed, so account authentication and project settings cannot be inspected. |
| Existing frontend | PARTLY VERIFIED | `https://medical-passport.vercel.app` returns HTTP 200. The current deployed landing page is reachable. |
| Deployed API/demo | BLOCKED | `/api/auth/demo-status`, `/api/health/live`, `/api/health/ready`, `/healthz`, and `/readyz` return HTTP 404 on the existing domain. No backend deployment URL is configured or known. |
| Backend entrypoint | PARTLY VERIFIED | FastAPI exports `app` from `backend/app/main.py`; Vercel documents support for FastAPI app entrypoints including `app/main.py`. No project is linked to confirm actual build detection. |
| Production demo gate | BLOCKED | Current auth routes deliberately disable demo login whenever `APP_ENV=production`; settings also reject `DEMO_MODE=true` in production. A narrowly scoped dedicated deployment gate is not implemented. Do not enable demo access by changing only environment flags. |
| Persistent database | NOT CONFIGURED | The application defaults to SQLite. Production validation requires PostgreSQL via `postgresql+psycopg://`; no managed production database or deployment credentials were available to verify. Local demo data must not be copied. |
| Persistent private document storage | NOT CONFIGURED | `document_storage.py` reads/writes local filesystem paths. There is no object-storage adapter. Vercel functions cannot be treated as durable local document storage. No private Blob store/provider was available to configure or test. |
| Redis | NOT CONFIGURED | Production validation requires `REDIS_URL`. No managed Redis connection was available to verify. |
| Malware scanner | NOT CONFIGURED | Production validation requires `MALWARE_SCAN=clamav`; the app connects to ClamAV over TCP. No reachable production scanner was available to verify. Uploads must remain fail-closed. |
| Email | NOT CONFIGURED | Production disallows the console provider and requires configured SMTP or Resend. No delivery provider was tested. Demo login itself does not require email. |
| Public browser workflow | NOT TESTED | Without a deployed API, persistent services, and production demo gate, login, session persistence, documents, QR, and revocation cannot be verified on the public site. |
| Git push | NOT PERFORMED | The requested final push is gated on successful preview and production readiness checks. Those prerequisites are unavailable. |

## Required Vercel setup

Create/link two projects in the Vercel dashboard using the existing GitHub repository, without deploying to production yet:

1. Frontend project: Root Directory `frontend`, Next.js preset, production branch `main`, domain `medical-passport.vercel.app`.
2. Backend project: Root Directory `backend`, Python/FastAPI preset, separate backend domain. Confirm the `app` entrypoint is detected in a Preview deployment before proceeding.

Vercel project and deployment inspection requires an authenticated Vercel account. The local CLI and project link are currently absent; use the dashboard to link/create both projects or install/authenticate Vercel CLI and link each project. Do not deploy production yet.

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
- Private object-storage credentials only after a private storage adapter/provider is implemented and verified
- `DEMO_MODE` and a new explicit production demo-gate setting only after the gate is implemented, reviewed, and tested. The current code must keep `DEMO_MODE=false` in production.

**Frontend Preview and Production:**

- `API_ORIGIN` (the backend project’s HTTPS Preview or Production domain, respectively; never localhost)

## Safe continuation order

1. Link both projects and establish Preview deployments through Vercel; provide the backend Preview URL and service access.
2. Provision managed PostgreSQL, Redis, a reachable ClamAV service, email delivery, a private document store, and encryption-key backup. Do not load any local real patient data.
3. Implement and test Vercel-compatible persistent private document storage and a narrowly scoped production demo gate. Keep normal production demo access disabled until the demo database and account are explicitly confirmed.
4. Configure Preview environment variables and migrate a fresh/approved synthetic-only database. Run API, browser, document, and QR preview checks.
5. Only after Preview passes, configure Production, verify the production branch and domains, then commit/push and verify both deployments are Ready.

## References

- [Vercel FastAPI deployment documentation](https://vercel.com/docs/frameworks/backend/fastapi)
- [Vercel FastAPI deployment guide](https://vercel.com/kb/guide/ship-a-fastapi-app-on-vercel)
- [Vercel runtime filesystem limits](https://vercel.com/docs/functions/runtimes) (read-only filesystem; writable `/tmp` is scratch space)
- [Vercel Private Blob announcement and access model](https://vercel.com/changelog/vercel-private-blob-is-now-generally-available)
