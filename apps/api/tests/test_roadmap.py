"""Roadmap engine: generation, persistence, validation, progress, adaptation."""

from digitwin.domains.roadmap.proposal import (
    MilestoneProposal,
    PhaseProposal,
    RoadmapProposal,
    TaskProposal,
)
from digitwin.domains.roadmap.validate import validate_proposal

EMAIL = "road@example.com"
PASSWORD = "road-road-2026"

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
        {"name": "Machine Learning", "confidence": 31},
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
        json={"email": email, "password": PASSWORD, "name": "Road"},
    )
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def complete(client, headers):
    res = client.post("/api/v1/onboarding/complete", json=PAYLOAD, headers=headers)
    assert res.status_code == 201, res.text


def test_generate_requires_completed_onboarding(client):
    headers = auth_header(client)
    res = client.post("/api/v1/roadmaps/generate", headers=headers)
    assert res.status_code == 404
    assert "onboarding" in res.json()["detail"].lower()


def test_current_empty_before_generation(client):
    headers = auth_header(client)
    complete(client, headers)
    assert client.get("/api/v1/roadmaps/current", headers=headers).status_code == 404


def test_generate_persists_personalized_roadmap(client):
    headers = auth_header(client)
    complete(client, headers)
    res = client.post("/api/v1/roadmaps/generate", headers=headers)
    assert res.status_code == 201, res.text
    body = res.json()
    assert body["generator"] == "template-v1"
    assert body["version"] == 1
    assert body["is_current"] is True
    assert len(body["phases"]) == 4
    assert body["progress"] == 0
    assert body["total_minutes"] > 0
    # Personalization: Mathematics gap (60 - 25) surfaces in rationale.
    rationales = " ".join(p["rationale"] or "" for p in body["phases"])
    assert "Mathematics" in rationales
    # Dependencies resolve to real ids in document order.
    seen: set[int] = set()
    for phase in body["phases"]:
        for milestone in phase["milestones"]:
            for task in milestone["tasks"]:
                for dep in task["depends_on"]:
                    assert dep in seen, f"task {task['id']} has unresolved dep {dep}"
                seen.add(task["id"])
    # Required levels stamped back onto skills with gaps.
    skills = client.get("/api/v1/skills", headers=headers).json()
    by_name = {s["name"]: s for s in skills}
    assert by_name["Python"]["required_level"] == 70
    assert by_name["Python"]["gap"] == -2
    assert by_name["Mathematics"]["gap"] == 35
    # Generation freezes a twin snapshot.
    snapshots = client.get("/api/v1/twin/snapshots", headers=headers).json()
    assert snapshots[0]["reason"] == "roadmap_generated"


def test_regenerate_versions_and_supersedes(client):
    headers = auth_header(client)
    complete(client, headers)
    first = client.post("/api/v1/roadmaps/generate", headers=headers).json()
    second = client.post("/api/v1/roadmaps/generate", headers=headers).json()
    assert second["version"] == first["version"] + 1
    assert second["is_current"] is True
    history = client.get("/api/v1/roadmaps", headers=headers).json()
    assert len(history) == 2
    assert sum(1 for r in history if r["is_current"]) == 1


def test_task_updates_recalculate_progress(client):
    headers = auth_header(client)
    complete(client, headers)
    roadmap = client.post("/api/v1/roadmaps/generate", headers=headers).json()
    first_task = roadmap["phases"][0]["milestones"][0]["tasks"][0]
    assert first_task["status"] == "pending"
    updated = client.patch(
        f"/api/v1/roadmaps/tasks/{first_task['id']}",
        json={"status": "done"},
        headers=headers,
    ).json()
    expected = round(
        first_task["estimated_minutes"] / roadmap["total_minutes"] * 100, 1
    )
    assert updated["progress"] == expected
    assert updated["phases"][0]["status"] == "active"
    bad_status = client.patch(
        f"/api/v1/roadmaps/tasks/{first_task['id']}",
        json={"status": "flying"},
        headers=headers,
    )
    assert bad_status.status_code == 422
    missing = client.patch(
        "/api/v1/roadmaps/tasks/999999", json={"status": "done"}, headers=headers
    )
    assert missing.status_code == 404


def test_tasks_are_user_isolated(client):
    headers = auth_header(client)
    complete(client, headers)
    roadmap = client.post("/api/v1/roadmaps/generate", headers=headers).json()
    task_id = roadmap["phases"][0]["milestones"][0]["tasks"][0]["id"]
    other = auth_header(client, email="other@example.com")
    res = client.patch(
        f"/api/v1/roadmaps/tasks/{task_id}", json={"status": "done"}, headers=other
    )
    assert res.status_code == 404


