"""Solar track — Bayelsa Solar Calculator endpoint.

POST /api/v1/solar/calculate
  Accepts daily energy consumption (kWh) and optional autonomy days, then uses
  Bayelsa-specific peak sun hour data to calculate the required solar panel
  capacity and battery bank size.  The result is persisted in
  ``solar_calculations`` so students can review their sizing history.
"""

import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app import models, schemas
from app.auth import get_current_user
from app.database import get_db
from app.ai_service import calculate_solar_requirements

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/solar", tags=["Solar"])


@router.post(
    "/calculate",
    response_model=schemas.SolarCalculationOut,
    status_code=status.HTTP_201_CREATED,
    summary="Calculate solar panel and battery requirements for Bayelsa",
)
def solar_calculate(
    body: schemas.SolarCalculationRequest,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Calculate the solar panel and battery bank required for a given daily energy load.

    Uses Bayelsa-specific monthly average peak sun hours (3.6–5.5 h/day) sourced
    from NASA POWER data for the Niger Delta region.

    - **daily_kwh**: Daily energy consumption in kilowatt-hours.
    - **autonomy_days**: Number of overcast/cloudy days the battery must cover (default 1).

    Returns panel count (× 400 Wp), battery count (× 2.4 kWh), and a plain-English summary.
    """
    if body.daily_kwh <= 0:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="daily_kwh must be greater than zero.",
        )
    if body.autonomy_days <= 0:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="autonomy_days must be greater than zero.",
        )

    try:
        result = calculate_solar_requirements(body.daily_kwh, body.autonomy_days)
    except Exception as exc:
        logger.error("Unexpected error in calculate_solar_requirements: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Solar calculation service is temporarily unavailable. Please try again shortly.",
        ) from exc

    calc = models.SolarCalculation(
        user_id=current_user.id,
        daily_kwh=body.daily_kwh,
        autonomy_days=body.autonomy_days,
        panel_watts=result["panel_watts"],
        panel_count=result["panel_count"],
        battery_kwh=result["battery_kwh"],
        battery_count=result["battery_count"],
        peak_sun_hours=result["peak_sun_hours"],
        ai_summary=result["ai_summary"],
    )
    db.add(calc)
    db.commit()
    db.refresh(calc)

    return calc


@router.get(
    "/history",
    response_model=list[schemas.SolarCalculationOut],
    summary="Get the current user's solar calculation history",
)
def solar_history(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
    limit: Optional[int] = 20,
):
    """Return the student's past solar calculations, most recent first."""
    return (
        db.query(models.SolarCalculation)
        .filter(models.SolarCalculation.user_id == current_user.id)
        .order_by(models.SolarCalculation.created_at.desc())
        .limit(limit)
        .all()
    )
