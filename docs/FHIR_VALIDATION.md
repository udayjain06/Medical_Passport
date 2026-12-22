# FHIR R4 schema check

The optional test checks a synthetic export against the [HL7 FHIR R4 JSON schema](https://hl7.org/fhir/R4/downloads.html). HL7 publishes the schema in `fhir.schema.json.zip` on that page.

Extract the archive outside the repository. From `backend/`, set the path to the extracted `fhir.schema.json` and run the test with development dependencies installed.

```powershell
$env:FHIR_R4_SCHEMA = 'C:\path\to\fhir.schema.json'
python -m pytest -q tests/test_fhir_r4_schema.py
```

Without `FHIR_R4_SCHEMA`, the test is skipped. Schema validation checks the JSON structure for the synthetic bundle. It does not establish clinical validity or conformance to an ABDM implementation guide.
