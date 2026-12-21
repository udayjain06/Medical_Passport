# Medical Passport user guide

Medical Passport keeps a patient-reported profile and source-linked medical records. Use fictional data when exploring the development version. The app does not provide medical advice or clinical verification.

## Start with a profile

Open **Profile** and record the details you know. Start with blood group, known allergies, and an emergency contact when available. You can add up to five contacts. A blank allergy or medication field means the information has not been recorded.

## Add and review a document

Open **Documents**, choose a category and an optional document date, then select a PDF, JPG, or PNG. Open the document to preview or download it. You can edit its category and date from the details sheet.

Choose **Run OCR and extraction** to see suggested facts. Compare each suggestion with the source, edit its text if needed, and accept or reject it. **Save draft** preserves your work for later. Review every pending item before adding accepted medical facts to the timeline.

## Review the timeline

Open **Timeline** to filter by date, category, source, or review status. Source links return to the corresponding document. Entries added manually are patient-entered. Use the uncertainty and conflict fields when records are unclear or disagree.

## Emergency card and exports

Open **Emergency** to choose the details for an emergency card. Review the selected fields before creating or printing a card. The printed card directs the reader to scan it for the selected details.

In **Data & privacy**, the JSON export covers owned profiles. The FHIR export covers the active profile and supported confirmed timeline entries. It is an R4-aligned export and does not establish ABDM conformance.

## Explore Demo

Choose **Explore Demo** from the landing page for a fictional, browser-only walkthrough. Changes on the demo page disappear on reload. No account is required.
