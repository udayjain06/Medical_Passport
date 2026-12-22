# Medical Passport user guide

## What this guide covers

Medical Passport stores a patient-reported profile, documents, reviewed timeline facts, family access grants, and optional emergency links. It does not diagnose, recommend treatment, or verify clinical accuracy. Use only fictional records in demonstrations.

## Create and protect an account

1. Open the local app and choose **Create account**.
2. Enter a name, email, and password. Read and accept the Terms and acknowledge the Privacy notice. The signup screen records these acknowledgements.
3. Sign in and use **Resend verification email** if needed. Open the verification link sent by the configured email service.
4. If you forget your password, use **Forgot password** and follow the email link. The link expires and can be used once.

For local tests, the app can use a test-only email hook. That hook is not real email delivery and is disabled unless explicitly configured for tests.

## Complete the first profile

Open **My profile**. First setup requires:

- A blood group, including **Unknown** if you do not know it.
- An allergy answer. Choose **No known allergies** only when that is your answer; choose **Not sure** when uncertain. A blank field means **not recorded**.
- At least one emergency contact with a name and phone number.

Conditions and medications can remain blank when they have not been recorded. Existing profiles with missing required answers remain readable. The dashboard checklist points to the profile form until the required answers are saved.

The app presents profile details as patient-reported. It does not clinically verify them.

## Add a document and review extraction

1. Open **Documents** and choose a PDF, JPG, or PNG.
2. Open **Details** to preview the file or edit its category and date.
3. Choose **Run OCR and extraction**. The app reads PDF text where available and uses local OCR for pages that need it. Suggestions can be incomplete or wrong.
4. Compare each candidate with the source. Edit it, accept it, or reject it. You can save a draft and return later.
5. Review every pending candidate before confirmation. Only accepted medical facts enter the timeline. A possible name mismatch is a prompt for your review, not proof that a document belongs to someone else.

The optional external AI adapter is off unless configured. If enabled, the app asks for per-document consent and sends redacted OCR text to the configured provider. No external provider was used in the local browser verification.

## Use the timeline

Open **Timeline** to search and filter dated entries. Entries can link to their source document. You can edit or delete entries when your access role permits it. Mark unclear or conflicting facts as uncertain or conflicted so the record preserves that ambiguity.

## Create and manage an emergency link

1. Open **Emergency** and select the fields that a public link may show.
2. Choose an expiry and read the access notice. Anyone with the link can view the selected fields until it expires or you revoke or replace it.
3. Create the QR link. The public page is available without an account and labels the information as patient-reported and unverified.
4. Use the English/Hindi selector on the public emergency page. This language choice applies to that page; it does not translate the entire application.
5. Use **Print wallet card** to open the browser print layout. A physical printer and card stock were not tested.
6. Return to **Emergency** to view the access log, renew a link, or revoke it. A renewed link uses a new token and the old token stops working.

The link is not a medical alert service. Check the selected fields before sharing it.

## Family profiles and roles

An owner can create a dependent profile after confirming consent or lawful authority, then grant access to an existing account.

- **Viewer:** can view profile and records but cannot make writes.
- **Caregiver:** can currently write to the shared profile and its records.
- **Editor:** can currently write to the shared profile and its records.

Caregiver and editor currently receive the same broad write permission. The project does not enforce a narrower caregiver boundary yet. Owners can revoke a grant. Archiving a dependent hides it from selection and revokes its grants and active emergency links while retaining its history.

## Download or delete account data

Open **Data & privacy** or **Account settings**. The JSON export includes owned profiles and supported data. The FHIR download is a collection Bundle aligned with parts of FHIR R4; it is not validated as an ABDM/NHCX implementation. Account deletion requires the current password and typed confirmation. It removes the account, its associated records, stored document blobs, and share links in the covered deletion flow.

Consent and audit records are visible in account settings. The prototype does not yet have guide-approved privacy/retention wording.

## Explore Demo

Choose **Explore Demo** from the landing page. It opens a front-end-only walkthrough with fictional patients Aarav Mehta and Ira Mehta. It demonstrates profile editing, sample document previews, review choices, family switching, a sample emergency card, and export presentation. It does not call the backend, upload or process files, save changes to an account, or create real QR shares. Changes remain in the page’s browser state and reset when the page reloads.

For a backend journey, use the separate synthetic Playwright workflow described in `DEMO_SCRIPT.md`; do not use real patient data.

## Known limits

- Local browser verification used SQLite and a test email hook. SMTP/Resend delivery, PostgreSQL, Docker Compose, Redis, and ClamAV were not exercised as live services.
- The latest backend suite passed 135 tests after older fixtures were updated. The optional FHIR schema test was skipped because `FHIR_R4_SCHEMA` was unset. See `FINAL_PROJECT_REPORT.md` and `UNTESTED_AND_SYNOPSIS_GAPS.md`.
- The optional HL7 R4 schema test was skipped in the latest run because `FHIR_R4_SCHEMA` was not set.
- Live ABHA/ABDM linking is disabled. The app does not provide clinical advice or clinical validation.
