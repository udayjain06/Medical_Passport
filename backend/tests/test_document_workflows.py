from dataclasses import replace

import pytest
from app.demo_fixtures import DEMO_DOCUMENTS, fixture_bytes
from app.extraction import extract_pages
from app.structured_extraction import extract_structured, names_match
from fastapi.testclient import TestClient

from test_phase1 import ORIGIN, register


@pytest.mark.parametrize("fixture", DEMO_DOCUMENTS, ids=lambda item: item.filename)
def test_native_pdf_text_extracts_synthetic_facts(fixture):
    candidates = extract_structured(extract_pages(fixture_bytes(fixture), "pdf"))
    fields = {item["field"]: item["value"] for item in candidates}
    assert fields["patient_name"] == "Aarav Mehta"
    assert fields["document_date"] == fixture.document_date.isoformat()
    if "Dr. Nisha Rao" in fixture.lines:
        assert fields["doctor_name"] == "Dr. Nisha Rao"
        assert fields["hospital_name"] == "Sample Community Clinic - DEMO FACILITY"
    if fixture.filename == "demo-consultation-summary.pdf":
        assert fields["follow_up_date"] == "2026-03-12"
    if fixture.filename == "demo-cbc-report.pdf":
        labs = [item["value"] for item in candidates if item["field"] == "lab_test"]
        assert "WBC: 6.2 10^9/L" in labs
        assert "Platelets: 250 10^9/L" in labs


def test_sparse_pdf_falls_back_to_ocr(monkeypatch):
    import app.extraction as extraction

    monkeypatch.setattr(
        extraction, "_ocr_lines", lambda image: [{"text": "Sample", "confidence": 0.9}]
    )
    empty = replace(DEMO_DOCUMENTS[0], lines=())
    assert extract_pages(fixture_bytes(empty), "pdf") == [
        {"page": 1, "lines": [{"text": "Sample", "confidence": 0.9}]}
    ]


@pytest.mark.parametrize(
    ("document_name", "profile_name", "expected"),
    [
        ("Rahul Verma", "Rahul Sharma", False),
        ("Aarav Patel", "Meera Patel", False),
        ("Dr. Aarav Mehta", "Aarav Mehta", True),
        ("Aarav K Mehta", "Aarav Mehta", True),
        ("Aarav K Mehta", "Aarav R Mehta", False),
        ("Aarav R Mehta", "Aarav K Mehta", False),
        ("Aarav Kiran Mehta", "Aarav K. Mehta", True),
        ("Aarav K R Mehta", "Aarav K S Mehta", False),
        ("अजय शर्मा", "अजय वर्मा", False),
        ("", "Aarav Mehta", False),
    ],
)
def test_name_comparison(document_name, profile_name, expected):
    assert names_match(document_name, profile_name) is expected


def test_review_draft_persists_and_pending_items_must_be_reviewed(client: TestClient):
    assert register(client, "draft@example.com", "Aarav Mehta").status_code == 201
    uploaded = client.post(
        "/api/documents",
        headers=ORIGIN,
        files={"file": ("cbc.pdf", fixture_bytes(DEMO_DOCUMENTS[0]), "application/pdf")},
        data={"category": "Blood Report", "document_date": "2026-01-15"},
    )
    assert uploaded.status_code == 201
    doc = uploaded.json()
    assert doc["document_date"] == "2026-01-15"
    base = f"/api/documents/{doc['id']}"
    processed = client.post(f"{base}/process", headers=ORIGIN)
    assert processed.status_code == 200, processed.text
    candidates = processed.json()["candidates"]
    candidates[0]["value"] = "Aarav Mehta (reviewed)"
    candidates[0]["review_status"] = "accepted"
    saved = client.put(f"{base}/extraction", headers=ORIGIN, json={"candidates": candidates})
    assert saved.status_code == 200, saved.text
    assert (
        client.get(f"{base}/extraction").json()["candidates"][0]["value"] == candidates[0]["value"]
    )
    assert client.post(f"{base}/extraction/confirm", headers=ORIGIN).status_code == 409
    rejected = client.post(f"{base}/extraction/reject", headers=ORIGIN)
    assert rejected.status_code == 200
    assert all(c["review_status"] == "rejected" for c in rejected.json()["candidates"])


def test_different_middle_initial_is_flagged_for_review(client: TestClient):
    assert register(client, "middle-initial@example.com", "Aarav R Mehta").status_code == 201
    upload = client.post(
        "/api/documents",
        headers=ORIGIN,
        files={"file": ("synthetic.pdf", fixture_bytes(DEMO_DOCUMENTS[0]), "application/pdf")},
    )
    assert upload.status_code == 201, upload.text
    base = f"/api/documents/{upload.json()['id']}"
    processed = client.post(f"{base}/process", headers=ORIGIN)
    assert processed.status_code == 200, processed.text
    candidates = processed.json()["candidates"]
    name = next(item for item in candidates if item["field"] == "patient_name")
    name["value"] = "Aarav K Mehta"
    saved = client.put(f"{base}/extraction", headers=ORIGIN, json={"candidates": candidates})
    assert saved.status_code == 200, saved.text
    assert any("does not match" in warning for warning in saved.json()["warnings"])
