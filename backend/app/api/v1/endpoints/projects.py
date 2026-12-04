from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Query

from app.core.dependencies import (
    get_current_user,
    get_learning_service,
    get_timezone_header,
)
from app.models.user import User
from app.schemas.learning import (
    ProjectOut,
    ProjectProgressUpdateRequest,
    ProjectProgressUpdateResponse,
)
from app.services.learning_service import LearningService
from app.utils.pagination import PaginatedResponse

router = APIRouter(prefix="/projects", tags=["Projects"])


@router.get("", response_model=PaginatedResponse[ProjectOut], summary="List and filter projects")
async def list_projects(
    user: Annotated[User, Depends(get_current_user)],
    learning_service: Annotated[LearningService, Depends(get_learning_service)],
    rid: str | None = Query(default=None, description="Filter by roadmap slug"),
    diff: str | None = Query(default=None, description="Filter by difficulty"),
    status: str | None = Query(default=None, description="Filter by status (todo, progress, done)"),
    q: str | None = Query(default=None, description="Search title, description, or skills"),
    sort: Literal["roadmap", "difficulty", "title"] = Query(default="roadmap"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
) -> PaginatedResponse[ProjectOut]:
    return await learning_service.list_projects(
        user=user,
        roadmap_slug=rid,
        difficulty=diff,
        status_filter=status,
        search=q,
        page=page,
        page_size=page_size,
        sort=sort,
    )


@router.get("/{slug}", response_model=ProjectOut, summary="Get project details")
async def get_project(
    slug: str,
    user: Annotated[User, Depends(get_current_user)],
    learning_service: Annotated[LearningService, Depends(get_learning_service)],
) -> ProjectOut:
    return await learning_service.get_project_detail(slug, user)


@router.patch(
    "/{slug}/progress",
    response_model=ProjectProgressUpdateResponse,
    summary="Update project status or optional repository link",
)
async def update_project_progress(
    slug: str,
    payload: ProjectProgressUpdateRequest,
    user: Annotated[User, Depends(get_current_user)],
    learning_service: Annotated[LearningService, Depends(get_learning_service)],
    tz_name: Annotated[str | None, Depends(get_timezone_header)],
) -> ProjectProgressUpdateResponse:
    return await learning_service.update_project_progress(
        slug=slug,
        req=payload,
        user=user,
        tz_name=tz_name,
    )
