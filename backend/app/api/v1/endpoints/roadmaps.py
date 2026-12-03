from typing import Annotated

from fastapi import APIRouter, Depends, status

from app.core.dependencies import (
    get_current_user,
    get_learning_service,
    get_optional_user,
    get_timezone_header,
    require_admin,
)
from app.models.user import User
from app.schemas.learning import (
    MilestoneToggleResponse,
    RoadmapDetailOut,
    RoadmapSummaryOut,
    RoadmapVisitResponse,
    UpcomingRoadmapOut,
    VoteToggleResponse,
)
from app.services.learning_service import LearningService

router = APIRouter(prefix="/roadmaps", tags=["Roadmaps"])


@router.get("", response_model=list[RoadmapSummaryOut], summary="List published roadmaps")
async def list_roadmaps(
    learning_service: Annotated[LearningService, Depends(get_learning_service)],
    user: Annotated[User | None, Depends(get_optional_user)],
) -> list[RoadmapSummaryOut]:
    return await learning_service.list_roadmaps(user)


@router.get("/upcoming", response_model=list[UpcomingRoadmapOut], summary="List upcoming roadmaps and vote counts")
async def list_upcoming_roadmaps(
    learning_service: Annotated[LearningService, Depends(get_learning_service)],
    user: Annotated[User | None, Depends(get_optional_user)],
) -> list[UpcomingRoadmapOut]:
    return await learning_service.list_upcoming_roadmaps(user)


@router.post(
    "/upcoming/{slug}/vote",
    response_model=VoteToggleResponse,
    summary="Toggle vote for an upcoming roadmap",
)
async def toggle_upcoming_vote(
    slug: str,
    user: Annotated[User, Depends(get_current_user)],
    learning_service: Annotated[LearningService, Depends(get_learning_service)],
    tz_name: Annotated[str | None, Depends(get_timezone_header)],
) -> VoteToggleResponse:
    return await learning_service.toggle_upcoming_vote(slug, user, tz_name)


@router.post(
    "",
    status_code=status.HTTP_501_NOT_IMPLEMENTED,
    dependencies=[Depends(require_admin)],
    summary="Admin-only global roadmap creation guard",
)
async def create_roadmap_admin_only() -> dict[str, str]:
    return {"message": "Global roadmaps are managed via versioned curriculum migrations."}


@router.get("/{slug}", response_model=RoadmapDetailOut, summary="Get full roadmap stages, milestones, resources, and projects")
async def get_roadmap(
    slug: str,
    learning_service: Annotated[LearningService, Depends(get_learning_service)],
    user: Annotated[User | None, Depends(get_optional_user)],
) -> RoadmapDetailOut:
    return await learning_service.get_roadmap_detail(slug, user)


@router.post(
    "/{slug}/visit",
    response_model=RoadmapVisitResponse,
    summary="Record roadmap enrollment/visit and update last visited roadmap",
)
async def visit_roadmap(
    slug: str,
    user: Annotated[User, Depends(get_current_user)],
    learning_service: Annotated[LearningService, Depends(get_learning_service)],
    tz_name: Annotated[str | None, Depends(get_timezone_header)],
) -> RoadmapVisitResponse:
    return await learning_service.visit_roadmap(slug, user, tz_name)


@router.post(
    "/{slug}/stages/{stage_order}/milestones/{milestone_order}/toggle",
    response_model=MilestoneToggleResponse,
    summary="Toggle a roadmap milestone and update stage clear, XP, streak, and badges",
)
async def toggle_milestone(
    slug: str,
    stage_order: int,
    milestone_order: int,
    user: Annotated[User, Depends(get_current_user)],
    learning_service: Annotated[LearningService, Depends(get_learning_service)],
    tz_name: Annotated[str | None, Depends(get_timezone_header)],
) -> MilestoneToggleResponse:
    return await learning_service.toggle_milestone(
        slug=slug,
        stage_order=stage_order,
        milestone_order=milestone_order,
        user=user,
        tz_name=tz_name,
    )
