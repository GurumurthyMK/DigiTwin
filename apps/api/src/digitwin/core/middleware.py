"""Cross-cutting HTTP hardening: request IDs, access logs, metrics, rate limits."""

import logging
import time
from collections import defaultdict, deque
from threading import Lock
from uuid import uuid4

from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware

from digitwin.core.config import settings

logger = logging.getLogger("digitwin")


class Metrics:
    """In-memory process counters. Single-instance scope; a real metrics
    backend scrapes /metrics, which exposes these as JSON."""

    def __init__(self) -> None:
        self._lock = Lock()
        self.started_at = time.time()
        self.requests_total = 0
        self.errors_total = 0
        self.latency_ms_total = 0.0
        self.by_route: dict[str, int] = defaultdict(int)

    def record(self, route: str, status: int, latency_ms: float) -> None:
        with self._lock:
            self.requests_total += 1
            self.latency_ms_total += latency_ms
            self.by_route[route] += 1
            if status >= 500:
                self.errors_total += 1

    def snapshot(self) -> dict:
        with self._lock:
            avg = self.latency_ms_total / max(self.requests_total, 1)
            return {
                "uptime_s": round(time.time() - self.started_at, 1),
                "requests_total": self.requests_total,
                "errors_total": self.errors_total,
                "avg_latency_ms": round(avg, 2),
                "by_route": dict(self.by_route),
            }


metrics = Metrics()


class ObservabilityMiddleware(BaseHTTPMiddleware):
    """Request ID propagation + structured JSON access logs + metrics."""

    async def dispatch(self, request: Request, call_next) -> Response:
        request_id = request.headers.get("x-request-id", uuid4().hex[:12])
        start = time.perf_counter()
        try:
            response = await call_next(request)
        except Exception:
            logger.exception(
                "unhandled error",
                extra={"request_id": request_id, "path": request.url.path},
            )
            raise
        latency_ms = (time.perf_counter() - start) * 1000
        response.headers["x-request-id"] = request_id
        # Baseline browser hardening. The API serves JSON only, so a
        # restrictive policy is safe and applies to every response.
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "no-referrer")
        response.headers.setdefault(
            "Permissions-Policy", "camera=(), microphone=(), geolocation=()"
        )
        if settings.env == "production":
            response.headers.setdefault(
                "Strict-Transport-Security",
                "max-age=31536000; includeSubDomains",
            )
        route = (
            request.scope.get("route").path
            if request.scope.get("route")
            else request.url.path
        )
        metrics.record(route, response.status_code, latency_ms)
        logger.info(
            "request",
            extra={
                "request_id": request_id,
                "method": request.method,
                "path": request.url.path,
                "status": response.status_code,
                "latency_ms": round(latency_ms, 1),
            },
        )
        return response


class AuthRateLimitMiddleware(BaseHTTPMiddleware):
    """Sliding-window brute-force guard for auth endpoints.

    In-memory and therefore single-instance scope; distributed
    deployments should terminate rate limiting at the edge (documented
    in the deployment README section). Limits are configurable for tests.
    """

    def __init__(self, app, requests_per_minute: int = 30) -> None:
        super().__init__(app)
        self.requests_per_minute = requests_per_minute
        self._lock = Lock()
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    async def dispatch(self, request: Request, call_next) -> Response:
        if not request.url.path.startswith("/api/v1/auth/"):
            return await call_next(request)
        key = request.client.host if request.client else "unknown"
        now = time.monotonic()
        with self._lock:
            window = self._hits[key]
            while window and now - window[0] > 60:
                window.popleft()
            if len(window) >= self.requests_per_minute:
                logger.warning("rate limited auth request", extra={"ip": key})
                return Response(
                    '{"detail":"Too many attempts — wait a minute and try again."}',
                    status_code=429,
                    media_type="application/json",
                )
            window.append(now)
        return await call_next(request)
