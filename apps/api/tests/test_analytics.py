"""Phase 6 analytics: overview aggregates, history, timeline, plans, sorting."""

from datetime import date, timedelta

EMAIL = "analytics@example.com"
PASSWORD = "analytics-2026"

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
        "target_role": "AI Engineer",
        "domain": "ML",
        "outcome": "Internship",
        "timeline_months": 6,
    },
    "current_state": {"interests": ["ML"], "projects": []},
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
        json={"email": email, "password": PASSWORD, "name": "Analytics"},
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
    assert client.post("/api/v1/roadmaps/generate", headers=headers).status_code == 201
    assert (
        client.post(
            "/api/v1/study/plans/generate", json={}, headers=headers
        ).status_code
        == 201
    )


def complete_first_session(client, headers):
    plan = client.get("/api/v1/study/plans/current", headers=headers).json()
    first = next(s for d in plan["days"] for s in d["sessions"])
    res = client.post(
        f"/api/v1/study/sessions/{first['id']}/complete", json={}, headers=headers
    )
    assert res.status_code == 200, res.text
    return first


def test_overview_aggregates_owned_history(client):
    headers = auth_header(client)
    setup(client, headers)
    first = complete_first_session(client, headers)
    overview = client.get("/api/v1/analytics/overview", headers=headers).json()
    assert len(overview["study_days"]) == 30
    assert overview["minutes_30d"] == first["minutes_planned"]
    today_str = date.today().isoformat()
    today_entry = next(d for d in overview["study_days"] if d["date"] == today_str)
    assert today_entry["minutes"] == first["minutes_planned"]
    names = {s["name"] for s in overview["skill_series"]}
    assert {"Python", "SQL"} <= names
    python = next(
        s for s in overview["skill_series"] if s["name"] == first["skill_name"]
    )
    assert python["baseline"] == 60
    assert python["current"] == 62
    assert python["delta"] == 2
    assert overview["roadmap"]["progress"] > 0
    assert overview["totals"]["sessions_completed"] == 1
    assert overview["totals"]["skills_tracked"] == 2
    assert overview["totals"]["snapshots"] >= 2
    assert overview["consistency"]["streak_days"] >= 1
    history = overview["progress_history"]
    assert len(history) == 30
    assert history[-1]["minutes"] >= first["minutes_planned"]


def test_activity_feed_filters_and_paginates(client):
    headers = auth_header(client)
    setup(client, headers)
    complete_first_session(client, headers)
    feed = client.get("/api/v1/analytics/activity", headers=headers).json()
    assert feed["total"] >= 2  # plan_generated + session_completed
    assert feed["items"][0]["kind"] == "session_completed"
    only_plans = client.get(
        "/api/v1/analytics/activity", params={"kind": "plan_generated"}, headers=headers
    ).json()
    assert only_plans["total"] >= 1
    assert all(i["kind"] == "plan_generated" for i in only_plans["items"])
    page = client.get(
        "/api/v1/analytics/activity", params={"limit": 1, "offset": 0}, headers=headers
    ).json()
    assert len(page["items"]) == 1
    assert (
        client.get(
            "/api/v1/analytics/activity", params={"kind": "nope"}, headers=headers
        ).status_code
        == 422
    )


def test_twin_signals_and_snapshot_detail(client):
    headers = auth_header(client)
    setup(client, headers)
    complete_first_session(client, headers)
    signals = client.get("/api/v1/twin/signals", headers=headers).json()
    assert len(signals) >= 3  # 2 self-assessments + 1 completion
    assert signals[0]["kind"] == "study_completion"
    snapshots = client.get("/api/v1/twin/snapshots", headers=headers).json()
    detail = client.get(
        f"/api/v1/twin/snapshots/{snapshots[0]['id']}", headers=headers
    ).json()
    assert detail["derived"]["builder"] == "heuristic-v1"
    assert (
        client.get("/api/v1/twin/snapshots/999999", headers=headers).status_code == 404
    )
    other = auth_header(client, email="other-analytics@example.com")
    assert (
        client.get(
            f"/api/v1/twin/snapshots/{snapshots[0]['id']}", headers=other
        ).status_code
        == 404
    )


def test_roadmap_timeline_weeks_match_capacity(client):
    headers = auth_header(client)
    setup(client, headers)
    timeline = client.get("/api/v1/roadmaps/current/timeline", headers=headers).json()
    assert timeline["weekly_capacity_hours"] == 18.0
    assert timeline["capacity_assumed"] is False
    assert timeline["today"] == date.today().isoformat()
    assert len(timeline["phases"]) == 4
    # Sequential, non-overlapping week spans covering every week.
    cursor = timeline["week_start"]
    for phase in timeline["phases"]:
        assert phase["start_week"] == cursor
        assert phase["start_week"] <= phase["end_week"]
        assert phase["weeks"] >= 1
        cursor = (date.fromisoformat(phase["end_week"]) + timedelta(days=7)).isoformat()
    assert timeline["total_weeks"] == sum(p["weeks"] for p in timeline["phases"])
    assert "Projection" in timeline["note"]
    assert (
        client.get(
            "/api/v1/roadmaps/current/timeline",
            headers=auth_header(client, email="bare@example.com"),
        ).status_code
        == 404
    )


def test_study_plans_history(client):
    headers = auth_header(client)
    setup(client, headers)
    history = client.get("/api/v1/study/plans/history", headers=headers).json()
    assert len(history) == 1
    assert history[0]["is_current_week"] is True
    assert history[0]["sessions"] > 0
    last_week = (date.today() - timedelta(days=7)).isoformat()
    client.post(
        "/api/v1/study/plans/generate", json={"week_start": last_week}, headers=headers
    )
    history = client.get("/api/v1/study/plans/history", headers=headers).json()
    assert len(history) == 2
    assert history[0]["week_start"] >= history[1]["week_start"]


def test_opportunity_sort_orders(client):
    headers = auth_header(client)
    setup(client, headers)
    by_deadline = client.get(
        "/api/v1/opportunities", params={"sort": "deadline"}, headers=headers
    ).json()
    dated = [o for o in by_deadline if o["deadline"]]
    assert dated == sorted(dated, key=lambda o: o["deadline"])
    assert (
        client.get(
            "/api/v1/opportunities", params={"sort": "nope"}, headers=headers
        ).status_code
        == 422
    )
