"""Idempotent schema evolution for pre-Alembic development databases.

``create_all`` handles fresh databases, but it never adds columns to
existing tables. Until versioned migrations arrive (Phase 7), the server
applies the statements below on startup — Postgres only, guarded by
``IF NOT EXISTS`` so they are safe to re-run. Tests build a fresh schema
from models and never touch this path.
"""

from sqlalchemy import text
from sqlalchemy.engine import Engine

STATEMENTS = [
    "ALTER TABLE goals ADD COLUMN IF NOT EXISTS priority VARCHAR(20) DEFAULT 'high'",
    "ALTER TABLE goals ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'active'",
    "ALTER TABLE skills ADD COLUMN IF NOT EXISTS category VARCHAR(80)",
    "ALTER TABLE skills ADD COLUMN IF NOT EXISTS required_level INTEGER",
    "ALTER TABLE roadmaps ADD COLUMN IF NOT EXISTS change_note TEXT",
    "ALTER TABLE roadmap_milestones ADD COLUMN IF NOT EXISTS rationale TEXT",
]


def ensure_columns(engine: Engine) -> None:
    if engine.dialect.name != "postgresql":
        return
    with engine.begin() as conn:
        for statement in STATEMENTS:
            conn.execute(text(statement))
