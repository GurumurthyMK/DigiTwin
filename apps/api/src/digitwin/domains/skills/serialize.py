"""Shared skill serialization with computed gap."""

from digitwin.domains.skills.models import Skill
from digitwin.domains.skills.schemas import SkillPublic


def serialize_skill(skill: Skill) -> SkillPublic:
    gap = (
        skill.required_level - skill.confidence
        if skill.required_level is not None
        else None
    )
    return SkillPublic(
        id=skill.id,
        name=skill.name,
        confidence=skill.confidence,
        source=skill.source,
        category=skill.category,
        required_level=skill.required_level,
        gap=gap,
    )
