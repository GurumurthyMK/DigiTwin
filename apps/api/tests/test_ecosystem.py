"""Opportunity ecosystem: matching, saved flow, notifications, tutors, classes."""

from datetime import UTC, datetime, timedelta

from digitwin.domains.opportunities import matching

EMAIL = "eco@example.com"
PASSWORD = "eco-eco-2026"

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
        {"name": "Python", "confidence": 72},
        {"name": "Machine Learning", "confidence": 31},
        {"name": "SQL", "confidence": 63},
    ],
    "goal": {
        "target_role": "AI Engineer",
        "domain": "ML",
        "outcome": "Internship",
        "timeline_months": 10,
    },
    "current_state": {"interests": ["Machine Learning", "Open Source"], "projects": []},
    "availability": {
        "weekday_hours": 2,
        "weekend_hours": 4,
        "preferred_windows": ["evening"],
    },
    "preferences": {"learning_formats": ["video"]},
}


def auth_header(client, email=EMAIL):
    res = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": PASSWORD, "name": "Eco"},
    )
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def setup(client, headers):
    assert (
        client.post(
            "/api/v1/onboarding/complete", json=PAYLOAD, headers=headers
        ).status_code
        == 201
    )


def test_matching_math_is_explainable():
    student = matching.StudentProfile(
        skills=(
            matching.StudentSkill("Python", 72),
            matching.StudentSkill("Machine Learning", 31),
        ),
        target_role="AI Engineer",
        interests=("Open Source",),
    )
    opp = matching.OpportunityInput(
        id=1,
        type="internship",
        required_skills=(
            matching.RequiredSkill("Python", weight=3, minimum=60),
            matching.RequiredSkill("Machine Learning", weight=3, minimum=40),
            matching.RequiredSkill("Docker", weight=1, minimum=30),
        ),
        nice_skills=("Open Source",),
    )
    result = matching.match(opp, student)
    # (3 matched of 7 weight) = 43 + 5 role + 1 interest = 49.
    assert result.relevance == 49
    assert result.eligible is True
    assert any("Python at 72%" in b for b in result.because)
    assert any("Docker" in g and "not on record" in g for g in result.gaps)
    assert any(
        "Machine Learning at 31%" in g and "9 pts short" in g for g in result.gaps
    )
    # Scores never claim perfection.
    perfect = matching.match(
        matching.OpportunityInput(id=2, type="event", required_skills=()),
        matching.StudentProfile(skills=(matching.StudentSkill("X", 100),)),
    )
    assert perfect.relevance <= 99


def test_matching_gates_eligibility():
    student = matching.StudentProfile(skills=(), year=1)
    expired = matching.match(
        matching.OpportunityInput(id=1, type="job", deadline_passed=True), student
    )
    assert expired.eligible is False
    assert "deadline" in (expired.ineligible_reason or "").lower()
    gated = matching.match(
        matching.OpportunityInput(id=2, type="internship", min_year=3), student
    )
    assert gated.eligible is False
    assert "year" in (gated.ineligible_reason or "").lower()


def test_discover_ranks_and_explains(client):
    headers = auth_header(client)
    setup(client, headers)
    items = client.get("/api/v1/opportunities", headers=headers).json()
    assert len(items) >= 9  # expired excluded by default
    assert all(not i["expired"] for i in items)
    top = items[0]
    assert top["relevance"] >= items[-1]["relevance"]
    assert top["because"]
    northwind = next(i for i in items if i["organization"] == "Northwind Labs")
    # Python + SQL matched, ML short, Docker missing: (3+2)/9 → 56 + 5 role + 1 interest = 62.
    assert northwind["relevance"] == 62
    assert any("Docker" in g for g in northwind["gaps"])
    low = next(i for i in items if i["organization"] == "Tailspin Traders")
    assert low["relevance"] < northwind["relevance"]
    # Expired entries are hidden unless asked for, then marked.
    with_expired = client.get(
        "/api/v1/opportunities", params={"include_expired": True}, headers=headers
    ).json()
    closed = next(i for i in with_expired if i["organization"] == "Adventure Works")
    assert closed["expired"] is True
    assert closed["eligible"] is False
    # Type filter + search.
    events = client.get(
        "/api/v1/opportunities", params={"type": "event"}, headers=headers
    ).json()
    assert events and all(i["type"] == "event" for i in events)
    assert (
        client.get(
            "/api/v1/opportunities", params={"type": "nope"}, headers=headers
        ).status_code
        == 422
    )
    searched = client.get(
        "/api/v1/opportunities", params={"q": "kaggle"}, headers=headers
    ).json()
    assert len(searched) == 1


