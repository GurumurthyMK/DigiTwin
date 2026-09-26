"""Alembic environment: URL from settings so env vars drive every stage."""

import os
import sys
from logging.config import fileConfig
from pathlib import Path

from sqlalchemy import pool

from alembic import context

# Ensure `import digitwin...` resolves when alembic runs from apps/api.
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from digitwin.core.config import settings  # noqa: E402
from digitwin.db.base import Base  # noqa: E402

# Import every model package so metadata covers the full schema.
import digitwin.domains.ai.models  # noqa: E402,F401
import digitwin.domains.education.models  # noqa: E402,F401
import digitwin.domains.goals.milestones  # noqa: E402,F401
import digitwin.domains.goals.models  # noqa: E402,F401
import digitwin.domains.identity.models  # noqa: E402,F401
import digitwin.domains.learning.models  # noqa: E402,F401
import digitwin.domains.learning.resources  # noqa: E402,F401
import digitwin.domains.notifications.models  # noqa: E402,F401
import digitwin.domains.opportunities.models  # noqa: E402,F401
import digitwin.domains.profile.models  # noqa: E402,F401
import digitwin.domains.roadmap.models  # noqa: E402,F401
import digitwin.domains.skills.models  # noqa: E402,F401
import digitwin.domains.study.models  # noqa: E402,F401
import digitwin.domains.twin.models  # noqa: E402,F401

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

config.set_main_option("sqlalchemy.url", os.getenv("DATABASE_URL", settings.database_url))
target_metadata = Base.metadata


def run_migrations_offline() -> None:
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    from sqlalchemy import create_engine

    connectable = create_engine(
        config.get_main_option("sqlalchemy.url"), poolclass=pool.NullPool
    )
    with connectable.connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata)
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
