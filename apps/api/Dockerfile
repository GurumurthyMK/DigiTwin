# DigiTwin API — production image.
# Build from the repository root: docker build -f apps/api/Dockerfile .
FROM python:3.14-slim AS base

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    UV_NO_CACHE=1

WORKDIR /srv/api

# uv for reproducible installs from uv.lock.
COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv
COPY apps/api/pyproject.toml apps/api/uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project

COPY apps/api/alembic.ini ./alembic.ini
COPY apps/api/alembic ./alembic
COPY apps/api/src ./src
RUN uv sync --frozen --no-dev

RUN useradd --create-home --shell /bin/false digitwin \
    && chown -R digitwin:digitwin /srv/api
USER digitwin

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
    CMD python -c "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen('http://localhost:8000/health/live').status==200 else 1)"

# RUN_MIGRATIONS=true lets Alembic own the schema on boot.
# Proxy headers let the API see the real client IP behind an ALB/reverse
# proxy (used by the auth rate limiter). Safe because the task security
# group only accepts traffic from the load balancer.
CMD ["sh", "-c", ".venv/bin/uvicorn digitwin.main:app --host 0.0.0.0 --port 8000 --proxy-headers --forwarded-allow-ips='*'"]
