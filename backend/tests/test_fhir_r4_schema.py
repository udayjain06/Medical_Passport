"""Optional validation against the official HL7 R4 JSON schema."""

import json
import os
from datetime import date
from pathlib import Path
from uuid import uuid4

import pytest
from app.models import PatientProfile, TimelineEvent
from app.routers.export import build_bundle


@pytest.mark.skipif(not os.getenv("FHIR_R4_SCHEMA"), reason="Set FHIR_R4_SCHEMA to the HL7 schema")
def test_synthetic_bundle_matches_hl7_r4_schema():
    from jsonschema import Draft6Validator, FormatChecker

    schema = json.loads(Path(os.environ["FHIR_R4_SCHEMA"]).read_text(encoding="utf-8-sig"))
    profile = PatientProfile(
        id=uuid4(), full_name="Synthetic Patient", date_of_birth=date(2001, 1, 1)
    )
    events = [
        TimelineEvent(
            id=uuid4(),
            profile_id=profile.id,
            title=category,
            category=category,
            event_date=date(2026, 1, 15),
            summary="Synthetic example",
            provenance="patient_confirmed",
            verification_status="confirmed",
        )
        for category in ("Allergy", "Diagnosis", "Prescription", "Lab test", "Surgery")
    ]
    validator = Draft6Validator(
        {"$ref": "#/definitions/Bundle", "definitions": schema["definitions"]},
        format_checker=FormatChecker(),
    )
    validator.validate(build_bundle(profile, events))
