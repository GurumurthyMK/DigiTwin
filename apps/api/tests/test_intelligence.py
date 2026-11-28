"""Product intelligence completion: milestones, resources, AI, twin loop."""

EMAIL = "intel@example.com"
PASSWORD = "intel-intel-2026"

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
        json={"email": email, "password": PASSWORD, "name": "Intel"},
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
    return res.json()


def test_goal_milestones_mirror_roadmap(client):
    headers = auth_header(client)
    setup(client, headers)
    milestones = client.get("/api/v1/goals/current/milestones", headers=headers).json()
    roadmap = client.get("/api/v1/roadmaps/current", headers=headers).json()
    assert len(milestones) == len(roadmap["phases"])
    assert [m["title"] for m in milestones] == [p["title"] for p in roadmap["phases"]]
    assert all(m["status"] in ("locked", "active", "pending") for m in milestones)
    # Unstarted work is honest: available, not misleadingly "locked".
    assert roadmap["phases"][0]["status"] == "pending"
    # Progress flows through: finish a phase-1 task, milestone 1 moves.
    task_id = roadmap["phases"][0]["milestones"][0]["tasks"][0]["id"]
    client.patch(
        f"/api/v1/roadmaps/tasks/{task_id}", json={"status": "done"}, headers=headers
    )
    milestones = client.get("/api/v1/goals/current/milestones", headers=headers).json()
    assert milestones[0]["progress"] > 0
    assert (
        client.get(
            "/api/v1/goals/current/milestones",
            headers=auth_header(client, email="bare@example.com"),
        ).status_code
        == 404
    )


def test_milestone_rationale_and_change_notes(client):
    headers = auth_header(client)
    roadmap = setup(client, headers)
    assert roadmap["change_note"] and "AI Engineer" in roadmap["change_note"]
    for phase in roadmap["phases"]:
        for milestone in phase["milestones"]:
            assert milestone["rationale"], (
                f"milestone {milestone['id']} has no rationale"
            )
    history = client.get("/api/v1/roadmaps", headers=headers).json()
    assert history[0]["change_note"] == roadmap["change_note"]


def test_learning_resources_seeded_and_served(client):
    headers = auth_header(client)
    setup(client, headers)
    python = client.get(
        "/api/v1/learning/resources", params={"skill": "Python"}, headers=headers
    ).json()
    assert len(python) >= 2
    assert all("python" in {s.lower() for s in r["skills"]} for r in python)
    assert all(r["url"] and r["source"] == "curated" for r in python)
    limited = client.get(
        "/api/v1/learning/resources", params={"skill": "Python"}, headers=headers
    ).json()
    assert limited == python  # deterministic order
    plan = client.post("/api/v1/study/plans/generate", json={}, headers=headers).json()
    first = next(s for d in plan["days"] for s in d["sessions"])
    detail = client.get(f"/api/v1/study/sessions/{first['id']}", headers=headers).json()
    assert isinstance(detail["resources"], list) and len(detail["resources"]) > 0


def test_conversation_lifecycle_with_grounded_actions(client):
    headers = auth_header(client)
    setup(client, headers)
    convo = client.post(
        "/api/v1/ai/conversations", json={"context": "home"}, headers=headers
    ).json()
    assert convo["id"]
    answer = client.post(
        f"/api/v1/ai/conversations/{convo['id']}/messages",
        json={"action": "explain_progress"},
        headers=headers,
    ).json()
    assert "Roadmap at" in answer["title"]
    full = client.get(f"/api/v1/ai/conversations/{convo['id']}", headers=headers).json()
    assert len(full["messages"]) == 2
    assert full["messages"][0]["role"] == "user"
    assert full["messages"][1]["action"] == "explain_progress"
    unknown = client.post(
        f"/api/v1/ai/conversations/{convo['id']}/messages",
        json={"action": "teleport"},
        headers=headers,
    ).json()
    assert "open chat" in unknown["title"]
    listing = client.get("/api/v1/ai/conversations", headers=headers).json()
    assert [c["id"] for c in listing] == [convo["id"]]
    other = auth_header(client, email="snoop@example.com")
    assert (
        client.get(f"/api/v1/ai/conversations/{convo['id']}", headers=other).status_code
        == 404
    )
    assert (
        client.delete(
            f"/api/v1/ai/conversations/{convo['id']}", headers=headers
        ).status_code
        == 204
    )
    assert (
        client.get(
            f"/api/v1/ai/conversations/{convo['id']}", headers=headers
        ).status_code
        == 404
    )


