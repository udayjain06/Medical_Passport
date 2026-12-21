# Medical Passport demo script

## Before the presentation

Use the front-end **Explore Demo** for a safe, quick walkthrough. It is a browser-only simulation using the fictional profiles Aarav Mehta and Ira Mehta. It does not call the backend, persist changes, upload documents, create a real share, or produce a scannable QR token.

If the frontend dependencies are already installed, start it from `frontend/`:

```powershell
npm run dev
```

Open the local URL printed by Next.js, then choose **Explore Demo**. The project’s README lists `http://localhost:3000` as the usual local frontend URL. The demo page can be shown without launching the backend.

For a backend demonstration, use the separate Playwright test environment with a disposable SQLite database and the local test email hook as described in `README.md`. Do not enable the hook on a shared or production service. Do not use a real medical record, a real email address, or a real patient identity.

## Suggested 8–10 minute walkthrough

### 1. Introduce the scope

Say: “Medical Passport collects patient-reported information and helps organize records. It does not make diagnoses or treatment recommendations. This walkthrough uses fictional data.” Point out the synthetic-data banner.

### 2. Show the overview

The page opens on Aarav Mehta’s fictional profile. Point to the patient-reported label, summary, and sample document count. Explain that page changes stay in local browser state.

### 3. Show profile fields

Open **Patient profile**. Show the fictional blood group, allergy answer, conditions, and contact. Edit one harmless field, then explain that the page state changes for this session only.

### 4. Show documents and review

Open **Documents & OCR**. Choose **Preview sample** for one item. Point out the visible “synthetic test document” notice. Return to the document list and show the sample candidate. Choose **Accept sample fact** or **Reject sample fact**, then read the message that the action was simulated. Explain that the production app has a separate upload/OCR/review flow and requires a person to resolve pending items before accepted facts enter the real timeline.

### 5. Show the timeline

Open **Medical timeline**. Identify which entries are sample history and which sample fact changed after the review choice. The display is illustrative and does not save to an account.

### 6. Show family switching

Open **Family profiles** and switch to Ira’s sample profile. Point out the “Dependent · sample only” label. Switch back to Aarav. Explain that this simulated switch does not create an actual dependent account or access grant.

### 7. Show emergency selection

Open **Emergency QR**. Change the selected fictional fields and press **Show QR preview**. Explain that the large label says it is not scannable. The preview has no expiry, access log, or security controls. Use **Revoke preview** to hide it.

### 8. Close with verified limits

Say: “A separate local Chromium test passed the synthetic account journey, including a real temporary QR link and public English/Hindi emergency page. The latest backend suite still has four failing fixtures and one skipped FHIR schema test. PostgreSQL and Docker Compose were not tested because Docker is unavailable here.”

## If a question asks for a real workflow

Show the Playwright screenshots in `presentation-assets/` and point to `frontend/tests/e2e/synthetic-journey.spec.ts`. State that the screenshot sequence includes a fresh synthetic account before profile completion. Do not claim that the browser-only `/demo` proves backend persistence or external-service behavior.

## Cleanup

No cleanup is needed for the front-end-only demo. Reloading the page resets its state. For the backend test journey, let the test use its isolated temporary SQLite database and synthetic account. Do not point it at a configured or shared database.
