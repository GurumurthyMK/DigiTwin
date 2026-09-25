"""Deterministic role knowledge base (template-v1 proposer input).

Each role declares the skills it requires (with target levels) and a
dependency-ordered phase structure. This is curated seed knowledge, not
learned truth: the proposer personalizes emphasis from the student's
actual gaps, and an AI proposer can replace these templates later without
changing the validation or persistence layers.
"""

from dataclasses import dataclass


@dataclass(frozen=True)
class TaskTemplate:
    title: str
    kind: str  # learn | practice | build | review | assess
    minutes: int
    skill: str


@dataclass(frozen=True)
class MilestoneTemplate:
    title: str
    description: str = ""
    tasks: tuple["TaskTemplate", ...] = ()


@dataclass(frozen=True)
class PhaseTemplate:
    title: str
    description: str = ""
    focus_skills: tuple[str, ...] = ()
    milestones: tuple[MilestoneTemplate, ...] = ()


@dataclass(frozen=True)
class RequiredSkill:
    name: str
    category: str
    required: int


@dataclass(frozen=True)
class RoleTemplate:
    key: str
    match_names: tuple[str, ...] = ()
    required_skills: tuple[RequiredSkill, ...] = ()
    phases: tuple[PhaseTemplate, ...] = ()


AI_ENGINEER = RoleTemplate(
    key="ai_engineer",
    match_names=("ai engineer", "machine learning engineer", "ml engineer"),
    required_skills=(
        RequiredSkill("Python", "Programming", 70),
        RequiredSkill("Mathematics", "Foundations", 60),
        RequiredSkill("Statistics", "Foundations", 60),
        RequiredSkill("Machine Learning", "Core", 65),
        RequiredSkill("SQL", "Data", 60),
        RequiredSkill("Deep Learning", "Core", 55),
        RequiredSkill("MLOps", "Applied", 45),
    ),
    phases=(
        PhaseTemplate(
            title="Foundations",
            description="Python fluency and the mathematics that ML builds on.",
            focus_skills=("Python", "Mathematics"),
            milestones=(
                MilestoneTemplate(
                    title="Python fluency",
                    description="Write idiomatic Python without reaching for tutorials.",
                    tasks=(
                        TaskTemplate(
                            "Functions, decorators and generators",
                            "learn",
                            45,
                            "Python",
                        ),
                        TaskTemplate(
                            "OOP refresh: classes and data modelling",
                            "practice",
                            40,
                            "Python",
                        ),
                        TaskTemplate("Solve 5 idiom drills", "practice", 45, "Python"),
                        TaskTemplate(
                            "Mini-quiz: Python fluency check", "assess", 20, "Python"
                        ),
                    ),
                ),
                MilestoneTemplate(
                    title="Math for ML",
                    description="Vectors, matrices and probability intuition.",
                    tasks=(
                        TaskTemplate(
                            "Vectors and matrices, visualized",
                            "learn",
                            40,
                            "Mathematics",
                        ),
                        TaskTemplate(
                            "Probability essentials for ML", "learn", 45, "Mathematics"
                        ),
                        TaskTemplate(
                            "NumPy practice set", "practice", 50, "Mathematics"
                        ),
                        TaskTemplate(
                            "Mini-quiz: math readiness check",
                            "assess",
                            20,
                            "Mathematics",
                        ),
                    ),
                ),
            ),
        ),
        PhaseTemplate(
            title="Core ML",
            description="Classical models, evaluation, and working with data.",
            focus_skills=("Machine Learning", "Statistics", "SQL"),
            milestones=(
                MilestoneTemplate(
                    title="Models and evaluation",
                    description="Regression to trees, and knowing when to trust them.",
                    tasks=(
                        TaskTemplate(
                            "Gradient descent intuition",
                            "learn",
                            55,
                            "Machine Learning",
                        ),
                        TaskTemplate(
                            "Train and evaluate a regressor",
                            "build",
                            60,
                            "Machine Learning",
                        ),
                        TaskTemplate(
                            "Cross-validation and leakage drills",
                            "practice",
                            45,
                            "Statistics",
                        ),
                        TaskTemplate(
                            "Mini-quiz: evaluation check",
                            "assess",
                            20,
                            "Machine Learning",
                        ),
                    ),
                ),
                MilestoneTemplate(
                    title="Data handling",
                    description="SQL fluency for real datasets.",
                    tasks=(
                        TaskTemplate(
                            "Joins and aggregations deep-dive", "learn", 40, "SQL"
                        ),
                        TaskTemplate(
                            "Window functions practice set", "practice", 50, "SQL"
                        ),
                        TaskTemplate(
                            "Build a dataset cleaning notebook", "build", 60, "SQL"
                        ),
                    ),
                ),
            ),
        ),
        PhaseTemplate(
            title="Deep Learning",
            description="Neural networks and modern tooling.",
            focus_skills=("Deep Learning",),
            milestones=(
                MilestoneTemplate(
                    title="Neural nets in practice",
                    description="From perceptrons to training loops.",
                    tasks=(
                        TaskTemplate(
                            "How neural nets learn", "learn", 50, "Deep Learning"
                        ),
                        TaskTemplate(
                            "Train an image classifier", "build", 90, "Deep Learning"
                        ),
                        TaskTemplate(
                            "Overfitting diagnosis drill",
                            "practice",
                            40,
                            "Deep Learning",
                        ),
                    ),
                ),
            ),
        ),
        PhaseTemplate(
            title="Applied AI and portfolio",
            description="Ship evidence that you can do the job.",
            focus_skills=("MLOps", "Machine Learning"),
            milestones=(
                MilestoneTemplate(
                    title="Capstone project",
                    description="An end-to-end project an interviewer can click through.",
                    tasks=(
                        TaskTemplate(
                            "Scope and dataset selection", "learn", 30, "MLOps"
                        ),
                        TaskTemplate(
                            "Build the end-to-end pipeline",
                            "build",
                            120,
                            "Machine Learning",
                        ),
                        TaskTemplate(
                            "Deploy a demo and write it up", "build", 90, "MLOps"
                        ),
                        TaskTemplate(
                            "Review against the role rubric",
                            "review",
                            30,
                            "Machine Learning",
                        ),
                    ),
                ),
            ),
        ),
    ),
)

