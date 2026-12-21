# Medical Passport explained for a beginner

## The idea in one minute

Medical Passport is a web app where a person can keep a profile and documents together. The backend stores the account data. The browser asks the backend for records and displays them. OCR reads text from a document and suggests facts. A person must review those suggestions before accepted facts enter the timeline. An emergency QR link is a separate, time-limited public view containing only fields the owner selected.

The project reports health information as patient-reported. It does not diagnose or recommend treatment.

## How a request travels through the app

1. The user clicks a page in the Next.js frontend.
2. A frontend API helper sends a same-origin request to the FastAPI backend.
3. FastAPI checks the signed session cookie and resolves which patient profile the user may access.
4. SQLAlchemy reads or updates the database. Alembic manages schema changes.
5. For documents, private storage keeps file bytes outside the frontend. The API can scan, decrypt, or process the bytes depending on configuration.
6. The API returns a response. The frontend displays the result and the current role controls which actions are available.

The local browser tests used a disposable SQLite database. The deployment configuration also describes PostgreSQL, Redis, and ClamAV, but those services were not run in this verification environment.

## Important project terms

- **Patient profile:** Name, required blood-group and allergy answers, contacts, and optional health details.
- **Document vault:** Uploaded PDF, JPG, or PNG files stored under generated private paths.
- **Candidate:** A suggestion extracted from a source document. It is not a confirmed fact until reviewed.
- **Timeline event:** A patient-entered event or an accepted fact with a date and optional source link.
- **Emergency share:** A random-token link with a selected field list and expiry.
- **Family grant:** A server-side permission for an existing account to view or write to a profile.
- **FHIR R4-aligned export:** A limited export of supported confirmed facts. It is not an ABDM/NHCX conformance claim.
- **Explore Demo:** A front-end-only simulation. It does not call the backend or save to an account.

## 25 likely viva questions and answers

### 1. What problem does Medical Passport address?

It gives a person one place to organize patient-reported health details, documents, and timeline facts, plus a limited emergency link. It does not replace a clinician. See [`docs/PRODUCT_SPEC.md`](PRODUCT_SPEC.md) and [`frontend/src/app/page.tsx`](../frontend/src/app/page.tsx).

### 2. What is the main technology stack?