def test_saved_flow_with_status(client):
    headers = auth_header(client)
    setup(client, headers)
    items = client.get("/api/v1/opportunities", headers=headers).json()
    target = items[0]["id"]
    assert (
        client.post(f"/api/v1/opportunities/{target}/save", headers=headers).status_code
        == 204
    )
    # Idempotent re-save.
    assert (
        client.post(f"/api/v1/opportunities/{target}/save", headers=headers).status_code
        == 204
    )
    saved = client.get("/api/v1/opportunities/saved", headers=headers).json()
    assert [s["id"] for s in saved] == [target]
    assert (
        client.patch(
            f"/api/v1/opportunities/{target}/save",
            json={"status": "applied"},
            headers=headers,
        ).status_code
        == 204
    )
    assert (
        client.get("/api/v1/opportunities/saved", headers=headers).json()[0][
            "saved_status"
        ]
        == "applied"
    )
    assert (
        client.get(f"/api/v1/opportunities/{target}", headers=headers).json()["saved"]
        is True
    )
    assert (
        client.delete(
            f"/api/v1/opportunities/{target}/save", headers=headers
        ).status_code
        == 204
    )
    assert client.get("/api/v1/opportunities/saved", headers=headers).json() == []
    assert (
        client.delete(
            f"/api/v1/opportunities/{target}/save", headers=headers
        ).status_code
        == 404
    )
    assert (
        client.post("/api/v1/opportunities/999999/save", headers=headers).status_code
        == 404
    )


def test_opportunities_are_user_scoped(client):
    headers = auth_header(client)
    setup(client, headers)
    items = client.get("/api/v1/opportunities", headers=headers).json()
    other = auth_header(client, email="other-eco@example.com")
    res = client.post(f"/api/v1/opportunities/{items[0]['id']}/save", headers=other)
    assert res.status_code == 204
    assert client.get("/api/v1/opportunities/saved", headers=headers).json() == []


def test_notifications_digest_and_read_flow(client):
    headers = auth_header(client)
    setup(client, headers)
    items = client.get("/api/v1/opportunities", headers=headers).json()
    soon = next(i for i in items if i["organization"] == "Hackerspace Collective")
    client.post(f"/api/v1/opportunities/{soon['id']}/save", headers=headers)
    first = client.post("/api/v1/notifications/digest", headers=headers).json()
    assert any(n["kind"] == "deadline" and soon["title"] in n["title"] for n in first)
    # Digest is idempotent — second run creates nothing new.
    assert client.post("/api/v1/notifications/digest", headers=headers).json() == []
    count = client.get("/api/v1/notifications/unread-count", headers=headers).json()
    assert count["unread"] == len(first)
    all_notes = client.get("/api/v1/notifications", headers=headers).json()
    assert len(all_notes) == len(first)
    nid = all_notes[0]["id"]
    assert (
        client.patch(f"/api/v1/notifications/{nid}/read", headers=headers).status_code
        == 204
    )
    assert (
        client.get("/api/v1/notifications/unread-count", headers=headers).json()[
            "unread"
        ]
        == len(first) - 1
    )
    unread_only = client.get(
        "/api/v1/notifications", params={"unread_only": True}, headers=headers
    ).json()
    assert all(n["read_at"] is None for n in unread_only)
    assert (
        client.post("/api/v1/notifications/read-all", headers=headers).status_code
        == 204
    )
    assert (
        client.get("/api/v1/notifications/unread-count", headers=headers).json()[
            "unread"
        ]
        == 0
    )
    # Cross-user isolation on read.
    other = auth_header(client, email="notif-other@example.com")
    assert (
        client.patch(f"/api/v1/notifications/{nid}/read", headers=other).status_code
        == 404
    )


