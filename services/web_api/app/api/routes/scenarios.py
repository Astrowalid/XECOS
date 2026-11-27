from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.models import ClinicalScenario
from app.db.session import get_db_session
from app.schemas.scenario import ScenarioOut

router = APIRouter(prefix="/api/v1/scenarios", tags=["Clinical Scenarios"])


@router.get("", response_model=list[ScenarioOut])
async def list_scenarios(db: AsyncSession = Depends(get_db_session)):
    """Return all available Moroccan ECOS clinical stations."""
    result = await db.scalars(select(ClinicalScenario).order_by(ClinicalScenario.id))
    return [ScenarioOut.model_validate(s) for s in result.all()]


@router.get("/{scenario_id}", response_model=ScenarioOut)
async def get_scenario(scenario_id: str, db: AsyncSession = Depends(get_db_session)):
    """Return details for a specific Moroccan ECOS clinical station."""
    scenario = await db.scalar(
        select(ClinicalScenario).where(ClinicalScenario.id == scenario_id)
    )
    if scenario is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Clinical scenario '{scenario_id}' not found.",
        )
    return ScenarioOut.model_validate(scenario)
