from datetime import datetime, timezone
import re
import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import get_optional_user, require_admin_role
from app.core.config import settings
from app.db.models import ClinicalScenario, User
from app.db.session import get_db_session
from app.schemas.case import (
    ActiveSessionItem,
    PatientProfile,
    PatientProfileResponse,
)
from app.schemas.ordonnance import OrdonnanceResponse, OrdonnanceSubmission
from app.state.redis_client import redis_manager
from app.state.task_queue import task_queue_manager

router = APIRouter(prefix="/api/v1/cases", tags=["Clinical Cases"])


def generate_session_id(user_id: str, scenario_id: str) -> str:
    """Generate collision-free isolated session ID: sess_{user_id}_{scenario_id}_{uuid6}."""
    safe_user = re.sub(r"[^a-zA-Z0-9_-]", "", user_id or "anon")[:24] or "anon"
    safe_scen = re.sub(r"[^a-zA-Z0-9_-]", "", scenario_id or "custom")[:24] or "custom"
    return f"sess_{safe_user}_{safe_scen}_{uuid.uuid4().hex[:6]}"


@router.post("/init", response_model=PatientProfileResponse, status_code=status.HTTP_201_CREATED)
async def init_patient_case(
    profile: PatientProfile,
    current_user: User | None = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db_session),
):
    """Initialize standardized patient profile in Redis state.

    Supports initializing from PostgreSQL scenario_id (M3) or inline patient fields (M1/M2).
    Stored under key: session:{session_id}:profile
    """
    scenario: ClinicalScenario | None = None
    if profile.scenario_id:
        scenario = await db.scalar(
            select(ClinicalScenario).where(ClinicalScenario.id == profile.scenario_id)
        )
        if scenario is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Clinical scenario '{profile.scenario_id}' not found.",
            )

    patient_name = profile.patient_name or (scenario.patient_name if scenario else None)
    patient_age = profile.patient_age if profile.patient_age is not None else (scenario.patient_age if scenario else None)
    chief_complaint = profile.chief_complaint or (scenario.chief_complaint if scenario else None)
    hidden_pathology = profile.hidden_pathology or (scenario.hidden_pathology if scenario else None)
    dialect = profile.dialect or (scenario.target_dialect if scenario else "darija")

    if not all([patient_name, patient_age is not None, chief_complaint, hidden_pathology]):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Provide either a valid scenario_id or all required patient profile fields.",
        )

    user_id = current_user.id if current_user else (profile.student_id or "anon")
    scenario_key = profile.scenario_id or "custom"
    session_id = (
        profile.session_id
        if profile.session_id and profile.session_id != "auto"
        else generate_session_id(user_id=user_id, scenario_id=scenario_key)
    )

    now_iso = datetime.now(timezone.utc).isoformat()
    profile_payload = {
        "session_id": session_id,
        "scenario_id": profile.scenario_id or "scen-custom",
        "scenario_title": scenario.title if scenario else f"{hidden_pathology} ({patient_name})",
        "patient_name": patient_name,
        "patient_age": patient_age,
        "chief_complaint": chief_complaint,
        "hidden_pathology": hidden_pathology,
        "dialect": dialect,
        "prompt_file": scenario.prompt_file if scenario else None,
        "active_conditions": (scenario.active_conditions if scenario and scenario.active_conditions else [hidden_pathology]),
        "user_id": current_user.id if current_user else None,
        "student_id": (current_user.student_id if current_user else None) or profile.student_id or "EXT-STUDENT",
        "student_name": (current_user.full_name if current_user else None) or profile.student_name or "Candidat ECOS",
        "status": "INTERROGATION",
        "last_active": now_iso,
        "handled_by": "unassigned",
    }

    try:
        await redis_manager.save_patient_profile(session_id, profile_payload)
        return PatientProfileResponse(session_id=session_id)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to persist patient case: {str(exc)}",
        )


@router.get("/active-sessions", response_model=list[ActiveSessionItem])
async def get_active_sessions(_admin: User = Depends(require_admin_role)):
    """Admin-only endpoint listing all active student consultations from Redis."""
    try:
        return await redis_manager.list_active_sessions()
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve active sessions: {str(exc)}",
        )


