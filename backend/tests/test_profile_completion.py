import pytest
from app.models import PatientProfile
from sqlalchemy import select

from test_phase1 import ORIGIN, register


def complete_profile():
    return {
        "full_name": "Synthetic Patient",
        "blood_group": "Unknown",
        "known_allergies": "Not sure",
        "emergency_contacts": [
            {"full_name": "Synthetic Contact", "phone_number": "+91 90000 00001"}
        ],
    }


@pytest.mark.parametrize(
    "changes",
    [
        {"blood_group": None},
        {"blood_group": ""},
        {"known_allergies": None},
        {"known_allergies": "   "},
        {"known_allergies": "Not recorded"},
        {"emergency_contacts": []},
        {"emergency_contacts": [{"full_name": " ", "phone_number": "+91 90000 00001"}]},
        {"emergency_contacts": [{"full_name": "Synthetic Contact", "phone_number": "       "}]},
    ],
)
def test_profile_requires_first_setup_answers(client, changes):
    assert register(client, "profile-required@example.com", "Synthetic Patient").status_code == 201
    response = client.put("/api/profile", headers=ORIGIN, json={**complete_profile(), **changes})
    assert response.status_code == 422
    assert client.get("/api/profile").json()["known_allergies"] is None


@pytest.mark.parametrize("allergies", ["No known allergies", "Not sure", "Pollen (reported)"])
def test_profile_preserves_explicit_answers(client, allergies):
    assert register(client, "profile-answers@example.com", "Synthetic Patient").status_code == 201
    response = client.put(
        "/api/profile", headers=ORIGIN, json={**complete_profile(), "known_allergies": allergies}
    )
    assert response.status_code == 200, response.text
    saved = client.get("/api/profile").json()
    assert saved["blood_group"] == "Unknown"
    assert saved["known_allergies"] == allergies
    assert len(saved["emergency_contacts"]) == 1
    assert saved["current_medications"] is None


def test_legacy_blank_profile_remains_readable_and_can_be_completed(client):
    assert register(client, "profile-legacy@example.com", "Synthetic Patient").status_code == 201
    with client.app.state.test_sessions() as db:
        profile = db.scalar(select(PatientProfile))
        profile.blood_group = ""
        profile.known_allergies = "   "
        db.commit()

    legacy = client.get("/api/profile")
    assert legacy.status_code == 200
    assert legacy.json()["blood_group"] is None
    assert not legacy.json()["known_allergies"].strip()
    assert legacy.json()["emergency_contacts"] == []

    saved = client.put("/api/profile", headers=ORIGIN, json=complete_profile())
    assert saved.status_code == 200, saved.text
    assert saved.json()["known_allergies"] == "Not sure"


def test_dependent_creation_requires_and_saves_profile_answers(client):
    assert register(client, "profile-dependent@example.com", "Synthetic Patient").status_code == 201
    dependent = {
        **complete_profile(),
        "full_name": "Synthetic Dependent",
        "relationship_label": "Child",
        "authority_confirmed": True,
    }
    incomplete = client.post(
        "/api/profiles",
        headers=ORIGIN,
        json={**dependent, "emergency_contacts": []},
    )
    assert incomplete.status_code == 422
    created = client.post("/api/profiles", headers=ORIGIN, json=dependent)
    assert created.status_code == 201, created.text
    response = client.get("/api/profile", headers={"X-Patient-Profile": created.json()["id"]})
    assert response.status_code == 200, response.text
    assert response.json()["blood_group"] == "Unknown"
    assert response.json()["known_allergies"] == "Not sure"
    assert response.json()["emergency_contacts"][0]["full_name"] == "Synthetic Contact"
