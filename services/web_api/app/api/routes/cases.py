from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, status
from app.core.config import settings
from app.schemas.case import PatientProfile, PatientProfileResponse
from app.schemas.ordonnance import OrdonnanceResponse, OrdonnanceSubmission
from app.state.redis_client import redis_manager
from app.state.task_queue import task_queue_manager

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


@router.post(
    "/{session_id}/ordonnance",
    response_model=OrdonnanceResponse,
    status_code=status.HTTP_202_ACCEPTED,
)
async def submit_case_ordonnance(session_id: str, ordonnance: OrdonnanceSubmission):
    """Submit clinical prescription and working diagnosis for asynchronous ECOS evaluation.

    Dispatches job into RabbitMQ queue 'ordonnance_jobs' and returns non-blocking 202 Accepted.
    """
    effective_session_id = session_id or ordonnance.session_id
    try:
        # 1. Fetch dialogue history from Redis
        history = await redis_manager.get_dialogue_history(effective_session_id)

        # 2. Prepare asynchronous evaluation job payload
        job_payload = {
            "session_id": effective_session_id,
            "working_diagnosis": ordonnance.working_diagnosis,
            "prescriptions": [p.model_dump() for p in ordonnance.prescriptions],
            "lifestyle_advice": ordonnance.lifestyle_advice,
            "student_id": ordonnance.student_id,
            "transcript": history,
            "submitted_at": datetime.now(timezone.utc).isoformat(),
        }

        # 3. Publish to durable RabbitMQ queue
        await task_queue_manager.publish_job(settings.RABBITMQ_QUEUE, job_payload)

        # 4. Save ordonnance status into Redis state
        await redis_manager.update_patient_profile(
            effective_session_id,
            {
                "status": "ORDONNANCE_SUBMISSION",
                "submitted_at": job_payload["submitted_at"],
            },
        )

        return OrdonnanceResponse(
            status="PENDING_EVALUATION",
            session_id=effective_session_id,
            message="Ordonnance queued successfully for asynchronous ECOS evaluation.",
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to queue ordonnance for evaluation: {str(exc)}",
        )


@router.post(
    "/ordonnance",
    response_model=OrdonnanceResponse,
    status_code=status.HTTP_202_ACCEPTED,
)
async def submit_case_ordonnance_alt(ordonnance: OrdonnanceSubmission):
    """Alternative endpoint for ordonnance submission without path param."""
    return await submit_case_ordonnance(ordonnance.session_id, ordonnance)

