# Untested work and differences from the synopsis

**Snapshot date:** 21 December 2026. This list separates what current local checks exercised from services or requirements that still need validation. “Not tested” does not mean the code is absent.

## Current failures and skipped checks

| Item | Current evidence | Work remaining |
|---|---|---|
| Full backend suite | Latest local `python -m pytest -q` reported **138 passed, 1 skipped**. | The optional FHIR R4 schema test skipped because `FHIR_R4_SCHEMA` was not set. |
| FHIR R4 JSON schema | `backend/tests/test_fhir_r4_schema.py:14–18` skipped because `FHIR_R4_SCHEMA` was not set. | Supply the downloaded HL7 R4 schema path and rerun the schema test. Do not present the focused bdl-1 test as a full schema validation. |
| Docker Compose and PostgreSQL | Docker CLI unavailable on this workstation. | Run `docker compose config`, build/start the stack on a Docker-enabled host, run migrations against PostgreSQL, and check service health and shutdown/restart behavior. |

## External services and production operations not tested live

- **SMTP or Resend:** browser email verification used the in-memory test email hook. Live inbox delivery, provider configuration, bounce handling, and production reset/verification links were not tested.
- **ClamAV:** scanner failure and infected-file behavior have synthetic tests, but no live ClamAV container/service scanned the Playwright upload.
- **Redis:** rate limiting has unit/API coverage for configured Redis and outage behavior. A live shared Redis service and multi-process rate-limit test were not run.
- **Document encryption in browser run:** encryption and key rotation have backend test coverage. The final browser journey did not configure a Fernet key, so that upload does not demonstrate encryption at rest. Legacy plaintext blobs remain readable by design.
- **External AI:** consent, redaction, and fallback are covered with synthetic provider stubs. No real AI endpoint or secret was configured or called.
- **Production hosting:** no deployed environment, TLS/proxy chain, secrets manager, backup/restore rehearsal, alerting, or incident exercise was verified.
- **Vercel backend:** root Services routing and private Blob storage are implemented and synthetically tested, but the Vercel project still builds only the frontend. The Vercel dashboard and required database, Redis, ClamAV, email, Blob, and secret settings are not configured. The hosted upload cap is 4 MiB to fit Vercel's standard 4.5 MB request limit; larger direct-to-Blob uploads are not implemented.
- **GitHub Actions:** the workflow file exists, but the latest local checks do not prove a hosted workflow ran successfully.
- **Physical devices and printing:** Playwright used desktop Chromium. Native mobile browsers, screen readers, physical QR scanners, and printed wallet-card output were not tested.
- **Clinical and privacy review:** no clinician, legal adviser, institutional privacy officer, or independent security tester approved the project.

## Differences from the synopsis

1. **Demo behavior:** synopsis asks for a demo with synthetic records. The current Explore Demo at `frontend/src/app/demo/page.tsx` is frontend-only and resets with browser page state. It does not exercise persistence or the backend. Older backend demo-login and seed code remain in the repository but are not the current entry point.
2. **Family roles:** viewer is read-only, while caregiver and editor currently share the same broad write access in `backend/app/profile_access.py:48`. The synopsis lists three roles but does not define this permission boundary. This implementation does not enforce a separate caregiver scope.
3. **FHIR scope:** the export is R4-aligned for supported resources and has a test for collection Bundle rule bdl-1. The official R4 schema check is skipped in the latest run. No ABDM/NHCX profile conformance is claimed.
4. **Language support:** the emergency page supports English and Hindi. The whole UI is not fully translated. Hindi-script OCR was not verified and is currently unsupported by the installed OCR model path.
5. **Profile first setup:** the project enforces a blood-group answer, allergy answer, and at least one emergency contact. Explicit answers can be `Unknown`, `No known allergies`, or `Not sure`. Blank and unrecorded values remain distinct.
6. **Offline card:** a browser-local encrypted offline card exists as an additional feature. It is device-specific and was not part of the synopsis’s required core scope; physical-device security was not tested.
7. **ABHA/ABDM:** connection is intentionally disabled. The status endpoint does not fake a successful link. No live linking or sandbox call was attempted.
8. **Schedule:** the synopsis Gantt chart is a 12-week plan, not a verified record of actual phase dates. The report does not invent dates.
9. **Related work:** the synopsis names ecosystem and product context. No independent competitive benchmark or clinical comparison was conducted for this report.
10. **Project success criterion:** the local full backend suite now passes; the optional FHIR schema test remains skipped without its schema file.
11. **Hosted uploads:** Vercel's default 4.5 MB request limit caps this deployment's upload size at 4 MiB. The full local 10 MiB limit is not available through the current hosted upload path.

## What the latest browser run did verify

The five passing Playwright tests ran locally with Python 3.11.18, a synthetic SQLite database, and no live provider credentials. They exercised the UI/API journey for signup and test-hook verification, required profile answers, an image upload and local extraction review, timeline creation, QR selection and public emergency views in English/Hindi, print layout, family profile creation and role paths, JSON/FHIR downloads, and account deletion. Screenshots in `presentation-assets/` came from this run, including a fresh account before profile completion.

The browser test does not prove the unavailable live integrations above or a configured Vercel Services deployment.
