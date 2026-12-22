from fastapi.testclient import TestClient

from test_phase1 import ORIGIN, register


def test_timeline_sorts_undated_last_and_searches_literal_text(client: TestClient):
    assert register(client, "sort@example.com").status_code == 201
    for title, event_date in (
        ("Undated", None),
        ("First 10%", "2025-01-01"),
        ("Later", "2026-01-01"),
    ):
        response = client.post(
            "/api/timeline",
            headers=ORIGIN,
            json={"title": title, "category": "Medical observation", "event_date": event_date},
        )
        assert response.status_code == 201
    for sort, expected in (
        ("oldest", ["First 10%", "Later", "Undated"]),
        ("newest", ["Later", "First 10%", "Undated"]),
    ):
        events = client.get("/api/timeline", params={"sort": sort}).json()
        assert [event["title"] for event in events] == expected
        assert all(event["can_edit"] for event in events)
    matches = client.get("/api/timeline", params={"search": "10%"}).json()
    assert [event["title"] for event in matches] == ["First 10%"]


def test_manual_entries_do_not_claim_confirmation(client: TestClient):
    assert register(client, "review-status@example.com").status_code == 201
    payload = {"title": "Sample", "category": "Diagnosis", "verification_status": "confirmed"}
    assert client.post("/api/timeline", headers=ORIGIN, json=payload).status_code == 422
    created = client.post(
        "/api/timeline", headers=ORIGIN, json={**payload, "verification_status": "patient_entered"}
    )
    assert created.status_code == 201
    assert (
        client.put(
            f"/api/timeline/{created.json()['id']}", headers=ORIGIN, json=payload
        ).status_code
        == 422
    )
