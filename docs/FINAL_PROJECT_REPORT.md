# Medical Passport

## Final project report

- **Synopsis title:** *Medical Passport: A Patient-Controlled Medical Timeline and Emergency QR Summary for India*
- **Institution:** ABES Engineering College, Department of Computer Science and Engineering
- **Session:** 2026–27
- **Project team listed in the synopsis:** Utkarsh Keshari, Urfa Hamid, Vaibhav Chaturvedi, and Uday Jain
- **Project guide:** not supplied in the synopsis copy
- **Report date:** 21 December 2026

## Executive summary

Medical Passport is a responsive web application for keeping a patient-reported health profile, private medical documents, reviewed timeline entries, family-profile access, and time-limited emergency QR links together. A document can be uploaded, processed with local text extraction/OCR, reviewed item by item, and confirmed into the timeline. A QR link exposes only the fields the owner selected and can be renewed or revoked.

The latest synthetic browser verification completed five Playwright tests against a local app. The complete journey covered signup, test-hook email verification, profile completion, upload and extraction review, timeline, QR/wallet card, English and Hindi public emergency views, family profile creation, export, and account deletion. Frontend lint, TypeScript typecheck, and production build also passed. The current full backend suite reported **131 passed, 4 failed, and 1 skipped**, with one deprecation warning. The four failures use older request data that omits now-required profile answers. They remain failures until those fixtures are updated and the suite is rerun.

The result is **suitable for a supervised student demonstration with synthetic data, with the backend test failures disclosed**. It is not a production, clinical, legal, or ABDM readiness certification. Docker/PostgreSQL, live email delivery, live ClamAV/Redis, the optional AI provider, and the official FHIR schema check were not exercised in the latest run.

## 1.1 Problem introduction and motivation

Health documents and patient details can be spread across clinics, email, paper files, and family members. A person may not be able to explain their history during an emergency. The synopsis proposes a patient-controlled record that keeps a short profile and a reviewed timeline available, with a limited emergency view that the patient can share deliberately.

The application labels profile and timeline information as patient-reported. OCR creates suggestions; it does not make a diagnosis or provide treatment advice. This boundary reduces the chance that an unreviewed extraction is treated as established clinical information.

## 1.1.2 Objectives

The project objectives in the synopsis are to provide account and profile workflows; accept medical documents; extract candidate facts; require patient review; build a source-linked timeline; issue and manage emergency QR links; support basic family access; export or delete account data; and keep ABHA/ABDM linking behind official onboarding and sandbox access.

The code includes these product areas. Their current verification level is summarized in the requirement table below. The demo entry point is intentionally a frontend-only walkthrough, while the Playwright journey exercises a separate local backend using synthetic records.

## 1.1.3 Scope

The current scope is a local web application with a Next.js/React frontend and FastAPI backend. It supports English and a limited Hindi emergency page, PDF/JPG/PNG document handling, a local OCR/extraction path, patient review, timeline records, family access grants, JSON and FHIR R4-aligned exports, and account deletion.

Out of scope are medical diagnosis or treatment advice, clinical validation, live ABHA linking, a complete Hindi interface, a native mobile app, a real emergency response service, and production certification. The optional offline emergency card exists as an additional browser feature; it was not part of the required core user journey verified here.

## 1.2 Related work and standards context

The synopsis discusses India’s ABDM ecosystem and standards such as HL7 FHIR R4. This project keeps its ABHA/ABDM connector disabled until approved onboarding and credentials are available. The export is described as **FHIR R4-aligned**, not as an ABDM or NHCX implementation. The latest report does not claim independent benchmarking against the products or programmes discussed in the synopsis.

## 1.3 Software and hardware requirements

