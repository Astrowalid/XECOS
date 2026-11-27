from typing import Any
from pydantic import BaseModel


class ScenarioOut(BaseModel):
    id: str
    title: str
    specialty: str
    difficulty: str
    duration_minutes: int
    patient_name: str
    patient_age: int
    target_dialect: str
    chief_complaint: str
    door_briefing: str
    vitals: dict[str, Any] | None = None

    model_config = {"from_attributes": True}