The frontend uses Next.js, React, and TypeScript. FastAPI serves the API. SQLAlchemy connects the API to SQLite or PostgreSQL. Alembic manages schema changes. See [`frontend/package.json`](../frontend/package.json), [`backend/pyproject.toml`](../backend/pyproject.toml), and [`backend/app/database.py`](../backend/app/database.py#L9).

### 3. How does signup work?

The API validates signup fields, hashes the password, records versioned Terms/Privacy consent, creates the user and initial profile, and issues an authenticated session. See [`backend/app/routers/auth.py`](../backend/app/routers/auth.py#L95) and [`backend/tests/test_dpdp_consent.py`](../backend/tests/test_dpdp_consent.py#L9).

### 4. How does email verification work?

The API sends a signed, single-use verification link through a configured provider. The test-only email hook can expose the link during isolated tests. It is not a real delivery provider. See [`backend/app/routers/auth.py`](../backend/app/routers/auth.py#L336), [`backend/app/routers/auth.py`](../backend/app/routers/auth.py#L389), and [`frontend/tests/e2e/synthetic-journey.spec.ts`](../frontend/tests/e2e/synthetic-journey.spec.ts#L29).

### 5. How are passwords stored?

The password helper uses Argon2 through the configured password hashing library. The application stores a hash and verifies a submitted password against it. See [`backend/app/security.py`](../backend/app/security.py#L14).

### 6. What profile answers are required at first setup?

Blood group, allergy answer, and at least one emergency contact. Blood group may be `Unknown`; allergy answers include `No known allergies` and `Not sure`. Blank values stay unrecorded. See [`backend/app/schemas.py`](../backend/app/schemas.py#L96) and [`backend/tests/test_profile_completion.py`](../backend/tests/test_profile_completion.py#L32).

### 7. How does the app isolate one person’s records from another’s?

The backend resolves a profile from the signed-in user and an optional selected profile ID. An ungranted profile lookup returns not found. Tests use two accounts to check cross-user isolation. See [`backend/app/profile_access.py`](../backend/app/profile_access.py#L10) and [`backend/tests/test_phase1.py`](../backend/tests/test_phase1.py#L127).

### 8. How are uploaded documents handled?

The API checks authentication, file type and configured size limits, resolves the profile role, scans the upload, and writes bytes to private storage using generated IDs. See [`backend/app/routers/documents.py`](../backend/app/routers/documents.py#L94), [`backend/app/document_storage.py`](../backend/app/document_storage.py#L26), and [`backend/tests/test_documents.py`](../backend/tests/test_documents.py#L21).

### 9. How does PDF text extraction differ from OCR?

PDF text extraction reads embedded text already present in a PDF. OCR recognizes text from page images. The project reads PDF text per page and can use OCR on sparse pages. See [`backend/tests/test_document_workflows.py`](../backend/tests/test_document_workflows.py#L13) and [`backend/tests/test_document_workflows.py`](../backend/tests/test_document_workflows.py#L29).

### 10. Why does OCR output need review?

OCR and extraction can misread text or associate a document with the wrong person. The app flags possible name mismatches and asks the user to compare candidates with the source. It does not treat a candidate as a diagnosis. See [`backend/tests/test_document_workflows.py`](../backend/tests/test_document_workflows.py#L56) and line 88.

### 11. How does the app stop unreviewed facts from reaching the timeline?

The extraction endpoint stores candidate review states. Confirmation rejects a set with pending candidates and creates timeline facts only from accepted candidates. See [`backend/app/routers/extraction.py`](../backend/app/routers/extraction.py#L299) and [`backend/tests/test_production_hardening.py`](../backend/tests/test_production_hardening.py#L51).

### 12. How do lab results avoid saving a test label without a value?

The rule extractor requires a result value in addition to the test name. Tests cover missing, numeric, and qualitative values. See [`backend/tests/test_lab_results.py`](../backend/tests/test_lab_results.py#L16).

### 13. What can a user do with a timeline event?

Events can be listed with filters, created, read, edited, or deleted. Source and uncertainty/conflict details can be preserved. See [`backend/app/routers/timeline.py`](../backend/app/routers/timeline.py#L84) and [`backend/tests/test_timeline.py`](../backend/tests/test_timeline.py#L7).

### 14. What is the difference between family roles?

Viewer is read-only. Caregiver and editor both pass the same write check, so the current code does not give them different write scopes. See [`backend/app/profile_access.py`](../backend/app/profile_access.py#L48) and [`frontend/tests/e2e/phase1.spec.ts`](../frontend/tests/e2e/phase1.spec.ts#L481).

### 15. How does an emergency QR link limit access?

The database stores a hash of a random token, the selected field set, expiry, and revocation state. The public endpoint checks those fields before returning an emergency summary. See [`backend/app/routers/emergency.py`](../backend/app/routers/emergency.py#L57) and [`backend/app/routers/emergency.py`](../backend/app/routers/emergency.py#L311).

### 16. What happens when a QR link is renewed or revoked?

Renewal issues a new token and revokes the previous share. Revocation makes the public lookup unavailable. Tests cover expiry and replaced-token behavior. See [`backend/tests/test_emergency.py`](../backend/tests/test_emergency.py#L44) and [`backend/tests/test_production_hardening.py`](../backend/tests/test_production_hardening.py#L189).

### 17. How does the public emergency page avoid showing extra fields?

The share stores an allowlist and the API returns only the selected details. The current browser journey unchecks fields and confirms they are absent. See [`backend/tests/test_emergency.py`](../backend/tests/test_emergency.py#L8) and [`frontend/tests/e2e/synthetic-journey.spec.ts`](../frontend/tests/e2e/synthetic-journey.spec.ts#L71).

### 18. Does the project have a full Hindi interface?

No. The public emergency page has English and Hindi text. The whole account interface is not translated, and Hindi-script OCR was not demonstrated. See [`frontend/tests/e2e/synthetic-journey.spec.ts`](../frontend/tests/e2e/synthetic-journey.spec.ts#L90) and [`docs/ARCHITECTURE.md`](ARCHITECTURE.md).

### 19. What security measures exist for stored files and OCR text?

Fernet encryption can protect file bytes and encrypted text fields when a key is configured. Key rotation code and synthetic tests exist. Legacy plaintext can still be read, and the UI journey did not configure a key. See [`backend/app/crypto_storage.py`](../backend/app/crypto_storage.py#L10), [`backend/app/document_storage.py`](../backend/app/document_storage.py#L26), and [`backend/tests/test_crypto_rotation.py`](../backend/tests/test_crypto_rotation.py#L34).

### 20. What happens if the malware scanner fails?

The upload route returns an error and does not persist the file when the required scanner reports a failure. The test simulates a scanner outage; a live ClamAV service was not run. See [`backend/tests/test_malware_scan.py`](../backend/tests/test_malware_scan.py#L82).

### 21. What does the FHIR export contain?

It builds an R4-shaped collection Bundle from the active profile and supported confirmed, non-conflicted timeline events. It omits the collection `total` field under bdl-1. The official JSON schema test was skipped in the latest run. See [`backend/app/routers/export.py`](../backend/app/routers/export.py#L143) and [`backend/tests/test_fhir_export.py`](../backend/tests/test_fhir_export.py#L116).

### 22. What happens when an account is deleted?

The endpoint requires password confirmation, then deletes the account and covered related records and stored file blobs. A synthetic backend test checks the deletion flow. See [`backend/app/routers/auth.py`](../backend/app/routers/auth.py#L544) and [`backend/tests/test_production_hardening.py`](../backend/tests/test_production_hardening.py#L255).

### 23. What is Explore Demo?

It is a client-side fictional walkthrough with Aarav and Ira. Edits and review choices stay in page state and do not call the backend. The QR preview is explicitly illustrative and not scannable. See [`frontend/src/app/demo/page.tsx`](../frontend/src/app/demo/page.tsx#L19) and [`frontend/src/app/demo/page.tsx`](../frontend/src/app/demo/page.tsx#L69).

### 24. What are the latest test results?

The latest Chromium run passed five Playwright tests, and Ruff, frontend lint, typecheck, and production build passed. Backend pytest reported 131 passed, 4 failed, 1 skipped. Four tests still have old fixtures that omit required profile values. See [`PROJECT_LOG.md`](../PROJECT_LOG.md#L3) and [`FINAL_PROJECT_REPORT.md`](FINAL_PROJECT_REPORT.md#L100).

### 25. What is still needed before a production deployment?

Fix and rerun the four test fixtures, run the FHIR schema test, validate Docker Compose/PostgreSQL/Redis/ClamAV, configure real email delivery and keys, and obtain operations, privacy, security, and clinical review. No ABHA connection should be attempted without official onboarding and credentials. See [`UNTESTED_AND_SYNOPSIS_GAPS.md`](UNTESTED_AND_SYNOPSIS_GAPS.md) and [`DEPLOYMENT.md`](DEPLOYMENT.md).
