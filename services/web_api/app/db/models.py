from datetime import datetime, timezone
from sqlalchemy import JSON, DateTime, Integer, String, Text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    """Declarative base for XECOS relational models."""


class User(Base):
    """Registered student or seeded administrator account."""

    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    student_id: Mapped[str | None] = mapped_column(String(64), nullable=True, index=True)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(32), nullable=False, default="student")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )


class ClinicalScenario(Base):
    """Standardized Moroccan ECOS clinical station definition."""

    __tablename__ = "clinical_scenarios"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    specialty: Mapped[str] = mapped_column(String(120), nullable=False)
    difficulty: Mapped[str] = mapped_column(String(64), nullable=False)
    duration_minutes: Mapped[int] = mapped_column(Integer, nullable=False, default=8)
    patient_name: Mapped[str] = mapped_column(String(120), nullable=False)
    patient_age: Mapped[int] = mapped_column(Integer, nullable=False)
    target_dialect: Mapped[str] = mapped_column(String(32), nullable=False, default="darija")
    chief_complaint: Mapped[str] = mapped_column(Text, nullable=False)
    hidden_pathology: Mapped[str] = mapped_column(Text, nullable=False)
    door_briefing: Mapped[str] = mapped_column(Text, nullable=False)
    prompt_file: Mapped[str | None] = mapped_column(String(128), nullable=True)
    vitals: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    active_conditions: Mapped[list[str] | None] = mapped_column(JSON, nullable=True)
