"""Identity application logic. Owns credential handling; nothing else hashes passwords."""

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from digitwin.core.security import create_access_token, hash_password, verify_password
from digitwin.domains.identity.models import User
from digitwin.domains.identity.schemas import (
    AuthResponse,
    LoginRequest,
    RegisterRequest,
    UserPublic,
)


class EmailTakenError(Exception):
    pass


class InvalidCredentialsError(Exception):
    pass


def _normalize_email(email: str) -> str:
    return email.strip().lower()


def register(db: Session, payload: RegisterRequest) -> AuthResponse:
    email = _normalize_email(str(payload.email))
    existing = db.scalar(select(User).where(func.lower(User.email) == email))
    if existing is not None:
        raise EmailTakenError
    user = User(
        email=email,
        password_hash=hash_password(payload.password),
        display_name=payload.name.strip(),
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise EmailTakenError from None
    db.refresh(user)
    return AuthResponse(
        user=UserPublic.model_validate(user), access_token=create_access_token(user.id)
    )


def login(db: Session, payload: LoginRequest) -> AuthResponse:
    email = _normalize_email(str(payload.email))
    user = db.scalar(select(User).where(func.lower(User.email) == email))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise InvalidCredentialsError
    return AuthResponse(
        user=UserPublic.model_validate(user), access_token=create_access_token(user.id)
    )
