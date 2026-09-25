"""initial schema baseline

Frozen schema through Phase 7 (22 tables). Generated from the model
metadata and verified byte-faithful against the development database —
never hand-edit. Later changes arrive as explicit follow-up revisions.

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


def upgrade() -> None:
    for statement in _TABLES + _INDEXES:
        op.execute(statement)


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS study_activities CASCADE")
    op.execute("DROP TABLE IF EXISTS study_sessions CASCADE")
    op.execute("DROP TABLE IF EXISTS roadmap_tasks CASCADE")
    op.execute("DROP TABLE IF EXISTS roadmap_milestones CASCADE")
    op.execute("DROP TABLE IF EXISTS study_plans CASCADE")
    op.execute("DROP TABLE IF EXISTS roadmap_phases CASCADE")
    op.execute("DROP TABLE IF EXISTS roadmaps CASCADE")
    op.execute("DROP TABLE IF EXISTS enrollments CASCADE")
    op.execute("DROP TABLE IF EXISTS twins CASCADE")
    op.execute("DROP TABLE IF EXISTS twin_snapshots CASCADE")
    op.execute("DROP TABLE IF EXISTS twin_signals CASCADE")
    op.execute("DROP TABLE IF EXISTS tutor_sessions CASCADE")
    op.execute("DROP TABLE IF EXISTS skills CASCADE")
    op.execute("DROP TABLE IF EXISTS saved_opportunities CASCADE")
    op.execute("DROP TABLE IF EXISTS profiles CASCADE")
    op.execute("DROP TABLE IF EXISTS notifications CASCADE")
    op.execute("DROP TABLE IF EXISTS goals CASCADE")
    op.execute("DROP TABLE IF EXISTS education CASCADE")
    op.execute("DROP TABLE IF EXISTS classes CASCADE")
    op.execute("DROP TABLE IF EXISTS users CASCADE")
    op.execute("DROP TABLE IF EXISTS tutors CASCADE")
    op.execute("DROP TABLE IF EXISTS opportunities CASCADE")

_TABLES = [
    """CREATE TABLE opportunities (
	id SERIAL NOT NULL, 
	title VARCHAR(300) NOT NULL, 
	type VARCHAR(40) NOT NULL, 
	organization VARCHAR(200) NOT NULL, 
	location VARCHAR(200) NOT NULL, 
	remote BOOLEAN NOT NULL, 
	deadline DATE, 
	required_skills JSON NOT NULL, 
	nice_skills JSON NOT NULL, 
	min_year INTEGER, 
	description TEXT, 
	source VARCHAR(120) NOT NULL, 
	source_url VARCHAR(500), 
	status VARCHAR(20) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT uq_opportunity_org_title UNIQUE (organization, title)
);""",
    """CREATE TABLE tutors (
	id SERIAL NOT NULL, 
	name VARCHAR(120) NOT NULL, 
	headline VARCHAR(200) NOT NULL, 
	bio TEXT, 
	subjects JSON NOT NULL, 
	expertise JSON NOT NULL, 
	hourly_rate INTEGER, 
	rating DOUBLE PRECISION NOT NULL, 
	total_sessions INTEGER NOT NULL, 
	availability JSON NOT NULL, 
	status VARCHAR(20) NOT NULL, 
	PRIMARY KEY (id)
);""",
    """CREATE TABLE users (
	id SERIAL NOT NULL, 
	email VARCHAR(320) NOT NULL, 
	password_hash VARCHAR(255) NOT NULL, 
	display_name VARCHAR(120) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);""",
    """CREATE TABLE classes (
	id SERIAL NOT NULL, 
	title VARCHAR(200) NOT NULL, 
	description TEXT, 
	subject VARCHAR(120) NOT NULL, 
	level VARCHAR(40) NOT NULL, 
	schedule JSON NOT NULL, 
	starts_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	ends_at TIMESTAMP WITH TIME ZONE, 
	capacity INTEGER NOT NULL, 
	enrolled_count INTEGER NOT NULL, 
	status VARCHAR(20) NOT NULL, 
	tutor_id INTEGER, 
	PRIMARY KEY (id), 
	FOREIGN KEY(tutor_id) REFERENCES tutors (id) ON DELETE SET NULL
);""",
    """CREATE TABLE education (
	user_id INTEGER NOT NULL, 
	university VARCHAR(200) NOT NULL, 
	degree VARCHAR(200) NOT NULL, 
	department VARCHAR(200) NOT NULL, 
	year INTEGER NOT NULL, 
	semester INTEGER NOT NULL, 
	subjects JSON NOT NULL, 
	PRIMARY KEY (user_id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);""",
    """CREATE TABLE goals (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	target_role VARCHAR(200) NOT NULL, 
	domain VARCHAR(200), 
	outcome VARCHAR(500), 
	timeline_months INTEGER NOT NULL, 
	priority VARCHAR(20) NOT NULL, 
	status VARCHAR(20) NOT NULL, 
	is_active BOOLEAN NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);""",
    """CREATE TABLE notifications (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	kind VARCHAR(40) NOT NULL, 
	title VARCHAR(200) NOT NULL, 
	body TEXT, 
	link VARCHAR(300), 
	dedupe_key VARCHAR(160) NOT NULL, 
	read_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE, 
	CONSTRAINT uq_notification_user_key UNIQUE (user_id, dedupe_key)
);""",
    """CREATE TABLE profiles (
	user_id INTEGER NOT NULL, 
	interests JSON NOT NULL, 
	experience_text TEXT, 
	projects JSON NOT NULL, 
	weekday_hours FLOAT NOT NULL, 
	weekend_hours FLOAT NOT NULL, 
	preferred_windows JSON NOT NULL, 
	learning_formats JSON NOT NULL, 
	study_style VARCHAR(120), 
	onboarding_completed BOOLEAN NOT NULL, 
	completed_at TIMESTAMP WITH TIME ZONE, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (user_id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);""",
    """CREATE TABLE saved_opportunities (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	opportunity_id INTEGER NOT NULL, 
	status VARCHAR(20) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE, 
	FOREIGN KEY(opportunity_id) REFERENCES opportunities (id) ON DELETE CASCADE, 
	CONSTRAINT uq_saved_user_opportunity UNIQUE (user_id, opportunity_id)
);""",
    """CREATE TABLE skills (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	name VARCHAR(120) NOT NULL, 
	confidence INTEGER NOT NULL, 
	category VARCHAR(80), 
	required_level INTEGER, 
	source VARCHAR(60) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);""",
    """CREATE TABLE tutor_sessions (
	id SERIAL NOT NULL, 
	tutor_id INTEGER NOT NULL, 
	user_id INTEGER NOT NULL, 
	subject VARCHAR(120) NOT NULL, 
	scheduled_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	duration_minutes INTEGER NOT NULL, 
	status VARCHAR(20) NOT NULL, 
	note VARCHAR(500), 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(tutor_id) REFERENCES tutors (id) ON DELETE CASCADE, 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);""",
    """CREATE TABLE twin_signals (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	kind VARCHAR(60) NOT NULL, 
	label VARCHAR(200) NOT NULL, 
	detail JSON NOT NULL, 
	weight INTEGER NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);""",
    """CREATE TABLE twin_snapshots (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	reason VARCHAR(120) NOT NULL, 
	derived JSON NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);""",
    """CREATE TABLE twins (
	user_id INTEGER NOT NULL, 
	stage VARCHAR(40) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (user_id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);""",
    """CREATE TABLE enrollments (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	class_id INTEGER NOT NULL, 
	status VARCHAR(20) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(class_id) REFERENCES classes (id) ON DELETE CASCADE, 
	CONSTRAINT uq_enrollment_user_class UNIQUE (user_id, class_id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);""",
    """CREATE TABLE roadmaps (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	goal_id INTEGER, 
	title VARCHAR(200) NOT NULL, 
	generator VARCHAR(60) NOT NULL, 
	version INTEGER NOT NULL, 
	is_current BOOLEAN NOT NULL, 
	status VARCHAR(20) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(goal_id) REFERENCES goals (id) ON DELETE SET NULL, 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);""",
    """CREATE TABLE roadmap_phases (
	id SERIAL NOT NULL, 
	roadmap_id INTEGER NOT NULL, 
	"order" INTEGER NOT NULL, 
	title VARCHAR(200) NOT NULL, 
	description TEXT, 
	rationale TEXT, 
	focus_skills JSON NOT NULL, 
	status VARCHAR(20) NOT NULL, 
	estimated_hours DOUBLE PRECISION NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(roadmap_id) REFERENCES roadmaps (id) ON DELETE CASCADE
);""",
    """CREATE TABLE study_plans (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	roadmap_id INTEGER NOT NULL, 
	week_start DATE NOT NULL, 
	status VARCHAR(20) NOT NULL, 
	total_minutes INTEGER NOT NULL, 
	explanation VARCHAR(2000), 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(roadmap_id) REFERENCES roadmaps (id) ON DELETE CASCADE, 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);""",
    """CREATE TABLE roadmap_milestones (
	id SERIAL NOT NULL, 
	phase_id INTEGER NOT NULL, 
	"order" INTEGER NOT NULL, 
	title VARCHAR(200) NOT NULL, 
	description TEXT, 
	status VARCHAR(20) NOT NULL, 
	estimated_hours DOUBLE PRECISION NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(phase_id) REFERENCES roadmap_phases (id) ON DELETE CASCADE
);""",
    """CREATE TABLE roadmap_tasks (
	id SERIAL NOT NULL, 
	milestone_id INTEGER NOT NULL, 
	"order" INTEGER NOT NULL, 
	title VARCHAR(300) NOT NULL, 
	description TEXT, 
	kind VARCHAR(40) NOT NULL, 
	skill_name VARCHAR(120), 
	estimated_minutes INTEGER NOT NULL, 
	depends_on JSON NOT NULL, 
	status VARCHAR(20) NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(milestone_id) REFERENCES roadmap_milestones (id) ON DELETE CASCADE
);""",
    """CREATE TABLE study_sessions (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	plan_id INTEGER NOT NULL, 
	roadmap_task_id INTEGER NOT NULL, 
	scheduled_date DATE NOT NULL, 
	minutes_planned INTEGER NOT NULL, 
	minutes_actual INTEGER, 
	"order" INTEGER NOT NULL, 
	status VARCHAR(20) NOT NULL, 
	carried BOOLEAN NOT NULL, 
	overflow BOOLEAN NOT NULL, 
	reason VARCHAR(500), 
	rescheduled_from_id INTEGER, 
	note VARCHAR(500), 
	completed_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(rescheduled_from_id) REFERENCES study_sessions (id) ON DELETE SET NULL, 
	FOREIGN KEY(plan_id) REFERENCES study_plans (id) ON DELETE CASCADE, 
	FOREIGN KEY(roadmap_task_id) REFERENCES roadmap_tasks (id) ON DELETE CASCADE, 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);""",
    """CREATE TABLE study_activities (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	session_id INTEGER, 
	task_id INTEGER, 
	kind VARCHAR(40) NOT NULL, 
	minutes INTEGER, 
	detail JSON NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(task_id) REFERENCES roadmap_tasks (id) ON DELETE SET NULL, 
	FOREIGN KEY(session_id) REFERENCES study_sessions (id) ON DELETE SET NULL, 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);""",
]
_INDEXES = [
    """CREATE INDEX ix_opportunities_type ON opportunities (type);""",
    """CREATE UNIQUE INDEX ix_users_email ON users (email);""",
    """CREATE INDEX ix_goals_user_id ON goals (user_id);""",
    """CREATE INDEX ix_notifications_kind ON notifications (kind);""",
    """CREATE INDEX ix_notifications_user_id ON notifications (user_id);""",
    """CREATE INDEX ix_saved_opportunities_user_id ON saved_opportunities (user_id);""",
    """CREATE INDEX ix_saved_opportunities_opportunity_id ON saved_opportunities (opportunity_id);""",
    """CREATE INDEX ix_skills_user_id ON skills (user_id);""",
    """CREATE INDEX ix_tutor_sessions_tutor_id ON tutor_sessions (tutor_id);""",
    """CREATE INDEX ix_tutor_sessions_user_id ON tutor_sessions (user_id);""",
    """CREATE INDEX ix_twin_signals_user_id ON twin_signals (user_id);""",
    """CREATE INDEX ix_twin_snapshots_user_id ON twin_snapshots (user_id);""",
    """CREATE INDEX ix_enrollments_class_id ON enrollments (class_id);""",
    """CREATE INDEX ix_enrollments_user_id ON enrollments (user_id);""",
    """CREATE INDEX ix_roadmaps_user_id ON roadmaps (user_id);""",
    """CREATE INDEX ix_roadmap_phases_roadmap_id ON roadmap_phases (roadmap_id);""",
    """CREATE INDEX ix_study_plans_roadmap_id ON study_plans (roadmap_id);""",
    """CREATE INDEX ix_study_plans_user_id ON study_plans (user_id);""",
    """CREATE INDEX ix_roadmap_milestones_phase_id ON roadmap_milestones (phase_id);""",
    """CREATE INDEX ix_roadmap_tasks_milestone_id ON roadmap_tasks (milestone_id);""",
    """CREATE INDEX ix_study_sessions_plan_id ON study_sessions (plan_id);""",
    """CREATE INDEX ix_study_sessions_user_id ON study_sessions (user_id);""",
    """CREATE INDEX ix_study_sessions_roadmap_task_id ON study_sessions (roadmap_task_id);""",
    """CREATE INDEX ix_study_sessions_scheduled_date ON study_sessions (scheduled_date);""",
    """CREATE INDEX ix_study_activities_user_id ON study_activities (user_id);""",
]