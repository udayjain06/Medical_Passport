# Privacy notice draft

> **DRAFT — NEEDS GUIDE APPROVAL**
>
> This is project text for review. It is not legal advice and does not certify compliance with the Digital Personal Data Protection Act, 2023 or any Rules. The guide must approve the data controller identity, contact channel, purposes, retention schedule, processors, rights process, and effective date before anyone publishes or relies on it.

## Who is responsible

- **Project/service owner:** `[[Guide-approved legal entity or project owner]]`
- **Privacy contact:** `[[Guide-approved email and postal/contact details]]`
- **Effective date and notice version:** `[[To be assigned after approval]]`

## Information the prototype can handle

Medical Passport can store account details, patient profile answers, emergency contacts, family-profile access grants, uploaded documents, extracted candidate text, accepted timeline facts, emergency-share metadata and access events, consent records, and technical audit events. The local test and demonstration data described in the project documents are synthetic.

## Why information is used

The prototype uses information to create and secure an account; maintain the profile and document vault; extract text and prepare suggestions for the account holder’s review; maintain the timeline; manage family access and emergency links; provide exports and deletion; record consent and security events; and operate or debug the service.

The app does not intentionally use this information to diagnose a condition or recommend treatment. The project has not completed an independent clinical review.

## Sharing and external processing

An emergency link can be viewed by anyone who has the link until it expires or is revoked. It displays only the fields selected when the link is created. A user may grant an existing account family access.

If the optional AI adapter is enabled, the app requests per-document consent and sends redacted OCR text to the configured provider. The provider name and processing time can be recorded. **Before a real deployment, insert the approved provider name, processing location, contract, retention terms, and exact redaction description here.** No live provider was used in the reported browser test.

Email verification and password reset may use SMTP or Resend after configuration. **Insert approved provider and retention details before enabling real accounts.**

## Security and retention

The code includes account authorization, signed session cookies, audit events, optional encryption for documents and OCR data, and configurable rate limiting and malware scanning. The latest local browser run did not use live ClamAV or an encryption key. These design features do not establish that a production deployment is secure.

- **Retention period:** `[[Guide-approved schedule for accounts, documents, logs, backups, and deleted records]]`
- **Backups and deletion delay:** `[[Guide-approved behavior and timing]]`
- **Subprocessors:** `[[Guide-approved infrastructure, email, malware-scanning, and optional AI providers]]`

## User choices and requests

The current interface records acceptance of a versioned Terms document and acknowledgement of a versioned Privacy notice. Emergency-sharing consent can be withdrawn, which revokes active links created by the account. Users can download a JSON export and request permanent account deletion from the account settings UI.

**Request channel and response process:** `[[Guide-approved process for access, correction, withdrawal, deletion, grievance, and other applicable requests]]`

## Children and family profiles

The app lets an account holder create a dependent profile after confirming consent or lawful authority. It does not independently verify a guardian’s authority. **The guide must approve minimum age rules, child notices, guardian verification, and any special handling before use with real people.**

## Changes and complaints

This notice may need updating when the service, providers, law, or deployment changes. Contact `[[Guide-approved privacy contact]]` with a privacy question or complaint.

## Approval checklist for the guide

- Confirm who operates the service and who controls each purpose.
- Approve the purposes, fields collected, notices, and consent wording.
- Set deletion, backup, audit-log, and provider retention periods.
- Identify all processors, locations, contracts, and transfer details.
- Approve a real request and grievance process, including contact details.
- Decide the age and dependent-profile safeguards.
- Review the current Act, Rules, commencement notices, and applicable institutional policy.

## References for review

- [Digital Personal Data Protection Act, 2023 (MeitY-hosted PDF)](https://www.meity.gov.in/static/uploads/2024/02/Digital-Personal-Data-Protection-Act-2023.pdf)
- [Digital Personal Data Protection Rules, 2025 (MeitY listing)](https://www.meity.gov.in/documents/act-and-policies/digital-personal-data-protection-rules-2025-gDOxUjMtQWa)
