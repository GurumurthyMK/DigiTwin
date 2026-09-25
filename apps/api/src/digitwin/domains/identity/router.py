"""Identity HTTP surface: register / login / logout / me."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from digitwin.core.deps import get_current_user, get_db
from digitwin.domains.identity import service
from digitwin.domains.identity.models import User
from digitwin.domains.identity.schemas import (
    AuthResponse,
    LoginRequest,
    RegisterRequest,
    UserPublic,
)
from digitwin.domains.identity.service import EmailTakenError, InvalidCredentialsError

router = APIRouter(prefix="/auth", tags=["identity"])


@router.post(
    "/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED
)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    try:
        return service.register(db, payload)
    except EmailTakenError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        ) from None


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    try:
        return service.login(db, payload)
    except InvalidCredentialsError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        ) from None


@router.post("/logout")
def logout(user: User = Depends(get_current_user)):
    # Stateless JWT: the server acknowledges logout; the client must discard
    # the token. Server-side revocation is a later-phase concern (ADR-011).
    return {"ok": True, "user_id": user.id}


@router.get("/me", response_model=UserPublic)
def me(user: User = Depends(get_current_user)):
    return UserPublic.model_validate(user)
