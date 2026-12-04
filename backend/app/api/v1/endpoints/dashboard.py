from typing import Annotated

from fastapi import APIRouter, Depends

from app.core.dependencies import (
    get_current_user,
    get_learning_service,
    get_timezone_header,
)
from app.models.user import User
from app.schemas.learning import DashboardResponse
from app.services.learning_service import LearningService

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("", response_model=DashboardResponse, summary="Get aggregated learner dashboard data")
async def get_dashboard(
    user: Annotated[User, Depends(get_current_user)],
    learning_service: Annotated[LearningService, Depends(get_learning_service)],
    tz_name: Annotated[str | None, Depends(get_timezone_header)],
) -> DashboardResponse:
    return await learning_service.get_dashboard(user, tz_name)
