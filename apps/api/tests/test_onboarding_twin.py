"""Onboarding → Twin: state persistence, explicit heuristics, evidence, isolation."""

EMAIL = "twin@example.com"
PASSWORD = "twin-twin-2026"

PAYLOAD = {
    "education": {
        "university": "IIT Delhi",
        "degree": "B.Tech",
        "department": "Computer Science",
        "year": 2,
        "semester": 4,
        "subjects": ["DSA", "Linear Algebra"],
    },
    "skills": [
        {"name": "Python", "confidence": 72},
        {"name": "Mathematics", "confidence": 54},
        {"name": "Machine Learning", "confidence": 31},
    ],
    "goal": {
        "target_role": "AI Engineer",
        "domain": "ML",
        "outcome": "Internship",
        "timeline_months": 10,
    },
    "current_state": {
        "interests": ["ML", "Backend"],
        "experience_text": "Course project API.",
        "projects": ["Campus API"],
    },
    "availability": {
        "weekday_hours": 2,
        "weekend_hours": 4,
        "preferred_windows": ["evening"],
    },
    "preferences": {
        "learning_formats": ["video", "practice"],
        "study_style": "Practice-first",
    },
}


def auth_header(client):
    res = client.post(
        "/api/v1/auth/register",
        json={"email": EMAIL, "password": PASSWORD, "name": "Twin"},
    )
    assert res.status_code == 201
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_onboarding_status_gate(client):
    headers = auth_header(client)
    assert client.get("/api/v1/onboarding/status", headers=headers).json() == {
        "completed": False,
        "profile_completeness": 0.0,
    }
    assert client.get("/api/v1/twin", headers=headers).status_code == 404


def test_onboarding_rejects_invalid_payload(client):
    headers = auth_header(client)
    bad = dict(PAYLOAD, skills=[])
    res = client.post("/api/v1/onboarding/complete", json=bad, headers=headers)
    assert res.status_code == 422
    bad_hours = dict(
        PAYLOAD,
        availability={"weekday_hours": 99, "weekend_hours": 0, "preferred_windows": []},
    )
    assert (
        client.post(
            "/api/v1/onboarding/complete", json=bad_hours, headers=headers
        ).status_code
        == 422
    )


def test_complete_creates_explainable_twin(client):
    headers = auth_header(client)
    res = client.post("/api/v1/onboarding/complete", json=PAYLOAD, headers=headers)
    assert res.status_code == 201, res.text
    assert res.json()["twin_stage"] == "seeded"

    status = client.get("/api/v1/onboarding/status", headers=headers).json()
    assert status["completed"] is True

    twin = client.get("/api/v1/twin", headers=headers).json()
    assert twin["twin"]["builder"] == "heuristic-v1"
    assert twin["twin"]["weekly_capacity_hours"] == 18.0  # 5*2 + 2*4
    assert twin["twin"]["stage_explanation"]
    assert twin["twin"]["capacity_explanation"]
    assert (
        "rough initial estimate" in twin["twin"]["pace"]["explanation"]
    )  # honesty about BASE_EFFORT_HOURS

    bands = {s["name"]: s["band"] for s in twin["skills"]}
    assert bands == {
        "Python": "strong",
        "Mathematics": "developing",
        "Machine Learning": "emerging",
    }
    for skill in twin["skills"]:
        assert skill["evidence_confidence"] == "medium"
        assert len(skill["evidence"]) >= 1
    weakest = twin["twin"]["development_areas"][0]
    assert weakest["skill"] == "Machine Learning"
    assert weakest["reason"]

    assert twin["goal"]["target_role"] == "AI Engineer"
    assert twin["education"]["university"] == "IIT Delhi"
    assert twin["profile"]["weekday_hours"] == 2
    assert twin["profile_completeness"] > 0


def test_recompletion_appends_snapshot_history(client):
    headers = auth_header(client)
    assert (
        client.post(
            "/api/v1/onboarding/complete", json=PAYLOAD, headers=headers
        ).status_code
        == 201
    )
    first = client.get("/api/v1/twin/snapshots", headers=headers).json()
    assert len(first) == 1
    assert (
        client.post(
            "/api/v1/onboarding/complete", json=PAYLOAD, headers=headers
        ).status_code
        == 201
    )
    second = client.get("/api/v1/twin/snapshots", headers=headers).json()
    assert len(second) == 2
    assert all(s["reason"] == "onboarding_completed" for s in second)


def test_users_cannot_read_each_others_twin(client):
    headers = auth_header(client)
    client.post("/api/v1/onboarding/complete", json=PAYLOAD, headers=headers)
    other = client.post(
        "/api/v1/auth/register",
        json={"email": "other@example.com", "password": PASSWORD, "name": "Other"},
    ).json()
    other_headers = {"Authorization": f"Bearer {other['access_token']}"}
    assert client.get("/api/v1/twin", headers=other_headers).status_code == 404
    assert client.get("/api/v1/twin/snapshots", headers=other_headers).json() == []


def test_profile_read_and_patch(client):
    headers = auth_header(client)
    assert client.get("/api/v1/profile", headers=headers).status_code == 404
    client.post("/api/v1/onboarding/complete", json=PAYLOAD, headers=headers)
    profile = client.get("/api/v1/profile", headers=headers).json()
    assert profile["education"]["department"] == "Computer Science"
    patched = client.patch(
        "/api/v1/profile", json={"weekday_hours": 3}, headers=headers
    ).json()
    assert patched["weekday_hours"] == 3
    bad = client.patch("/api/v1/profile", json={"weekday_hours": -1}, headers=headers)
    assert bad.status_code == 422
