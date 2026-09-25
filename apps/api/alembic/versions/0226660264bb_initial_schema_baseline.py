"""initial schema baseline

Baseline for every table through Phase 6. Applies the declarative
metadata as-is (equivalent to the development create_all path), so fresh
databases converge on exactly the schema the models describe. All future
revisions must use explicit op.* steps — never extend this pattern.

Existing development databases created via create_all + ensure_columns
already match this schema: point them at it once with
`alembic stamp head` instead of upgrading.

Revision ID: 0226660264bb
Revises:
Create Date: 2026-09-25 12:08:21.215630

"""

from typing import Sequence, Union

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0226660264bb"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _metadata():
    from digitwin.db.base import Base

    # Import side effects register every table on the metadata.
    import digitwin.domains.education.models  # noqa: F401
    import digitwin.domains.goals.models  # noqa: F401
    import digitwin.domains.identity.models  # noqa: F401
    import digitwin.domains.learning.models  # noqa: F401
    import digitwin.domains.notifications.models  # noqa: F401
    import digitwin.domains.opportunities.models  # noqa: F401
    import digitwin.domains.profile.models  # noqa: F401
    import digitwin.domains.roadmap.models  # noqa: F401
    import digitwin.domains.skills.models  # noqa: F401
    import digitwin.domains.study.models  # noqa: F401
    import digitwin.domains.twin.models  # noqa: F401

    return Base.metadata


def upgrade() -> None:
    _metadata().create_all(bind=op.get_bind())


def downgrade() -> None:
    _metadata().drop_all(bind=op.get_bind())