def test_contextual_actions_answer_from_state(client):
    headers = auth_header(client)
    roadmap = setup(client, headers)
    convo = client.post(
        "/api/v1/ai/conversations", json={"context": "roadmap"}, headers=headers
    ).json()
    cid = convo["id"]

    def ask(action, **params):
        return client.post(
            f"/api/v1/ai/conversations/{cid}/messages",
            json={"action": action, **params},
            headers=headers,
        ).json()

    assert "Python" in ask("why_skill", skill_name="Python")["body"]
    assert (
        "No 'Klingon' on your record" in ask("why_skill", skill_name="Klingon")["title"]
    )
    milestone_id = roadmap["phases"][0]["milestones"][0]["tasks"][0]["id"]
    tasks = client.get("/api/v1/roadmaps/current", headers=headers).json()
    from_ms = tasks["phases"][0]["milestones"][0]["id"]
    why = ask("why_milestone", milestone_id=from_ms)
    assert "here" in why["title"]
    assert "Milestone not found" in ask("why_milestone", milestone_id=999999)["title"]
    assert milestone_id  # task id resolves in its own action below
    task_why = client.post(
        f"/api/v1/ai/conversations/{cid}/messages",
        json={"action": "explain_task", "task_id": milestone_id},
        headers=headers,
    ).json()
    assert task_why["title"]
    opps = client.get("/api/v1/opportunities", headers=headers).json()
    fit = ask("opportunity_fit", opportunity_id=opps[0]["id"])
    assert "%" in fit["title"] or "fit" in fit["title"].lower()
    assert "not found" in ask("opportunity_fit", opportunity_id=999999)["title"].lower()
    client.post("/api/v1/study/plans/generate", json={}, headers=headers)
    assert "Nothing missed" in ask("catch_up")["title"]


def test_insights_generate_and_dismiss(client):
    headers = auth_header(client)
    setup(client, headers)
    insights = client.get("/api/v1/ai/insights", headers=headers).json()
    assert any(i["kind"] == "pace" for i in insights)
    first = insights[0]
    assert (
        client.post(
            f"/api/v1/ai/insights/{first['id']}/dismiss", headers=headers
        ).status_code
        == 204
    )
    remaining = client.get("/api/v1/ai/insights", headers=headers).json()
    assert all(i["id"] != first["id"] for i in remaining)
    # Regeneration does not duplicate the same pace insight.
    client.post("/api/v1/roadmaps/generate", headers=headers)
    again = client.get("/api/v1/ai/insights", headers=headers).json()
    pace = [i for i in again if i["kind"] == "pace"]
    assert len(pace) == 1
    other = auth_header(client, email="insight-snoop@example.com")
    assert (
        client.post(
            f"/api/v1/ai/insights/{pace[0]['id']}/dismiss", headers=other
        ).status_code
        == 404
    )


def test_twin_loop_missed_selfassess_and_stage(client):
    headers = auth_header(client)
    setup(client, headers)
    from datetime import date, timedelta

    last_week = (date.today() - timedelta(days=7)).isoformat()
    old = client.post(
        "/api/v1/study/plans/generate", json={"week_start": last_week}, headers=headers
    ).json()
    assert any(len(d["sessions"]) > 0 for d in old["days"])
    fresh = client.post("/api/v1/study/plans/generate", json={}, headers=headers).json()
    assert fresh["total_minutes"] >= 0
    signals = client.get("/api/v1/twin/signals", headers=headers).json()
    assert any(s["kind"] == "study_missed" for s in signals)

    skills = client.get("/api/v1/skills", headers=headers).json()
    target = next(s for s in skills if s["name"] == "Python")
    patched = client.patch(
        f"/api/v1/skills/{target['id']}", json={"confidence": 80}, headers=headers
    ).json()
    assert patched["confidence"] == 80
    signals = client.get("/api/v1/twin/signals", headers=headers).json()
    assert any(s["kind"] == "self_assessment_update" for s in signals)
    other = auth_header(client, email="skill-snoop@example.com")
    assert (
        client.patch(
            f"/api/v1/skills/{target['id']}", json={"confidence": 10}, headers=other
        ).status_code
        == 404
    )

    # Five completions advance seeded → developing with a trailed signal.
    done = 0
    for day in fresh["days"]:
        for s in day["sessions"]:
            if done >= 5:
                break
            res = client.post(
                f"/api/v1/study/sessions/{s['id']}/complete", json={}, headers=headers
            )
            if res.status_code == 200:
                done += 1
        if done >= 5:
            break
    assert done == 5
    twin = client.get("/api/v1/twin", headers=headers).json()
    assert twin["twin"]["stage"] == "developing"
    signals = client.get("/api/v1/twin/signals", headers=headers).json()
    assert any(s["kind"] == "twin_stage" for s in signals)


def test_today_plan_endpoint(client):
    headers = auth_header(client)
    assert client.get("/api/v1/study/today", headers=headers).status_code == 404
    setup(client, headers)
    today = client.get("/api/v1/study/today", headers=headers).json()
    from datetime import date

    assert today["date"] == date.today().isoformat()
    assert isinstance(today["sessions"], list)
    assert today["remaining_minutes"] >= 0
    assert today["explanation"]