@router.post("/{session_id}/heartbeat", status_code=status.HTTP_204_NO_CONTENT)
async def heartbeat_session(session_id: str):
    """Refresh last_active timestamp so a live consultation stays visible on /admin."""
    profile = await redis_manager.get_patient_profile(session_id)
    if profile is not None:
        await redis_manager.update_patient_profile(
            session_id,
            {"last_active": datetime.now(timezone.utc).isoformat()},
        )


@router.post("/{session_id}/end", status_code=status.HTTP_204_NO_CONTENT)
async def end_session(session_id: str):
    """Mark a consultation as ENDED when the student leaves the simulation."""
    profile = await redis_manager.get_patient_profile(session_id)
    if profile is not None:
        await redis_manager.update_patient_profile(
            session_id,
            {
                "status": "ENDED",
                "last_active": datetime.now(timezone.utc).isoformat(),
            },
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


@router.get("/{session_id}/scorecard")
async def get_session_scorecard(session_id: str):
    """Retrieve evaluated ECOS scorecard from Redis, or PENDING_EVALUATION status."""
    scorecard = await redis_manager.get_scorecard(session_id)
    if scorecard is not None:
        return scorecard

    profile = await redis_manager.get_patient_profile(session_id)
    if profile is not None:
        return {
            "session_id": session_id,
            "status": "PENDING_EVALUATION",
            "message": "Évaluation DMP RAG en cours...",
        }

    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=f"Session {session_id} not found.",
    )


@router.post(
    "/{session_id}/ordonnance",
    response_model=OrdonnanceResponse,
    status_code=status.HTTP_202_ACCEPTED,
)
async def submit_case_ordonnance(
    session_id: str,
    ordonnance: OrdonnanceSubmission,
    current_user: User | None = Depends(get_optional_user),
):
    """Submit clinical prescription and working diagnosis for asynchronous ECOS evaluation.

    Dispatches job into RabbitMQ queue 'ordonnance_jobs' and returns non-blocking 202 Accepted.
    """
    effective_session_id = session_id or ordonnance.session_id
    try:
        # 1. Fetch dialogue history and patient profile from Redis
        history = await redis_manager.get_dialogue_history(effective_session_id)
        profile = await redis_manager.get_patient_profile(effective_session_id) or {}

        student_id = (
            (current_user.student_id if current_user and current_user.student_id else None)
            or ordonnance.student_id
            or profile.get("student_id")
            or "anonymous_student"
        )
        patient_name = profile.get("patient_name", "Hajja Fatima")
        scenario_id = profile.get("scenario_id", "scen-hta-fatima")
        hidden_pathology = profile.get("hidden_pathology", "Hypertension artérielle")
        active_conditions = profile.get("active_conditions") or [hidden_pathology]
        if not isinstance(active_conditions, list):
            active_conditions = [str(active_conditions)]

        # 2. Prepare asynchronous evaluation job payload matching Dev 3's evaluate_ecos_submission()
        submitted_at = datetime.now(timezone.utc).isoformat()
        job_payload = {
            "session_id": effective_session_id,
            "student_id": student_id,
            "patient_name": patient_name,
            "scenario_id": scenario_id,
            "working_diagnosis": ordonnance.working_diagnosis,
            "prescriptions": [p.model_dump() for p in ordonnance.prescriptions],
            "lifestyle_advice": ordonnance.lifestyle_advice,
            "transcript": history,
            "patient_context": {
                "patient_name": patient_name,
                "scenario_id": scenario_id,
                "true_condition": hidden_pathology,
                "active_conditions": active_conditions,
                "symptoms": profile.get("chief_complaint", ""),
                "has_ulcer": any("ulc" in str(c).lower() for c in active_conditions),
                "has_asthma": any("asthm" in str(c).lower() for c in active_conditions),
            },
            "submitted_at": submitted_at,
        }

        # 3. Publish to durable RabbitMQ queue
        await task_queue_manager.publish_job(settings.RABBITMQ_QUEUE, job_payload)

        # 4. Save ordonnance status into Redis state
        await redis_manager.update_patient_profile(
            effective_session_id,
            {
                "status": "ORDONNANCE_SUBMISSION",
                "submitted_at": submitted_at,
                "last_active": submitted_at,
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
async def submit_case_ordonnance_alt(
    ordonnance: OrdonnanceSubmission,
    current_user: User | None = Depends(get_optional_user),
):
    """Alternative endpoint for ordonnance submission without path param."""
    return await submit_case_ordonnance(ordonnance.session_id, ordonnance, current_user)
