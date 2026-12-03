from typing import Annotated

from fastapi import APIRouter, Depends

from app.core.dependencies import (
    get_current_user,
    get_learning_service,
    get_timezone_header,
)
from app.models.user import User
from app.schemas.learning import (
    ChallengeCompleteRequest,
    ChallengeCompleteResponse,
    ChallengesOverviewResponse,
)
from app.services.learning_service import LearningService

router = APIRouter(prefix="/challenges", tags=["Challenges"])


@router.get("", response_model=ChallengesOverviewResponse, summary="Get active daily and weekly challenges")
async def get_challenges(
    user: Annotated[User, Depends(get_current_user)],
    learning_service: Annotated[LearningService, Depends(get_learning_service)],
    tz_name: Annotated[str | None, Depends(get_timezone_header)],
) -> ChallengesOverviewResponse:
    return await learning_service.get_challenges_overview(user, tz_name)


@router.post(
    "/complete",
    response_model=ChallengeCompleteResponse,
    summary="Complete the active daily or weekly challenge",
)
async def complete_challenge(
    payload: ChallengeCompleteRequest,
    user: Annotated[User, Depends(get_current_user)],
    learning_service: Annotated[LearningService, Depends(get_learning_service)],
    tz_name: Annotated[str | None, Depends(get_timezone_header)],
) -> ChallengeCompleteResponse:
    return await learning_service.complete_challenge(payload.period_key, user, tz_name)