def test_adaptation_recommends_and_applies_reinforcement(client):
    headers = auth_header(client)
    complete(client, headers)
    client.post("/api/v1/roadmaps/generate", headers=headers)
    recs = client.get("/api/v1/roadmaps/current/adaptations", headers=headers).json()
    # Machine Learning (31% vs 65% target) is a prerequisite gap for phase 2+;
    # Mathematics is already the focus of phase 1, so it needs no reinforcement.
    reinforce = [r for r in recs if r["type"] == "reinforcement"]
    assert reinforce, f"expected reinforcement recs, got {recs}"
    assert "Machine Learning" in reinforce[0]["reason"]
    applied = client.post(
        "/api/v1/roadmaps/current/adaptations/apply",
        json={"recommendation_ids": [reinforce[0]["id"], "review:skipped"]},
        headers=headers,
    )
    assert applied.status_code == 200, applied.text
    body = applied.json()
    titles = [m["title"] for p in body["phases"] for m in p["milestones"]]
    assert any("Machine Learning reinforcement" in t for t in titles)
    snapshots = client.get("/api/v1/twin/snapshots", headers=headers).json()
    assert snapshots[0]["reason"] == "roadmap_adapted"


def test_generic_fallback_for_unknown_role(client):
    headers = auth_header(client, email="founder@example.com")
    payload = dict(PAYLOAD)
    payload["goal"] = dict(PAYLOAD["goal"], target_role="Startup Founder")
    assert (
        client.post(
            "/api/v1/onboarding/complete", json=payload, headers=headers
        ).status_code
        == 201
    )
    body = client.post("/api/v1/roadmaps/generate", headers=headers).json()
    assert len(body["phases"]) == 3
    assert "Startup Founder" in body["title"]


def test_validation_rejects_bad_proposals():
    def task(key, deps=()):
        return TaskProposal(
            key=key, title=f"Task {key}", estimated_minutes=30, depends_on=list(deps)
        )

    good = RoadmapProposal(
        title="Good",
        phases=[
            PhaseProposal(
                title="P1",
                milestones=[
                    MilestoneProposal(title="M1", tasks=[task("a"), task("b", ["a"])]),
                ],
            )
        ],
    )
    assert validate_proposal(good) == []

    dup = RoadmapProposal(
        title="Dup",
        phases=[
            PhaseProposal(
                title="P1",
                milestones=[
                    MilestoneProposal(title="M1", tasks=[task("a"), task("a")])
                ],
            )
        ],
    )
    assert any("duplicate" in e for e in validate_proposal(dup))

    unknown = RoadmapProposal(
        title="Unknown",
        phases=[
            PhaseProposal(
                title="P1",
                milestones=[
                    MilestoneProposal(title="M1", tasks=[task("a", ["ghost"])])
                ],
            )
        ],
    )
    assert any("unknown dependency" in e for e in validate_proposal(unknown))

    forward = RoadmapProposal(
        title="Forward",
        phases=[
            PhaseProposal(
                title="P1",
                milestones=[
                    MilestoneProposal(title="M1", tasks=[task("a", ["b"]), task("b")])
                ],
            )
        ],
    )
    assert any("earlier" in e for e in validate_proposal(forward))

    huge = RoadmapProposal(
        title="Huge",
        phases=[
            PhaseProposal(
                title="P1",
                milestones=[
                    MilestoneProposal(
                        title="M1",
                        tasks=[TaskProposal(key="x", title="X", estimated_minutes=600)],
                    )
                ],
            )
        ],
    )
    # 600min is within per-task bounds but the phase ceiling trips on scale:
    assert validate_proposal(huge) == []
    over = RoadmapProposal(
        title="Over",
        phases=[
            PhaseProposal(
                title=f"P{i}",
                milestones=[
                    MilestoneProposal(
                        title="M",
                        tasks=[
                            TaskProposal(
                                key=f"k{i}-{j}", title="T", estimated_minutes=600
                            )
                            for j in range(20)
                        ],
                    )
                ],
            )
            for i in range(8)
        ],
    )
    assert any("ceiling" in e for e in validate_proposal(over))


def test_roadmap_read_is_query_bounded():
    """The roadmap tree must load eagerly: get_current stays flat
    regardless of phase/milestone/task counts (was 1+P+M+T queries)."""
    from sqlalchemy import create_engine, event
    from sqlalchemy.orm import sessionmaker
    from sqlalchemy.pool import StaticPool

    from digitwin.db.base import Base
    from digitwin.domains.identity.schemas import RegisterRequest
    from digitwin.domains.identity.service import register
    from digitwin.domains.onboarding import service as onboarding_service
    from digitwin.domains.onboarding.schemas import OnboardingPayload
    from digitwin.domains.roadmap import service as roadmap_service

    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(bind=engine)
    session_factory = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    db = session_factory()
    user = register(
        db,
        RegisterRequest(
            email="perf@example.com", password="perf-perf-2026", name="Perf"
        ),
    ).user
    onboarding_service.complete(
        db,
        user.id,
        OnboardingPayload(
            education={
                "university": "U",
                "degree": "B",
                "department": "C",
                "year": 1,
                "semester": 1,
                "subjects": [],
            },
            skills=[{"name": "Python", "confidence": 10}],
            goal={"target_role": "AI Engineer", "timeline_months": 10},
            current_state={},
            availability={"weekday_hours": 2, "weekend_hours": 2},
            preferences={},
        ),
    )
    roadmap_service.generate(db, user.id)
    db.expire_all()

    count = 0

    @event.listens_for(engine, "before_cursor_execute")
    def _count(*args):
        nonlocal count
        count += 1

    detail = roadmap_service.get_current(db, user.id)
    assert detail.total_minutes > 0
    assert count <= 5, f"roadmap read took {count} queries"
