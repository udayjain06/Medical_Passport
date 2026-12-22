import pytest
from app.demo_fixtures import DEMO_DOCUMENTS, fixture_bytes
from app.structured_extraction import extract_structured, has_lab_result

from test_phase1 import ORIGIN, register


@pytest.mark.parametrize(
    "line",
    [
        "Test: Complete Blood Count",
        "Investigation: Vitamin D 25 OH",
        "Test: CBC 24",
    ],
)
def test_test_name_without_result_is_not_a_lab_candidate(line):
    candidates = extract_structured([{"page": 1, "lines": [{"text": line, "confidence": 0.9}]}])
    assert all(candidate["field"] != "lab_test" for candidate in candidates)


@pytest.mark.parametrize(
    ("value", "expected"),
    [
        ("Hemoglobin: 12.4 g/dL", True),
        ("HBsAg: Negative", True),
        ("Glucose: < 5.0 mmol/L", True),
        ("Complete Blood Count", False),
        ("Vitamin D 25 OH", False),
        ("CBC:", False),
    ],
)
def test_lab_result_requires_an_explicit_value(value, expected):
    assert has_lab_result(value) is expected


def test_lab_review_requires_a_result_before_confirmation(client):
    assert register(client, "lab-review@example.com", "Synthetic Patient").status_code == 201
    upload = client.post(
        "/api/documents",
        headers=ORIGIN,
        files={"file": ("synthetic.pdf", fixture_bytes(DEMO_DOCUMENTS[0]), "application/pdf")},
    )
    assert upload.status_code == 201, upload.text
    base = f"/api/documents/{upload.json()['id']}"
    processed = client.post(f"{base}/process", headers=ORIGIN)
    assert processed.status_code == 200, processed.text
    candidate = {"field": "lab_test", "value": "Complete Blood Count", "review_status": "accepted"}
    invalid = client.put(f"{base}/extraction", headers=ORIGIN, json={"candidates": [candidate]})
    assert invalid.status_code == 422
    candidate["value"] = "Hemoglobin: 12.4 g/dL"
    valid = client.put(f"{base}/extraction", headers=ORIGIN, json={"candidates": [candidate]})
    assert valid.status_code == 200, valid.text
    confirmed = client.post(f"{base}/extraction/confirm", headers=ORIGIN)
    assert confirmed.status_code == 200, confirmed.text
    assert confirmed.json()["created_events"] == 1
