"""AI HTTP surface: conversations, grounded actions, insights."""

from datetime import date

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from digitwin.core.deps import get_current_user, get_db
from digitwin.domains.ai import service
from digitwin.domains.ai.service import ConversationNotFoundError, InsightNotFoundError
from digitwin.domains.identity.models import User

router = APIRouter(prefix="/ai", tags=["ai"])

CONTEXTS = (
    "home",
    "twin",
    "roadmap",
    "milestone",
    "study",
    "task",
    "resource",
    "progress",
    "opportunity",
)


class ConversationCreate(BaseModel):
    context: str = Field(
        default="home",
        pattern="^(home|twin|roadmap|milestone|study|task|resource|progress|opportunity)$",
    )
    ref_id: int | None = None
    title: str = Field(default="Session", max_length=200)


class MessageCreate(BaseModel):
    action: str = Field(max_length=60)
    task_id: int | None = None
    minutes: int | None = Field(default=None, ge=5, le=1440)
    skill_name: str | None = Field(default=None, max_length=120)
    milestone_id: int | None = None
    opportunity_id: int | None = None
    apply: bool = False


def _serialize(row, messages=None):
    return {
        "id": row.id,
        "context": row.context,
        "ref_id": row.ref_id,
        "title": row.title,
        "created_at": row.created_at,
        "updated_at": row.updated_at,
        **(
            {
                "messages": [
                    {
                        "id": m.id,
                        "role": m.role,
                        "title": m.title,
                        "body": m.body,
                        "bullets": m.bullets,
                        "action": m.action,
                        "created_at": m.created_at,
                    }
                    for m in (messages or [])
                ]
            }
            if messages is not None
            else {}
        ),
    }


@router.get("/conversations")
def list_conversations(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    return [_serialize(c) for c in service.list_conversations(db, user.id)]


@router.post("/conversations", status_code=status.HTTP_201_CREATED)
def create_conversation(
    payload: ConversationCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = service.create_conversation(
        db, user.id, payload.context, payload.ref_id, payload.title
    )
    return _serialize(row, [])


@router.get("/conversations/{conversation_id}")
def read_conversation(
    conversation_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        row, messages = service.get_conversation(db, user.id, conversation_id)
    except ConversationNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found"
        ) from None
    return _serialize(row, messages)


@router.delete(
    "/conversations/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT
)
def delete_conversation(
    conversation_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        service.delete_conversation(db, user.id, conversation_id)
    except ConversationNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found"
        ) from None


@router.post("/conversations/{conversation_id}/messages")
def post_message(
    conversation_id: int,
    payload: MessageCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    params = {
        k: v
        for k, v in {
            "task_id": payload.task_id,
            "minutes": payload.minutes,
            "skill_name": payload.skill_name,
            "milestone_id": payload.milestone_id,
            "opportunity_id": payload.opportunity_id,
            "apply": payload.apply,
        }.items()
        if v is not None
    }
    try:
        return service.post_message(
            db, user.id, conversation_id, payload.action, params, date.today()
        )
    except ConversationNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found"
        ) from None


@router.get("/insights")
def list_insights(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    rows = service.list_insights(db, user.id)
    return [
        {
            "id": r.id,
            "kind": r.kind,
            "title": r.title,
            "body": r.body,
            "evidence": r.evidence,
            "dismissed": r.dismissed,
            "created_at": r.created_at,
        }
        for r in rows
    ]


@router.post("/insights/{insight_id}/dismiss", status_code=status.HTTP_204_NO_CONTENT)
def dismiss_insight(
    insight_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        service.dismiss_insight(db, user.id, insight_id)
    except InsightNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Insight not found"
        ) from None
