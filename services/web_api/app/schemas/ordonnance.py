from typing import Optional
from pydantic import BaseModel, Field


class PrescriptionItem(BaseModel):
    molecule: str = Field(..., description="Pharmacological molecule name (e.g. Amlodipine)")
    dosage: str = Field(..., description="Dosage (e.g. 5 mg)")
    frequency: Optional[str] = Field(default=None, description="Administration frequency (e.g. 1 comprimé par jour)")
    duration: Optional[str] = Field(default=None, description="Treatment duration (e.g. 1 mois)")


class OrdonnanceSubmission(BaseModel):
    session_id: str = Field(..., description="Unique consultation session ID")
    working_diagnosis: str = Field(..., description="Working clinical diagnosis formulated by student")
    prescriptions: list[PrescriptionItem] = Field(default_factory=list, description="Prescribed medications")
    lifestyle_advice: Optional[str] = Field(default=None, description="Hygienic-dietary & lifestyle recommendations")
    student_id: Optional[str] = Field(default="anonymous_student", description="Student identifier")


class OrdonnanceResponse(BaseModel):
    status: str = Field(default="PENDING_EVALUATION", description="Asynchronous evaluation state")
    session_id: str = Field(..., description="Session identifier")
    message: str = Field(default="Ordonnance queued successfully for asynchronous ECOS evaluation.")
