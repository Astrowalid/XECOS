from fastapi import APIRouter, HTTPException, status
from app.schemas.case import PatientProfile, PatientProfileResponse
from app.state.redis_client import redis_manager

router = APIRouter(prefix="/api/v1/cases", tags=["Clinical Cases"])


@router.post("/init", response_model=PatientProfileResponse, status_code=status.HTTP_201_CREATED)
async def init_patient_case(profile: PatientProfile):
    """Initialize standardized patient profile in Redis state.

    Stored under key: session:{session_id}:profile
    """
    try:
        await redis_manager.save_patient_profile(profile.session_id, profile.model_dump())
        return PatientProfileResponse(session_id=profile.session_id)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to persist patient case: {str(exc)}",
        )


@router.get("/{session_id}/profile")
async def get_patient_case(session_id: str):
    """Retrieve active patient profile from Redis state."""
    profile = await redis_manager.get_patient_profile(session_id)
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Session {session_id} not found in state store.",
        )
    return profile


@router.get("/{session_id}/history")
async def get_session_history(session_id: str):
    """Retrieve dialogue turns stored under session:{session_id}:history."""
    history = await redis_manager.get_dialogue_history(session_id)
    return {
        "session_id": session_id,
        "turns_count": len(history),
        "history": history,
    }