BACKEND_ENGINEER = RoleTemplate(
    key="backend_engineer",
    match_names=("backend engineer", "backend developer", "server engineer"),
    required_skills=(
        RequiredSkill("Python", "Programming", 70),
        RequiredSkill("SQL", "Data", 65),
        RequiredSkill("APIs", "Core", 65),
        RequiredSkill("Git", "Tooling", 60),
        RequiredSkill("Testing", "Quality", 55),
        RequiredSkill("System Design", "Core", 50),
    ),
    phases=(
        PhaseTemplate(
            title="Foundations",
            description="Language fluency and version control habits.",
            focus_skills=("Python", "Git"),
            milestones=(
                MilestoneTemplate(
                    title="Python for services",
                    tasks=(
                        TaskTemplate(
                            "Functions, modules and packaging", "learn", 45, "Python"
                        ),
                        TaskTemplate(
                            "Error handling and logging drills",
                            "practice",
                            40,
                            "Python",
                        ),
                        TaskTemplate(
                            "Git workflow: branches and reviews", "practice", 40, "Git"
                        ),
                    ),
                ),
            ),
        ),
        PhaseTemplate(
            title="APIs and data",
            description="Build and persist real services.",
            focus_skills=("APIs", "SQL"),
            milestones=(
                MilestoneTemplate(
                    title="REST service",
                    tasks=(
                        TaskTemplate(
                            "Routing, validation and auth basics", "learn", 55, "APIs"
                        ),
                        TaskTemplate("Build a CRUD service", "build", 90, "APIs"),
                        TaskTemplate(
                            "Schema design and indexing drill", "practice", 50, "SQL"
                        ),
                    ),
                ),
            ),
        ),
        PhaseTemplate(
            title="Quality and delivery",
            description="Code that others can trust and run.",
            focus_skills=("Testing", "System Design"),
            milestones=(
                MilestoneTemplate(
                    title="Production habits",
                    tasks=(
                        TaskTemplate(
                            "Unit and integration test suite", "build", 75, "Testing"
                        ),
                        TaskTemplate(
                            "Caching and background jobs primer",
                            "learn",
                            45,
                            "System Design",
                        ),
                        TaskTemplate(
                            "Review against the role rubric",
                            "review",
                            30,
                            "System Design",
                        ),
                    ),
                ),
            ),
        ),
    ),
)

