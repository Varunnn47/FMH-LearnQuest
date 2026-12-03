from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.core.dependencies import (
    get_current_user,
    get_learning_service,
    get_timezone_header,
)
from app.models.user import User
from app.schemas.learning import ResourceBookmarkResponse, ResourceOut
from app.services.learning_service import LearningService
from app.utils.pagination import PaginatedResponse

router = APIRouter(prefix="/resources", tags=["Resources"])


@router.get("", response_model=PaginatedResponse[ResourceOut], summary="List and filter learning resources")
async def list_resources(
    user: Annotated[User, Depends(get_current_user)],
    learning_service: Annotated[LearningService, Depends(get_learning_service)],
    rid: str | None = Query(default=None, description="Filter by roadmap slug"),
    ty: str | None = Query(default=None, description="Filter by resource type"),
    saved: bool = Query(default=False, description="Only return bookmarked resources"),
    q: str | None = Query(default=None, description="Search resource titles"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=100, ge=1, le=200),
) -> PaginatedResponse[ResourceOut]:
    return await learning_service.list_resources(
        user=user,
        roadmap_slug=rid,
        resource_type=ty,
        saved_only=saved,
        search=q,
        page=page,
        page_size=page_size,
    )


@router.get("/{slug}", response_model=ResourceOut, summary="Get single resource details")
async def get_resource(
    slug: str,
    user: Annotated[User, Depends(get_current_user)],
    learning_service: Annotated[LearningService, Depends(get_learning_service)],
) -> ResourceOut:
    return await learning_service.get_resource_detail(slug, user)


@router.post(
    "/{slug}/bookmark",
    response_model=ResourceBookmarkResponse,
    summary="Toggle bookmark on a learning resource",
)
async def toggle_resource_bookmark(
    slug: str,
    user: Annotated[User, Depends(get_current_user)],
    learning_service: Annotated[LearningService, Depends(get_learning_service)],
    tz_name: Annotated[str | None, Depends(get_timezone_header)],
) -> ResourceBookmarkResponse:
    return await learning_service.toggle_resource_bookmark(slug, user, tz_name)
