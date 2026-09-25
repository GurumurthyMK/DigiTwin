"""Model provider abstraction: vendor-neutral, validated, honest fallback.

Domain logic never imports an SDK. A provider turns a constrained
prompt plus an expected shape into parsed data — or raises, in which
case callers fall back to deterministic text. Structured outputs are
validated here (JSON shape, field types, length caps) before anything
touches application state.

Supported:
- ``disabled`` (default): every call raises ProviderUnavailable.
- ``openai_compatible``: any OpenAI-style ``/chat/completions`` endpoint
  (OpenAI, Azure OpenAI, local Ollama/vLLM, proxies) with JSON mode.
"""

import json
import logging
import time
from dataclasses import dataclass, field
from typing import Protocol

import httpx

logger = logging.getLogger("digitwin")


class ProviderUnavailable(Exception):
    pass


class MalformedOutput(Exception):
    pass


@dataclass(frozen=True)
class LLMRequest:
    system: str
    user: str
    max_chars: int = 400
    timeout_s: int = 20


@dataclass
class LLMResponse:
    text: str
    model: str
    latency_ms: float
    usage: dict = field(default_factory=dict)


class LLMProvider(Protocol):
    name: str

    def complete(self, request: LLMRequest) -> LLMResponse: ...


class DisabledProvider:
    name = "disabled"

    def complete(self, request: LLMRequest) -> LLMResponse:
        raise ProviderUnavailable("AI provider is disabled (AI_PROVIDER=disabled)")


class OpenAICompatibleProvider:
    """Any OpenAI-style chat completions endpoint with JSON mode."""

    def __init__(
        self,
        base_url: str,
        api_key: str,
        model: str,
        timeout_s: int = 20,
        client: httpx.Client | None = None,
    ) -> None:
        self.name = "openai_compatible"
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key
        self.model = model
        self.timeout_s = timeout_s
        self._client = client

    def complete(self, request: LLMRequest) -> LLMResponse:
        if not self.base_url or not self.model:
            raise ProviderUnavailable("openai_compatible provider is not configured")
        headers = {"Content-Type": "application/json"}
        if self.api_key:
            headers["Authorization"] = f"Bearer {self.api_key}"
        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": request.system},
                {"role": "user", "content": request.user},
            ],
            "response_format": {"type": "json_object"},
            "max_tokens": 300,
        }
        start = time.perf_counter()
        try:
            if self._client is not None:
                res = self._client.post(
                    f"{self.base_url}/chat/completions",
                    json=payload,
                    headers=headers,
                    timeout=self.timeout_s,
                )
            else:
                with httpx.Client(timeout=self.timeout_s) as client:
                    res = client.post(
                        f"{self.base_url}/chat/completions",
                        json=payload,
                        headers=headers,
                    )
        except httpx.TimeoutException as e:
            raise ProviderUnavailable(
                f"provider timed out after {self.timeout_s}s"
            ) from e
        except httpx.HTTPError as e:
            raise ProviderUnavailable(
                f"provider unreachable: {type(e).__name__}"
            ) from e
        latency_ms = (time.perf_counter() - start) * 1000
        if res.status_code >= 400:
            raise ProviderUnavailable(f"provider returned HTTP {res.status_code}")
        try:
            body = res.json()
            content = body["choices"][0]["message"]["content"]
            parsed = json.loads(content) if isinstance(content, str) else content
        except (ValueError, KeyError, IndexError, TypeError) as e:
            raise MalformedOutput(f"provider response was not usable JSON: {e}") from e
        if not isinstance(parsed, dict) or not isinstance(parsed.get("text"), str):
            raise MalformedOutput("provider JSON lacks a string 'text' field")
        text = parsed["text"].strip()
        if not text or len(text) > request.max_chars * 2:
            raise MalformedOutput("provider text empty or over length cap")
        usage = body.get("usage", {}) if isinstance(body, dict) else {}
        return LLMResponse(
            text=text[: request.max_chars],
            model=self.model,
            latency_ms=round(latency_ms, 1),
            usage=usage if isinstance(usage, dict) else {},
        )


def get_provider() -> LLMProvider:
    """Resolve the configured provider. Never raises for misconfiguration —
    returns DisabledProvider so callers uniformly fall back."""
    from digitwin.core.config import settings

    if settings.ai_provider == "openai_compatible":
        return OpenAICompatibleProvider(
            base_url=settings.ai_base_url,
            api_key=settings.ai_api_key,
            model=settings.ai_model,
            timeout_s=settings.ai_timeout_s,
        )
    return DisabledProvider()


def draft_text(system: str, facts: str, max_chars: int = 400) -> str | None:
    """Ask the provider to phrase facts; return None on ANY failure.

    Callers always hold deterministic text first and use the draft only
    as a narrative variant. Nothing returned here is ever trusted blindly.
    """
    provider = get_provider()
    try:
        response = provider.complete(
            LLMRequest(system=system, user=facts, max_chars=max_chars)
        )
    except (ProviderUnavailable, MalformedOutput) as e:
        logger.info("ai draft skipped", extra={"reason": str(e)[:120]})
        return None
    logger.info(
        "ai draft used",
        extra={"provider": provider.name, "latency_ms": response.latency_ms},
    )
    return response.text