def test_roadmap_events_notify(client):
    headers = auth_header(client)
    setup(client, headers)
    client.post("/api/v1/roadmaps/generate", headers=headers)
    notes = client.get("/api/v1/notifications", headers=headers).json()
    assert any(n["kind"] == "roadmap" and "ready" in n["title"] for n in notes)


def test_tutor_discovery_and_request_flow(client):
    headers = auth_header(client)
    setup(client, headers)
    tutors = client.get("/api/v1/tutors", headers=headers).json()
    assert len(tutors) == 3  # unavailable tutor hidden by default
    assert tutors[0]["rating"] >= tutors[1]["rating"]
    ml = client.get(
        "/api/v1/tutors", params={"subject": "Machine Learning"}, headers=headers
    ).json()
    assert [t["name"] for t in ml] == ["Priya Nair"]
    assert ml[0]["match_note"] and "machine learning" in ml[0]["match_note"].lower()
    detail = client.get(f"/api/v1/tutors/{ml[0]['id']}", headers=headers).json()
    assert detail["bio"]
    future = (datetime.now(UTC) + timedelta(days=3)).isoformat()
    booked = client.post(
        f"/api/v1/tutors/{ml[0]['id']}/request",
        json={
            "subject": "Machine Learning",
            "scheduled_at": future,
            "duration_minutes": 60,
        },
        headers=headers,
    )
    assert booked.status_code == 201, booked.text
    assert booked.json()["status"] == "requested"
    mine = client.get("/api/v1/tutors/sessions/mine", headers=headers).json()
    assert len(mine) == 1 and mine[0]["tutor_name"] == "Priya Nair"
    assert (
        client.delete(
            f"/api/v1/tutors/sessions/{mine[0]['id']}", headers=headers
        ).status_code
        == 204
    )
    assert (
        client.get("/api/v1/tutors/sessions/mine", headers=headers).json()[0]["status"]
        == "cancelled"
    )
    # Wrong subject rejected.
    wrong = client.post(
        f"/api/v1/tutors/{ml[0]['id']}/request",
        json={"subject": "Basket Weaving", "scheduled_at": future},
        headers=headers,
    )
    assert wrong.status_code == 409


def test_unavailable_tutor_rejected(client):
    headers = auth_header(client)
    setup(client, headers)
    tutors = client.get(
        "/api/v1/tutors", params={"available_only": False}, headers=headers
    ).json()
    away = next(t for t in tutors if t["status"] == "unavailable")
    future = (datetime.now(UTC) + timedelta(days=3)).isoformat()
    res = client.post(
        f"/api/v1/tutors/{away['id']}/request",
        json={"subject": away["subjects"][0], "scheduled_at": future},
        headers=headers,
    )
    assert res.status_code == 409
    assert "not taking sessions" in res.json()["detail"]


def test_class_enrollment_capacity_and_cancelled(client):
    headers = auth_header(client)
    setup(client, headers)
    classes = client.get("/api/v1/classes", headers=headers).json()
    assert len(classes) == 2  # cancelled hidden by default
    assert all(c["spots_left"] >= 0 for c in classes)
    small = next(c for c in classes if c["capacity"] == 2)
    first = client.post(f"/api/v1/classes/{small['id']}/enroll", headers=headers)
    assert first.status_code == 201
    assert first.json()["status"] == "enrolled"
    # Duplicate enrollment rejected.
    assert (
        client.post(
            f"/api/v1/classes/{small['id']}/enroll", headers=headers
        ).status_code
        == 409
    )
    mine = client.get("/api/v1/classes/mine", headers=headers).json()
    assert [m["class_id"] for m in mine] == [small["id"]]
    detail = client.get(f"/api/v1/classes/{small['id']}", headers=headers).json()
    assert detail["enrollment_status"] == "enrolled"
    assert (
        client.delete(
            f"/api/v1/classes/{small['id']}/enroll", headers=headers
        ).status_code
        == 204
    )
    assert client.get("/api/v1/classes/mine", headers=headers).json() == []
    # Cancelled class blocks enrollment but stays visible on request.
    closed = client.get(
        "/api/v1/classes", params={"include_closed": True}, headers=headers
    ).json()
    cancelled = next(c for c in closed if c["status"] == "cancelled")
    assert (
        client.post(
            f"/api/v1/classes/{cancelled['id']}/enroll", headers=headers
        ).status_code
        == 409
    )