| Area | Verified or specified setup |
|---|---|
| Backend runtime | Python 3.11.18 was used for the local synthetic browser journey. |
| Backend | FastAPI, SQLAlchemy, Alembic, SQLite for the local run. PostgreSQL is configured for deployment but was not run locally. |
| Frontend | Next.js 16.4.5, React 19.3.0, TypeScript; Chromium Playwright. |
| Supporting services | Redis and ClamAV are configured options; live service operation was not tested because Docker was unavailable. |
| Development hardware | A Windows workstation with Python 3.11 and Node.js. No production sizing or hardware benchmark was performed. |

The source configuration is documented in [`backend/pyproject.toml`](../backend/pyproject.toml), [`frontend/package.json`](../frontend/package.json), and [`docker-compose.yml`](../docker-compose.yml). These files describe configuration; they do not prove that the external services ran.

## 1.4 Proposed method and implementation

The synopsis divides the work into ten phases. The implemented path follows the same order: review requirements, design data and routes, create accounts and profiles, store documents, extract candidate facts, review candidates, create timeline entries, create emergency shares, add family/security controls, and verify the result.

### Account and profile flow

Signup stores versioned Terms acceptance and Privacy acknowledgement. Email verification and password reset use expiring single-use tokens. First profile save requires a blood-group answer, an allergy answer, and at least one emergency contact. `Unknown`, `No known allergies`, and `Not sure` are explicit answers; blank values remain “not recorded.” The API schema enforces these requirements, and legacy incomplete profiles can still be read. See [`backend/app/schemas.py`](../backend/app/schemas.py#L96), [`backend/app/routers/profile.py`](../backend/app/routers/profile.py#L34), and [`backend/tests/test_profile_completion.py`](../backend/tests/test_profile_completion.py#L32).

### Document, extraction, and review flow

The document route checks supported file types and limits, invokes the configured scanner, and stores documents under private generated paths. PDF text extraction reads embedded text per page; sparse pages can use local OCR. Rules create candidate facts and name/date warnings. The patient can save a draft and accept, edit, or reject candidates. Confirmation requires pending items to be resolved, and only accepted medical facts become timeline entries. See [`backend/app/routers/documents.py`](../backend/app/routers/documents.py#L94), [`backend/app/routers/extraction.py`](../backend/app/routers/extraction.py#L122), and [`backend/tests/test_document_workflows.py`](../backend/tests/test_document_workflows.py#L60).

The app has an optional external AI adapter. Consent and redaction behavior have synthetic unit/API coverage, but no live provider call was made. The local browser run did not configure a document-encryption key or live malware scanner, so the Playwright upload should not be presented as proof of encrypted-at-rest or ClamAV-backed operation. Separate tests cover encryption and scanner failure paths.

### Timeline, emergency access, and family profiles

Timeline events support dates, source references, filters, edits, conflict/uncertainty states, and deletion. Emergency shares store token hashes and a selected-field allowlist. Public lookups require a valid, unexpired, unrevoked share. Renewal creates a new token and revokes the old one; access events are logged. The public page has English/Hindi language selection and patient-reported/unverified labels. The browser journey confirmed that unchecked fields did not appear.

Family members can be granted viewer, caregiver, or editor access. Viewers are read-only. Caregiver and editor currently have the same broad write permissions, so their role names do not represent a meaningful difference in authority yet. Dependent archival keeps history while revoking grants and active shares.

### Export, deletion, and ABHA boundary

The JSON export and FHIR download are available in the account UI. FHIR Bundles omit `total` for collection type, covered by a regression test for R4 rule bdl-1. The optional full HL7 JSON schema test was skipped in the latest run because `FHIR_R4_SCHEMA` was unset. Account deletion requires password confirmation. The ABHA status endpoint reports that linking is blocked and the connect endpoint rejects live linking until official sandbox onboarding and credentials are supplied.

## 1.5 Deliverables and success criteria

The synopsis calls for a working prototype, source code, documentation, test evidence, a report, a presentation, and a demo with synthetic data. This package provides an updated guide, a synthetic demo script, draft Privacy and Terms text, this final report, an explainer with 25 viva questions, a tested-gap list, a ten-slide deck, and screenshots copied from the verified Playwright run.

The end-to-end browser criteria passed in the latest run. The synopsis criterion that the **full backend test suite passes** is not met yet. The four test failures are listed below. Live infrastructure and legal/clinical review are still outstanding.

### Verification results

| Check | Latest recorded result | Boundary |
|---|---|---|
| Backend `python -m pytest -q -p no:cacheprovider` | **131 passed, 4 failed, 1 skipped, 1 warning** in 26.66 seconds. | Four failures are stale profile fixtures. The FHIR R4 schema test skipped because `FHIR_R4_SCHEMA` was unset. |
| Ruff | `ruff format --check app tests alembic`: **76 files already formatted**. `ruff check app tests alembic`: **All checks passed**. | Backend checks only. |
| Frontend lint and typecheck | **Passed**. | Local installed dependencies. |
| Frontend production build | **Passed**, including 20/20 static-generation steps. | Local Next.js production build; not a Docker image build. |
| Playwright | **5 passed (1.1m)**. | Chromium, synthetic accounts, isolated SQLite, local test email hook. |
| Python runtime | **3.11.18**. | Used for the local browser journey. |
| Alembic SQLite | Recorded fresh SQLite `upgrade head` and `alembic check` passed. | PostgreSQL migration/runtime path not exercised. |
| Docker Compose/PostgreSQL | **Not run**. | Docker CLI is unavailable on the workstation. |
| SMTP/Resend, Redis, ClamAV, external AI | **Not tested live**. | Test adapters and failure paths have code/test coverage; this is not a live integration result. |

### Current backend test failures

The latest run has these four failures:

1. `backend/tests/test_emergency.py:8` — the setup profile PUT at lines 12–23 has no emergency contacts, so the required-profile validation rejects it and the later assertion sees the registration name.
2. `backend/tests/test_family_access.py:9` — the viewer PUT at lines 39–48 sends only `full_name`, so schema validation returns 422 before the role guard can return the expected 403. Update the request to send a complete valid profile and keep the expected 403.
3. `backend/tests/test_family_access.py:66` — the dependent-create request at lines 75–82 omits blood group, allergy answer, and emergency contact.
4. `backend/tests/test_family_access.py:184` — the dependent-create fixture in the archive test also omits the now-required profile answers.

These failures do not justify weakening the API validation or changing the viewer expectation. They require complete synthetic request fixtures, followed by another full run.

## Requirement status table

Status reflects the latest run and source/test evidence, not comments or filenames.

| ID | Requirement | Status | Evidence | What remains |
|---|---|---|---|---|
| A | Signup, email verification, password reset | **PARTIAL** | [`synthetic-journey.spec.ts`](../frontend/tests/e2e/synthetic-journey.spec.ts#L19) verifies signup and local test-hook verification; [`test_password_reset.py`](../backend/tests/test_password_reset.py#L27) covers reset logic. | Run SMTP/Resend delivery against a configured test mailbox and verify link expiry/handling end to end. |
| B | Health profile and required first answers | **DONE** | [`schemas.py`](../backend/app/schemas.py#L96), [`test_profile_completion.py`](../backend/tests/test_profile_completion.py#L32), and browser profile step at [`synthetic-journey.spec.ts`](../frontend/tests/e2e/synthetic-journey.spec.ts#L34). | None for the specified behavior; update stale family/emergency test fixtures. |
| C | Document vault, file checks, malware scan, encryption, preview | **PARTIAL** | Upload/preview is in [`synthetic-journey.spec.ts`](../frontend/tests/e2e/synthetic-journey.spec.ts#L46); scanner-down test is [`test_malware_scan.py`](../backend/tests/test_malware_scan.py#L82); encryption test is [`test_production_hardening.py`](../backend/tests/test_production_hardening.py#L238). | Run ClamAV and encryption-enabled storage in an integration environment. The browser run itself had neither live scanner nor encryption key configured. |
| D | OCR and extraction, confidence, mismatch warning, optional AI | **PARTIAL** | PDF/OCR rules and draft tests: [`test_document_workflows.py`](../backend/tests/test_document_workflows.py#L13); mismatch warning: line 88; AI consent tests: [`test_ai_consent_safety.py`](../backend/tests/test_ai_consent_safety.py#L18). | Validate extraction quality against a broader synthetic corpus, calibrate confidence, and test an approved external provider if enabled. |
| E | Accept/edit/reject each candidate before timeline | **DONE** | [`extraction.py`](../backend/app/routers/extraction.py#L252) and the verified browser review at [`synthetic-journey.spec.ts`](../frontend/tests/e2e/synthetic-journey.spec.ts#L46). | None for the verified local flow. |
| F | Dated, filterable, editable, source-linked timeline | **DONE** | [`timeline.py`](../backend/app/routers/timeline.py#L84) and [`test_timeline.py`](../backend/tests/test_timeline.py#L7); browser journey adds a timeline event at lines 46–69. | None for the tested local flow. |
| G | Emergency QR selection, expiry, revoke, renew, view log | **DONE** | [`emergency.py`](../backend/app/routers/emergency.py#L56), expiry test [`test_emergency.py`](../backend/tests/test_emergency.py#L44), access-log test [`test_production_hardening.py`](../backend/tests/test_production_hardening.py#L143), renewal test at line 189, and field allowlist browser assertions at [`synthetic-journey.spec.ts`](../frontend/tests/e2e/synthetic-journey.spec.ts#L71). | Live-device scanning and production monitoring were not tested. |
| H | Public emergency page, English/Hindi, patient-reported label, wallet card | **DONE** | Public page route [`emergency/[token]/page.tsx`](../frontend/src/app/emergency/%5Btoken%5D/page.tsx); language and print assertions in [`synthetic-journey.spec.ts`](../frontend/tests/e2e/synthetic-journey.spec.ts#L71). | Physical print output and non-Chromium mobile devices remain untested. |
| I | Family profiles and viewer/caregiver/editor | **PARTIAL** | Role gate [`profile_access.py`](../backend/app/profile_access.py#L48); browser coverage [`phase1.spec.ts`](../frontend/tests/e2e/phase1.spec.ts#L481). | Caregiver and editor currently have the same write permission. Two existing API family tests fail because their fixtures omit required profile fields. |
| J | Data download, FHIR R4 closeness, permanent deletion | **PARTIAL** | Export/deletion browser step [`synthetic-journey.spec.ts`](../frontend/tests/e2e/synthetic-journey.spec.ts#L125); bdl-1 regression [`test_fhir_export.py`](../backend/tests/test_fhir_export.py#L116); deletion test [`test_production_hardening.py`](../backend/tests/test_production_hardening.py#L255). | Run the official R4 schema test and document the supported resource subset. It was skipped in the latest run. |
| K | Consent and purpose limitation | **PARTIAL** | [`test_dpdp_consent.py`](../backend/tests/test_dpdp_consent.py#L9) covers consent records, withdrawal of emergency-sharing consent, and payload-free audit log. | Guide approval of privacy/terms, retention, contact, and operational data-subject request wording. No legal compliance claim is made. |
| L | Argon2, secure sessions, Fernet, rotation, Redis limits, audit logs | **PARTIAL** | [`security.py`](../backend/app/security.py#L18), [`test_crypto_rotation.py`](../backend/tests/test_crypto_rotation.py#L34), [`test_rate_limit.py`](../backend/tests/test_rate_limit.py#L26), and [`test_operations_hardening.py`](../backend/tests/test_operations_hardening.py#L106). | Verify configured production services and complete an independent security review. The latest full test suite is not green. |
| M | SQLite/PostgreSQL, Alembic, Compose, CI, pytest, Ruff, Playwright | **PARTIAL** | Ruff, pytest, browser, build, and SQLite migration results above; Compose is defined in [`docker-compose.yml`](../docker-compose.yml). | Fix four failing fixtures. Run the GitHub Actions workflow and Compose with PostgreSQL on a Docker-enabled host, then verify migrations and health checks. |
| N | ABHA/ABDM readiness only, no fake connection | **DONE** | [`abha.py`](../backend/app/routers/abha.py#L11) reports blocked status and rejects live connect; [`test_abha_status.py`](../backend/tests/test_abha_status.py#L4). | Official onboarding, specifications, approval, and sandbox credentials are prerequisites for any future live work. |
| O | Architecture, data model, security/privacy, deployment, user guide | **PARTIAL** | Existing [`ARCHITECTURE.md`](ARCHITECTURE.md), [`DATA_MODEL.md`](DATA_MODEL.md), [`SECURITY_PRIVACY.md`](SECURITY_PRIVACY.md), [`DEPLOYMENT.md`](DEPLOYMENT.md), and this updated guide. | Draft legal text still needs guide approval. Infrastructure deployment and privacy/security review remain outstanding. |
| P | Synthetic demo, project report, presentation | **DONE** | Frontend demo at [`demo/page.tsx`](../frontend/src/app/demo/page.tsx#L19); Playwright journey at [`synthetic-journey.spec.ts`](../frontend/tests/e2e/synthetic-journey.spec.ts#L15); this report and the accompanying deck. | The frontend demo is a UI walkthrough and does not persist to the backend. |

**Counts:** 7 DONE, 9 PARTIAL, 0 MISSING, 0 BROKEN, 0 UNVERIFIED. The skipped FHIR schema and unavailable live services are called out within the relevant partial requirements and in `UNTESTED_AND_SYNOPSIS_GAPS.md`.

## 1.6 Stakeholders

The intended users are patients who want to organize their own information, family members with explicit access, and emergency readers who receive a patient-created link. Project stakeholders include the student team, project guide, college department, and any future operator responsible for hosting and support. Medical professionals are not represented as validating or endorsing the application.

## 1.7 Synopsis schedule

The synopsis contains a 12-week Gantt plan. It is a planned sequence, not a verified calendar of actual work. The project log records implementation and testing activity, but this report does not assign invented completion dates to the synopsis phases.

## 1.8 References

### Project references

- *Medical Passport Synopsis Final 1.pdf*, supplied synopsis, pages 1–6.
- [HL7 FHIR R4 downloads](https://hl7.org/fhir/R4/downloads.html), referenced by the optional schema test.
- [Digital Personal Data Protection Act, 2023](https://www.meity.gov.in/static/uploads/2024/02/Digital-Personal-Data-Protection-Act-2023.pdf), official MeitY-hosted text. Draft privacy and terms wording still requires guide/legal review.
- [Digital Personal Data Protection Rules, 2025](https://www.meity.gov.in/documents/act-and-policies/digital-personal-data-protection-rules-2025-gDOxUjMtQWa), official MeitY listing; a December 2025 corrigendum is listed there as well.

### Code and verification evidence

- [`PROJECT_LOG.md`](../PROJECT_LOG.md) records dated changes and previous verification runs. This report states the latest backend failure count separately so older green results are not mistaken for current results.
- [`frontend/tests/e2e/synthetic-journey.spec.ts`](../frontend/tests/e2e/synthetic-journey.spec.ts) is the principal current synthetic browser journey.
- Backend API tests are under [`backend/tests/`](../backend/tests/); the latest full suite result is 131 passed, 4 failed, 1 skipped.

## Conclusion

The project implements the main patient-controlled profile, document review, timeline, emergency link, family access, export, and deletion workflows. The latest Chromium journey passed with synthetic accounts, and the frontend build and static checks passed. Four stale backend fixtures still fail the full suite. Docker/PostgreSQL, live mail/scanner/rate-limiter/AI services, and the optional FHIR schema run remain unverified. The app can support a controlled student demo after clearly disclosing these limits; production or clinical use needs operational, security, privacy, and guide review first.
