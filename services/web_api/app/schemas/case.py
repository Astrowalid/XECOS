from typing import Any
from pydantic import BaseModel, Field


class PatientProfile(BaseModel):
    session_id: str | None = Field(default=None, description="Unique clinical simulation session ID (auto-generated if omitted)")
    scenario_id: str | None = Field(default=None, description="Optional scenario ID to load patient facts from PostgreSQL")
    patient_name: str | None = Field(default=None, description="Name of the standardized patient")
    patient_age: int | None = Field(default=None, ge=1, le=120, description="Age in years")
    chief_complaint: str | None = Field(default=None, description="Presenting complaint in selected dialect")
    hidden_pathology: str | None = Field(default=None, description="Underlying diagnosis to uncover")
    dialect: str | None = Field(default=None, description="Consultation language: darija, tashlhit, french, english")
    student_id: str | None = Field(default=None, description="Optional student identifier")
    student_name: str | None = Field(default=None, description="Optional student display name")


class PatientProfileResponse(BaseModel):
    status: str = "success"
    session_id: str
    message: str = "Patient profile initialized"


class ActiveSessionItem(BaseModel):
    session_id: str
    student_name: str
    scenario: str
    dialect: str
    turns_count: int
    status: str
    last_active: str
    handled_by: str


class ScorecardPendingResponse(BaseModel):
    session_id: str
    status: str = "PENDING_EVALUATION"
    message: str = "Ordonnance en cours d'évaluation par le moteur DMP RAG."
    data: dict[str, Any] | None = None
