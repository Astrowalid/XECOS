from pydantic import BaseModel, Field


class PatientProfile(BaseModel):
    session_id: str = Field(..., description="Unique clinical simulation session ID")
    patient_name: str = Field(..., description="Name of the standardized patient")
    patient_age: int = Field(..., ge=1, le=120, description="Age in years")
    chief_complaint: str = Field(..., description="Presenting complaint in selected dialect")
    hidden_pathology: str = Field(..., description="Underlying diagnosis to uncover")
    dialect: str = Field(default="darija", description="Consultation language: darija, tashlhit, french, english")


class PatientProfileResponse(BaseModel):
    status: str = "success"
    session_id: str
    message: str = "Patient profile initialized"
