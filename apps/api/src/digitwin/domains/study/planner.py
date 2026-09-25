"""Deterministic weekly planner (pure function, fully unit-testable).

Rules, in order:
1. Carry-over first — incomplete sessions from the previous plan keep
   their relative order and are explained as carried work.
2. Dependency order — a task is placeable only when every dependency is
   already scheduled on an earlier day or an earlier slot the same day.
3. Day budgets — weekday vs weekend minutes from availability, capped at
   MAX_DAY_MINUTES. Whole tasks only; first placeable task that fits.
4. Oversized tasks — a task larger than any daily budget still gets
   scheduled on the biggest day and is flagged ``overflow`` with an
   explanation (the student splits it across sittings).
5. Deferred remainder — tasks beyond the week's capacity are listed with
   reasons, first in next week's queue. Zero budgets produce an empty
   plan with an explanation, never an error.
"""

from dataclasses import dataclass, field
from datetime import date, timedelta

MAX_DAY_MINUTES = 720


@dataclass(frozen=True)
class TaskInput:
    id: int
    title: str
    minutes: int
    skill: str | None
    phase_order: int
    milestone_order: int
    task_order: int
    depends_on: tuple[int, ...] = ()
    carried: bool = False


@dataclass
class PlacedItem:
    task_id: int
    minutes: int
    slot: int
    carried: bool
    overflow: bool
    reason: str


@dataclass
class PlannedDay:
    day: date
    budget_minutes: int
    kind: str  # weekday | weekend
    items: list[PlacedItem] = field(default_factory=list)
    explanation: str = ""


@dataclass
class PlanResult:
    days: list[PlannedDay]
    deferred: list[dict]
    total_minutes: int
    explanation: str


def week_budgets(
    week_start: date, weekday_minutes: int, weekend_minutes: int
) -> list[PlannedDay]:
    weekday_minutes = max(0, min(weekday_minutes, MAX_DAY_MINUTES))
    weekend_minutes = max(0, min(weekend_minutes, MAX_DAY_MINUTES))
    days: list[PlannedDay] = []
    for i in range(7):
        day = week_start + timedelta(days=i)
        is_weekend = day.weekday() >= 5
        days.append(
            PlannedDay(
                day=day,
                budget_minutes=weekend_minutes if is_weekend else weekday_minutes,
                kind="weekend" if is_weekend else "weekday",
            )
        )
    return days


def _sort_key(t: TaskInput) -> tuple[int, int, int, int]:
    return (t.phase_order, t.milestone_order, t.task_order, t.id)


def build_plan(
    tasks: list[TaskInput],
    days: list[PlannedDay],
    week_label: str = "this week",
) -> PlanResult:
    ordered = sorted(tasks, key=_sort_key)
    # Carry-over jumps the queue but keeps internal order.
    queue = sorted([t for t in ordered if t.carried], key=_sort_key) + [
        t for t in ordered if not t.carried
    ]
    scheduled: set[int] = set()
    remaining = list(queue)
    biggest_budget = max([d.budget_minutes for d in days], default=0)

    for day in days:
        free = day.budget_minutes
        slot = 0
        progressed = True
        while progressed and free > 0:
            progressed = False
            for task in list(remaining):
                if not all(dep in scheduled for dep in task.depends_on):
                    continue
                if task.minutes <= free:
                    slot += 1
                    reason = (
                        "Carried over from last week — still incomplete."
                        if task.carried
                        else (
                            f"Next in dependency order after "
                            f"{len(scheduled)} scheduled task(s)."
                        )
                    )
                    day.items.append(
                        PlacedItem(
                            task_id=task.id,
                            minutes=task.minutes,
                            slot=slot,
                            carried=task.carried,
                            overflow=False,
                            reason=reason,
                        )
                    )
                    scheduled.add(task.id)
                    remaining.remove(task)
                    free -= task.minutes
                    progressed = True
                    break
        used = day.budget_minutes - free
        if used:
            first_skill = next(
                (
                    t.skill
                    for t in ordered
                    if t.id in {i.task_id for i in day.items} and t.skill
                ),
                None,
            )
            focus = f" Focus: {first_skill}." if first_skill else ""
            day.explanation = (
                f"{len(day.items)} task(s), {used} of {day.budget_minutes} min "
                f"({day.kind} budget).{focus}"
            )
        elif day.budget_minutes == 0:
            day.explanation = "No time budgeted — rest or catch-up day."
        else:
            day.explanation = (
                "Nothing placeable — remaining work waits on dependencies."
            )

    # Oversized tasks: schedule on the biggest day regardless of fit —
    # but only when at least one day actually has time budgeted.
    if biggest_budget > 0:
        for task in list(remaining):
            if task.minutes > biggest_budget and all(
                dep in scheduled for dep in task.depends_on
            ):
                target = max(days, key=lambda d: d.budget_minutes)
                target.items.append(
                    PlacedItem(
                        task_id=task.id,
                        minutes=task.minutes,
                        slot=len(target.items) + 1,
                        carried=task.carried,
                        overflow=True,
                        reason=(
                            f"{task.minutes} min exceeds the largest daily budget "
                            f"({biggest_budget} min) — split it across sittings."
                        ),
                    )
                )
                scheduled.add(task.id)
                remaining.remove(task)

    deferred = [
        {
            "task_id": t.id,
            "title": t.title,
            "minutes": t.minutes,
            "reason": (
                f"Beyond {week_label}'s remaining capacity; first in next week's queue."
            ),
        }
        for t in remaining
    ]
    total = sum(i.minutes for d in days for i in d.items if not i.overflow) + sum(
        i.minutes for d in days for i in d.items if i.overflow
    )
    if total == 0:
        explanation = (
            "No time was budgeted for this week, so nothing was scheduled. "
            "Add availability to generate a plan."
            if biggest_budget == 0
            else "All roadmap work is complete or skipped — nothing to schedule."
        )
    else:
        explanation = (
            f"Scheduled {total} min across {sum(1 for d in days if d.items)} day(s); "
            f"{len(deferred)} task(s) deferred to next week."
        )
    return PlanResult(
        days=days, deferred=deferred, total_minutes=total, explanation=explanation
    )
