"""AI provider contract, delivery resilience, and resource ingestion."""

import httpx

from digitwin.domains.ai.provider import (
    DisabledProvider,
    LLMRequest,
    MalformedOutput,
    OpenAICompatibleProvider,
    ProviderUnavailable,
    draft_text,
    get_provider,
)


def ok_transport(payload: dict, status: int = 200) -> httpx.MockTransport:
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path.endswith("/chat/completions")
        return httpx.Response(status, json=payload)

    return httpx.MockTransport(handler)


def provider_with(transport: httpx.MockTransport) -> OpenAICompatibleProvider:
    return OpenAICompatibleProvider(
        base_url="https://llm.example.test",
        api_key="key",
        model="test-model",
        timeout_s=5,
        client=httpx.Client(transport=transport),
    )


def test_disabled_provider_always_unavailable():
    try:
        DisabledProvider().complete(LLMRequest(system="s", user="u"))
    except ProviderUnavailable:
        pass
    else:
        raise AssertionError("disabled provider must raise")
    assert get_provider().name == "disabled"
    assert draft_text("s", "facts") is None


def test_valid_structured_output_accepted():
    provider = provider_with(
        ok_transport(
            {"choices": [{"message": {"content": '{"text": "  Steady pace wins.  "}'}}]}
        )
    )
    res = provider.complete(LLMRequest(system="s", user="u", max_chars=50))
    assert res.text == "Steady pace wins."
    assert res.model == "test-model"
    assert res.latency_ms >= 0


def test_malformed_outputs_rejected():
    for payload in [
        {"choices": [{"message": {"content": "not json"}}]},
        {"choices": [{"message": {"content": '{"nope": 1}'}}]},
        {"choices": [{"message": {"content": '{"text": ""}'}}]},
        {"choices": [{"message": {"content": '{"text": "' + "x" * 1000 + '"}'}}]},
        {"nope": True},
    ]:
        try:
            provider_with(ok_transport(payload)).complete(
                LLMRequest(system="s", user="u", max_chars=50)
            )
        except MalformedOutput:
            continue
        raise AssertionError(f"should reject {payload}")


def test_http_error_and_unreachable_are_unavailable():
    provider = provider_with(ok_transport({}, status=500))
    try:
        provider.complete(LLMRequest(system="s", user="u"))
    except ProviderUnavailable as e:
        assert "HTTP 500" in str(e)
    else:
        raise AssertionError("should raise on HTTP 500")

    def boom(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("nope")

    down = OpenAICompatibleProvider(
        base_url="https://down.example.test",
        api_key="",
        model="m",
        client=httpx.Client(transport=httpx.MockTransport(boom)),
    )
    try:
        down.complete(LLMRequest(system="s", user="u"))
    except ProviderUnavailable as e:
        assert "unreachable" in str(e)
    else:
        raise AssertionError("should raise when unreachable")


def test_unconfigured_provider_refuses():
    provider = OpenAICompatibleProvider(base_url="", api_key="", model="")
    try:
        provider.complete(LLMRequest(system="s", user="u"))
    except ProviderUnavailable:
        pass
    else:
        raise AssertionError("unconfigured provider must refuse")


def _auth(client, email="prov@example.com"):
    res = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": "prov-prov-2026", "name": "Prov"},
    )
    assert res.status_code == 201
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_timeout_is_unavailable_not_malformed():
    def slow(request: httpx.Request) -> httpx.Response:
        raise httpx.ReadTimeout("too slow")

    provider = OpenAICompatibleProvider(
        base_url="https://slow.example.test",
        api_key="key",
        model="m",
        timeout_s=1,
        client=httpx.Client(transport=httpx.MockTransport(slow)),
    )
    try:
        provider.complete(LLMRequest(system="s", user="u"))
    except ProviderUnavailable as e:
        assert "timed out" in str(e)
    except MalformedOutput:
        raise AssertionError("timeout must not look like malformed output")
    else:
        raise AssertionError("timeout must surface as unavailable")


def test_assist_survives_provider_failure_with_honest_answer(client, monkeypatch):
    """A configured-but-broken provider never breaks assist: the
    deterministic grounded answer is returned, unpolished."""
    import digitwin.domains.ai.provider as provider_module

    class Broken:
        name = "broken"

        def complete(self, request):
            raise ProviderUnavailable("rate limit exceeded")

    # post_message imports draft_text from the provider module, which calls
    # get_provider() — patching it here covers the whole polish path.
    monkeypatch.setattr(provider_module, "get_provider", lambda: Broken())

    headers = _auth(client, email="fallback@example.com")
    convo = client.post(
        "/api/v1/ai/conversations", json={"context": "home"}, headers=headers
    )
    assert convo.status_code == 201, convo.text
    cid = convo.json()["id"]
    answer = client.post(
        f"/api/v1/ai/conversations/{cid}/messages",
        json={"action": "focus_now"},
        headers=headers,
    )
    assert answer.status_code == 200, answer.text
    assert answer.json()["title"]  # deterministic, grounded, no invented polish

    # Conversation isolation holds on write, not just read.
    other = _auth(client, email="snoop-prov@example.com")
    assert (
        client.post(
            f"/api/v1/ai/conversations/{cid}/messages",
            json={"action": "focus_now"},
            headers=other,
        ).status_code
        == 404
    )


def test_dispatch_survives_channel_failure(client):
    from digitwin.domains.notifications import service as notif_service

    headers = _auth(client)

    class Exploding:
        name = "exploding"

        def deliver(self, notification):
            raise RuntimeError("boom")

    real_channels = notif_service.channels
    notif_service.channels = lambda: [notif_service.InAppChannel(), Exploding()]  # type: ignore[assignment]
    try:
        created = client.post("/api/v1/notifications/digest", headers=headers)
        assert created.status_code == 200
        notes = client.get("/api/v1/notifications", headers=headers).json()
        assert isinstance(notes, list)
    finally:
        notif_service.channels = real_channels


def test_resource_ingestion_validates_and_dedupes():
    from sqlalchemy import create_engine, select
    from sqlalchemy.orm import sessionmaker
    from sqlalchemy.pool import StaticPool

    from digitwin.db.base import Base
    from digitwin.domains.learning.resources import LearningResource
    from digitwin.domains.learning.service import (
        CuratedProvider,
        ResourceImport,
        import_resources,
    )

    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(bind=engine)
    session_factory = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    db = session_factory()

    first = import_resources(db, CuratedProvider())
    assert first["provider"] == "curated"
    assert first["added"] > 0
    assert first["errors"] == []
    again = import_resources(db, CuratedProvider())
    assert again["added"] == 0
    assert again["updated"] > 0

    class Dirty:
        name = "dirty"

        def fetch(self):
            return [
                {
                    "title": "Good Guide",
                    "kind": "reading",
                    "source": "test",
                    "url": "https://example.com/good",
                    "minutes": 20,
                    "skills": ["Python"],
                    "difficulty": "beginner",
                },
                {
                    "title": "",
                    "kind": "nope",
                    "source": "",
                    "minutes": 9999,
                    "skills": [],
                },
            ]

    dirty = import_resources(db, Dirty())
    assert dirty["added"] == 1
    assert len(dirty["errors"]) == 1
    assert (
        db.scalar(
            select(LearningResource).where(LearningResource.title == "Good Guide")
        )
        is not None
    )

    import pytest
    from pydantic import ValidationError

    with pytest.raises(ValidationError):
        ResourceImport.model_validate(
            {"title": "", "kind": "nope", "source": "", "minutes": 0, "skills": []}
        )
