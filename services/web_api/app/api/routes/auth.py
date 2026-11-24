import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import get_current_user
from app.core.security import create_access_token, hash_password, verify_password
from app.db.models import User
from app.db.session import get_db_session
from app.schemas.auth import AuthResponse, LoginRequest, RegisterRequest, UserOut

router = APIRouter(prefix="/api/v1/auth", tags=["Authentication"])


def _build_auth_response(user: User) -> AuthResponse:
    token = create_access_token(
        subject=user.id,
        email=user.email,
        role=user.role,
        student_id=user.student_id,
        full_name=user.full_name,
    )
    return AuthResponse(
        access_token=token,
        token_type="bearer",
        user=UserOut.model_validate(user),
    )


async def _register_student(payload: RegisterRequest, db: AsyncSession) -> AuthResponse:
    normalized_email = payload.email.strip().lower()
    existing = await db.scalar(select(User).where(User.email == normalized_email))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        id=f"usr_{uuid.uuid4().hex[:8]}",
        email=normalized_email,
        hashed_password=hash_password(payload.password),
        student_id=payload.student_id.strip() if payload.student_id else None,
        full_name=payload.full_name.strip(),
        role="student",  # Open self-registration always assigns student role
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return _build_auth_response(user)


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
async def register_student(
    payload: RegisterRequest,
    db: AsyncSession = Depends(get_db_session),
):
    """Self-service registration for medical students (assigns role='student')."""
    return await _register_student(payload, db)


@router.post("/signup", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
async def signup_student(
    payload: RegisterRequest,
    db: AsyncSession = Depends(get_db_session),
):
    """Alias for /register matching frontend signup path."""
    return await _register_student(payload, db)


@router.post("/login", response_model=AuthResponse)
async def login(
    payload: LoginRequest,
    db: AsyncSession = Depends(get_db_session),
):
    """Authenticate student or admin and issue a signed HS256 JWT."""
    normalized_email = payload.email.strip().lower()
    user = await db.scalar(select(User).where(User.email == normalized_email))
    if user is None or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    return _build_auth_response(user)


@router.get("/me", response_model=UserOut)
async def get_me(current_user: User = Depends(get_current_user)):
    """Return the currently authenticated user's profile."""
    return UserOut.model_validate(current_user)
