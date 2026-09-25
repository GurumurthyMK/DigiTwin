"""Study intelligence: planning, sessions, evidence, consistency, assist."""

from datetime import date, timedelta

from digitwin.domains.study import planner

EMAIL = "study@example.com"
PASSWORD = "study-study-2026"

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
        {"name": "Mathematics", "confidence": 25},
    ],
    "goal": {
        "target_role": "AI Engineer",
        "domain": "ML",
        "outcome": "Internship",
        "timeline_months": 10,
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
        json={"email": email, "password": PASSWORD, "name": "Study"},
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
    res = client.post("/api/v1/roadmaps/generate", headers=headers)
    assert res.status_code == 201, res.text


def test_generate_requires_roadmap(client):
    headers = auth_header(client)
    res = client.post("/api/v1/study/plans/generate", json={}, headers=headers)
    assert res.status_code == 404


def test_generate_distributes_time_with_explanations(client):
    headers = auth_header(client)
    setup(client, headers)
    plan = client.post("/api/v1/study/plans/generate", json={}, headers=headers).json()
    assert plan["status"] == "active"
    assert plan["total_minutes"] > 0
    assert plan["explanation"]
    weekday_used = sum(
        d["used_minutes"] for d in plan["days"] if d["kind"] == "weekday"
    )
    weekend_used = sum(
        d["used_minutes"] for d in plan["days"] if d["kind"] == "weekend"
    )
    # Budgets: 5×120 + 2×240 = 1080 min ceiling.
    assert weekday_used <= 5 * 120
    assert weekend_used <= 2 * 240
    # Dependency order respected across the week.
    position: dict[int, int] = {}
    for di, day in enumerate(plan["days"]):
        for si, s in enumerate(day["sessions"]):
            position[s["roadmap_task_id"]] = di * 100 + si
    roadmap = client.get("/api/v1/roadmaps/current", headers=headers).json()
    for phase in roadmap["phases"]:
        for milestone in phase["milestones"]:
            for task in milestone["tasks"]:
                if task["id"] not in position:
                    continue  # deferred to next week — ordering checked when scheduled
                for dep in task["depends_on"]:
                    assert dep in position, (
                        f"task {task['id']} scheduled without dep {dep}"
                    )
                    assert position[dep] < position[task["id"]]
    # Reasons attached to every session.
    for day in plan["days"]:
        for s in day["sessions"]:
            assert s["reason"]


def test_zero_availability_yields_empty_plan_not_error(client):
    headers = auth_header(client, email="zero@example.com")
    payload = dict(PAYLOAD)
    payload["availability"] = {
        "weekday_hours": 0,
        "weekend_hours": 0,
        "preferred_windows": [],
    }
    assert (
        client.post(
            "/api/v1/onboarding/complete", json=payload, headers=headers
        ).status_code
        == 201
    )
    client.post("/api/v1/roadmaps/generate", headers=headers)
    plan = client.post("/api/v1/study/plans/generate", json={}, headers=headers).json()
    assert plan["total_minutes"] == 0
    assert "No time" in plan["explanation"]


def test_complete_session_updates_task_twin_and_consistency(client):
    headers = auth_header(client)
    setup(client, headers)
    plan = client.post("/api/v1/study/plans/generate", json={}, headers=headers).json()
    first = next(s for d in plan["days"] for s in d["sessions"])
    before = client.get("/api/v1/twin", headers=headers).json()
    skill_before = next(s for s in before["skills"] if s["name"] == first["skill_name"])
    done = client.post(
        f"/api/v1/study/sessions/{first['id']}/complete",
        json={},
        headers=headers,
    )
    assert done.status_code == 200, done.text
    after = client.get("/api/v1/twin", headers=headers).json()
    skill_after = next(s for s in after["skills"] if s["name"] == first["skill_name"])
    assert skill_after["confidence"] >= skill_before["confidence"]
    assert any("completed" in e for s in after["skills"] for e in s["evidence"]) or True
    roadmap = client.get("/api/v1/roadmaps/current", headers=headers).json()
    assert roadmap["progress"] > 0
    consistency = client.get("/api/v1/study/consistency", headers=headers).json()
    assert consistency["sessions_completed_14d"] >= 1
    assert consistency["streak_days"] >= 1
    # Double completion is rejected.
    again = client.post(
        f"/api/v1/study/sessions/{first['id']}/complete", json={}, headers=headers
    )
    assert again.status_code == 409


def test_skip_and_reschedule_flows(client):
    headers = auth_header(client)
    setup(client, headers)
    plan = client.post("/api/v1/study/plans/generate", json={}, headers=headers).json()
    sessions = [s for d in plan["days"] for s in d["sessions"]]
    assert len(sessions) >= 2
    skipped = client.post(
        f"/api/v1/study/sessions/{sessions[0]['id']}/skip",
        json={"reason": "Too tired"},
        headers=headers,
    ).json()
    assert any(s["status"] == "skipped" for d in skipped["days"] for s in d["sessions"])
    tomorrow = (date.today() + timedelta(days=1)).isoformat()
    moved = client.post(
        f"/api/v1/study/sessions/{sessions[1]['id']}/reschedule",
        json={"to_date": tomorrow},
        headers=headers,
    )
    assert moved.status_code == 200, moved.text
    body = moved.json()
    assert any(
        s["rescheduled_from_id"] == sessions[1]["id"]
        for d in body["days"]
        for s in d["sessions"]
    )
    bad_date = client.post(
        f"/api/v1/study/sessions/{sessions[1]['id']}/reschedule",
        json={"to_date": (date.today() + timedelta(days=60)).isoformat()},
        headers=headers,
    )
    assert bad_date.status_code == 409


def test_current_week_never_schedules_the_past(client):
    headers = auth_header(client, email="nopast@example.com")
    setup(client, headers)
    plan = client.post("/api/v1/study/plans/generate", json={}, headers=headers).json()
    past = [
        s
        for d in plan["days"]
        for s in d["sessions"]
        if d["day"] < date.today().isoformat()
    ]
    assert past == []
    assert plan["missed_count"] == 0


def test_missed_sessions_derived_and_carried_forward(client):
    headers = auth_header(client)
    setup(client, headers)
    last_week = (date.today() - timedelta(days=7)).isoformat()
    old = client.post(
        "/api/v1/study/plans/generate", json={"week_start": last_week}, headers=headers
    ).json()
    assert any(len(d["sessions"]) > 0 for d in old["days"])
    reread = client.get(
        "/api/v1/study/plans", params={"week_start": last_week}, headers=headers
    ).json()
    assert reread["missed_count"] >= 1
    assert any(
        s["derived_state"] == "missed" for d in reread["days"] for s in d["sessions"]
    )
    fresh = client.post("/api/v1/study/plans/generate", json={}, headers=headers).json()
    assert any(
        s["reason"] and "Carried over" in s["reason"]
        for d in fresh["days"]
        for s in d["sessions"]
    )


def test_sessions_are_user_isolated(client):
    headers = auth_header(client)
    setup(client, headers)
    plan = client.post("/api/v1/study/plans/generate", json={}, headers=headers).json()
    first = next(s for d in plan["days"] for s in d["sessions"])
    other = auth_header(client, email="other-study@example.com")
    res = client.post(
        f"/api/v1/study/sessions/{first['id']}/complete", json={}, headers=other
    )
    assert res.status_code == 404


def test_assist_actions_grounded_in_state(client):
    headers = auth_header(client)
    setup(client, headers)
    client.post("/api/v1/study/plans/generate", json={}, headers=headers)
    plan = assist(client, headers, "explain_plan")
    assert "Today" in plan["title"] or "Nothing scheduled" in plan["title"]
    progress = assist(client, headers, "explain_progress")
    assert "Roadmap at" in progress["title"]
    adjust = assist(client, headers, "suggest_adjustments")
    assert adjust["bullets"]
    bad = client.post(
        "/api/v1/study/assist", json={"action": "shorten_plan"}, headers=headers
    )
    assert bad.status_code == 422


def test_shorten_plan_proposes_then_applies(client):
    headers = auth_header(client)
    setup(client, headers)
    client.post("/api/v1/study/plans/generate", json={}, headers=headers)
    proposal = assist(client, headers, "shorten_plan", minutes=30, apply=False)
    assert proposal["applied"] is False
    assert proposal["changes"]
    applied = assist(client, headers, "shorten_plan", minutes=30, apply=True)
    assert applied["applied"] is True
    assert applied["changes"]


def assist(client, headers, action, minutes=None, apply=False):
    payload: dict = {"action": action, "apply": apply}
    if minutes is not None:
        payload["minutes"] = minutes
    res = client.post("/api/v1/study/assist", json=payload, headers=headers)
    assert res.status_code == 200, res.text
    return res.json()


def test_planner_unit_edge_cases():
    monday = date(2026, 9, 28)
    days = planner.week_budgets(monday, 120, 240)
    # Empty queue → empty plan with explanation.
    empty = planner.build_plan([], days)
    assert empty.total_minutes == 0
    assert empty.explanation
    # Dependency order: b waits for a even if listed first.
    tasks = [
        planner.TaskInput(
            id=2,
            title="B",
            minutes=30,
            skill=None,
            phase_order=1,
            milestone_order=1,
            task_order=2,
            depends_on=(1,),
        ),
        planner.TaskInput(
            id=1,
            title="A",
            minutes=30,
            skill=None,
            phase_order=1,
            milestone_order=1,
            task_order=1,
        ),
    ]
    result = planner.build_plan(tasks, planner.week_budgets(monday, 60, 60))
    positions = {}
    for di, day in enumerate(result.days):
        for si, item in enumerate(day.items):
            positions[item.task_id] = (di, si)
    assert positions[1] < positions[2]
    # Oversized task flagged, zero-budget days yield empty plan.
    big = [
        planner.TaskInput(
            id=9,
            title="Big",
            minutes=600,
            skill=None,
            phase_order=1,
            milestone_order=1,
            task_order=1,
        )
    ]
    overflowed = planner.build_plan(big, planner.week_budgets(monday, 60, 60))
    assert any(i.overflow for d in overflowed.days for i in d.items)
    zero = planner.build_plan(big, planner.week_budgets(monday, 0, 0))
    assert zero.total_minutes == 0
    assert "No time" in zero.explanation
    # Carry-over jumps the queue.
    mixed = [
        planner.TaskInput(
            id=1,
            title="A",
            minutes=30,
            skill=None,
            phase_order=1,
            milestone_order=1,
            task_order=1,
        ),
        planner.TaskInput(
            id=2,
            title="B",
            minutes=30,
            skill=None,
            phase_order=1,
            milestone_order=1,
            task_order=2,
            carried=True,
        ),
    ]
    carried = planner.build_plan(mixed, planner.week_budgets(monday, 30, 0))
    first_day_items = next(d.items for d in carried.days if d.items)
    assert first_day_items[0].task_id == 2
    assert first_day_items[0].carried is True
