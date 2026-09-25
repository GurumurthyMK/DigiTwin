"""Critical user journeys end-to-end plus authorization/validation gaps."""

from datetime import UTC, datetime, timedelta

EMAIL = "journey@example.com"
PASSWORD = "journey-2026"

PAYLOAD = {
    "education": {
        "university": "IIT Delhi",
        "degree": "B.Tech",
        "department": "Computer Science",
        "year": 2,
        "semester": 4,
        "subjects": ["DSA"],
    },
    "skills": [
        {"name": "Python", "confidence": 60},
        {"name": "SQL", "confidence": 40},
    ],
    "goal": {
        "target_role": "Backend Engineer",
        "domain": "APIs",
        "outcome": "Internship",
        "timeline_months": 6,
    },
    "current_state": {"interests": ["Backend"], "projects": []},
    "availability": {
        "weekday_hours": 2,
        "weekend_hours": 3,
        "preferred_windows": ["evening"],
    },
    "preferences": {"learning_formats": ["practice"]},
}


def register(client, email=EMAIL):
    res = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": PASSWORD, "name": "Journey"},
    )
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_full_student_journey(client):
    """Register → twin → roadmap → plan → evidence → opportunities → human help."""
    headers = register(client)
    assert (
        client.get("/api/v1/onboarding/status", headers=headers).json()["completed"]
        is False
    )

    assert (
        client.post(
            "/api/v1/onboarding/complete", json=PAYLOAD, headers=headers
        ).status_code
        == 201
    )
    twin = client.get("/api/v1/twin", headers=headers).json()
    assert twin["twin"]["stage"] == "seeded"

    roadmap = client.post("/api/v1/roadmaps/generate", headers=headers).json()
    assert len(roadmap["phases"]) == 3  # backend template

    plan = client.post("/api/v1/study/plans/generate", json={}, headers=headers).json()
    assert plan["total_minutes"] > 0
    first = next(s for d in plan["days"] for s in d["sessions"])
    before = next(s for s in twin["skills"] if s["name"] == first["skill_name"])[
        "confidence"
    ]
    assert (
        client.post(
            f"/api/v1/study/sessions/{first['id']}/complete", json={}, headers=headers
        ).status_code
        == 200
    )
    after_twin = client.get("/api/v1/twin", headers=headers).json()
    after = next(s for s in after_twin["skills"] if s["name"] == first["skill_name"])[
        "confidence"
    ]
    assert after >= before
    assert (
        client.get("/api/v1/roadmaps/current", headers=headers).json()["progress"] > 0
    )

    opps = client.get("/api/v1/opportunities", headers=headers).json()
    assert opps
    assert (
        client.post(
            f"/api/v1/opportunities/{opps[0]['id']}/save", headers=headers
        ).status_code
        == 204
    )

    digest = client.post("/api/v1/notifications/digest", headers=headers).json()
    assert isinstance(digest, list)
    assert client.get("/api/v1/notifications/unread-count", headers=headers).json()[
        "unread"
    ] >= len(digest)

    tutors = client.get("/api/v1/tutors", headers=headers).json()
    assert tutors
    future = (datetime.now(UTC) + timedelta(days=3)).isoformat()
    booked = client.post(
        f"/api/v1/tutors/{tutors[0]['id']}/request",
        json={"subject": tutors[0]["subjects"][0], "scheduled_at": future},
        headers=headers,
    )
    assert booked.status_code == 201, booked.text

    classes = client.get("/api/v1/classes", headers=headers).json()
    assert classes
    enrolled = client.post(
        f"/api/v1/classes/{classes[0]['id']}/enroll", headers=headers
    )
    assert enrolled.status_code == 201
    assert enrolled.json()["status"] in ("enrolled", "waitlisted")


def test_tutor_session_cancel_is_owner_scoped(client):
    owner = register(client, "owner@example.com")
    other = register(client, "intruder@example.com")
    tutor = client.get("/api/v1/tutors", headers=owner).json()[0]
    future = (datetime.now(UTC) + timedelta(days=3)).isoformat()
    booked = client.post(
        f"/api/v1/tutors/{tutor['id']}/request",
        json={"subject": tutor["subjects"][0], "scheduled_at": future},
        headers=owner,
    ).json()
    assert (
        client.delete(
            f"/api/v1/tutors/sessions/{booked['id']}", headers=other
        ).status_code
        == 404
    )
    assert (
        client.delete(
            f"/api/v1/tutors/sessions/{booked['id']}", headers=owner
        ).status_code
        == 204
    )


def test_class_leave_is_owner_scoped(client):
    owner = register(client, "leaver@example.com")
    other = register(client, "stranger@example.com")
    klass = client.get("/api/v1/classes", headers=owner).json()[0]
    assert (
        client.post(f"/api/v1/classes/{klass['id']}/enroll", headers=owner).status_code
        == 201
    )
    # Stranger has nothing to leave.
    assert (
        client.delete(
            f"/api/v1/classes/{klass['id']}/enroll", headers=other
        ).status_code
        == 404
    )
    assert (
        client.delete(
            f"/api/v1/classes/{klass['id']}/enroll", headers=owner
        ).status_code
        == 204
    )


def test_onboarding_rejects_out_of_range_values(client):
    headers = register(client, "ranges@example.com")

    def complete_with(**overrides):
        payload = {**PAYLOAD, **overrides}
        return client.post("/api/v1/onboarding/complete", json=payload, headers=headers)

    bad_year = dict(PAYLOAD["education"], year=99)
    assert complete_with(education=bad_year).status_code == 422
    bad_skill = [{"name": "Python", "confidence": 101}]
    assert complete_with(skills=bad_skill).status_code == 422
    bad_timeline = dict(PAYLOAD["goal"], timeline_months=0)
    assert complete_with(goal=bad_timeline).status_code == 422
    bad_hours = dict(PAYLOAD["availability"], weekday_hours=-1)
    assert complete_with(availability=bad_hours).status_code == 422
    # Nothing persisted from the rejected attempts.
    assert client.get("/api/v1/twin", headers=headers).status_code == 404


def test_study_guards_invalid_transitions(client):
    headers = register(client, "guards@example.com")
    assert (
        client.post(
            "/api/v1/onboarding/complete", json=PAYLOAD, headers=headers
        ).status_code
        == 201
    )
    client.post("/api/v1/roadmaps/generate", headers=headers)
    plan = client.post("/api/v1/study/plans/generate", json={}, headers=headers).json()
    first = next(s for d in plan["days"] for s in d["sessions"])
    past = {"to_date": "2020-01-01"}
    assert (
        client.post(
            f"/api/v1/study/sessions/{first['id']}/reschedule",
            json=past,
            headers=headers,
        ).status_code
        == 409
    )
    assert (
        client.post(
            "/api/v1/study/assist", json={"action": "teleport"}, headers=headers
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/v1/study/assist", json={"action": "explain_task"}, headers=headers
        ).status_code
        == 422
    )