DATA_ANALYST = RoleTemplate(
    key="data_analyst",
    match_names=("data analyst", "analytics engineer", "bi analyst"),
    required_skills=(
        RequiredSkill("SQL", "Data", 70),
        RequiredSkill("Statistics", "Foundations", 60),
        RequiredSkill("Python", "Programming", 55),
        RequiredSkill("Visualization", "Applied", 60),
    ),
    phases=(
        PhaseTemplate(
            title="Data foundations",
            description="Query and describe data correctly.",
            focus_skills=("SQL", "Statistics"),
            milestones=(
                MilestoneTemplate(
                    title="SQL fluency",
                    tasks=(
                        TaskTemplate(
                            "Joins and aggregations deep-dive", "learn", 40, "SQL"
                        ),
                        TaskTemplate(
                            "Window functions practice set", "practice", 50, "SQL"
                        ),
                        TaskTemplate(
                            "Descriptive statistics primer", "learn", 40, "Statistics"
                        ),
                    ),
                ),
            ),
        ),
        PhaseTemplate(
            title="Analysis and story",
            description="Turn queries into decisions.",
            focus_skills=("Python", "Visualization"),
            milestones=(
                MilestoneTemplate(
                    title="Portfolio analysis",
                    tasks=(
                        TaskTemplate("Pandas cleaning notebook", "build", 60, "Python"),
                        TaskTemplate(
                            "Dashboard a real dataset", "build", 75, "Visualization"
                        ),
                        TaskTemplate(
                            "Write up findings and caveats",
                            "review",
                            30,
                            "Visualization",
                        ),
                    ),
                ),
            ),
        ),
    ),
)

ROLE_TEMPLATES = (AI_ENGINEER, BACKEND_ENGINEER, DATA_ANALYST)


def match_role(target_role: str) -> RoleTemplate | None:
    needle = target_role.strip().lower()
    for template in ROLE_TEMPLATES:
        if needle == template.key.replace("_", " ") or needle in template.match_names:
            return template
        if needle and needle in template.key.replace("_", " "):
            return template
    return None


@dataclass(frozen=True)
class GenericSkillRef:
    name: str
    confidence: int


def generic_phases(skills: list[GenericSkillRef]) -> tuple[PhaseTemplate, ...]:
    """Fallback trajectory built from the student's own stated skills."""
    ordered = sorted(skills, key=lambda s: s.confidence)
    weak = [s.name for s in ordered[:3]] or ["Core skills"]
    return (
        PhaseTemplate(
            title="Foundations",
            description="Reinforce the weakest stated skills first.",
            focus_skills=tuple(weak),
            milestones=(
                MilestoneTemplate(
                    title="Close the biggest gaps",
                    tasks=tuple(
                        TaskTemplate(
                            f"{name}: guided practice set", "practice", 45, name
                        )
                        for name in weak
                    )
                    + tuple(
                        TaskTemplate(f"{name}: readiness check", "assess", 20, name)
                        for name in weak[:2]
                    ),
                ),
            ),
        ),
        PhaseTemplate(
            title="Growth",
            description="Breadth across the remaining stated skills.",
            focus_skills=tuple(s.name for s in ordered[3:6]) or tuple(weak),
            milestones=(
                MilestoneTemplate(
                    title="Applied practice",
                    tasks=(
                        TaskTemplate(
                            "Build a small applied project", "build", 90, weak[0]
                        ),
                        TaskTemplate("Review against your goal", "review", 30, weak[0]),
                    ),
                ),
            ),
        ),
        PhaseTemplate(
            title="Capstone and portfolio",
            description="Ship evidence you can do the job.",
            focus_skills=tuple(weak),
            milestones=(
                MilestoneTemplate(
                    title="Capstone project",
                    tasks=(
                        TaskTemplate(
                            "Scope and plan the capstone", "learn", 30, weak[0]
                        ),
                        TaskTemplate(
                            "Build the end-to-end piece", "build", 120, weak[0]
                        ),
                        TaskTemplate("Write it up for review", "review", 30, weak[0]),
                    ),
                ),
            ),
        ),
    )
