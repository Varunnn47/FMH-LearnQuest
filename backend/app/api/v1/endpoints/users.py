import uuid
from typing import Annotated

from fastapi import APIRouter, Depends

from app.core.dependencies import (
    get_current_user,
    get_timezone_header,
    get_user_service,
)
from app.models.user import User
from app.schemas.user import (
    ProfileDetailResponse,
    ProgressSnapshot,
    PublicProfileResponse,
    UpdateProfileRequest,
)
from app.services.user_service import UserService

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/me/profile", response_model=ProfileDetailResponse, summary="Get private profile and stats")
async def get_my_profile(
    user: Annotated[User, Depends(get_current_user)],
    user_service: Annotated[UserService, Depends(get_user_service)],
    tz_name: Annotated[str | None, Depends(get_timezone_header)],
) -> ProfileDetailResponse:
    return await user_service.get_profile_detail(user, tz_name)


@router.patch("/me/profile", response_model=ProfileDetailResponse, summary="Update own profile")
async def update_my_profile(
    payload: UpdateProfileRequest,
    user: Annotated[User, Depends(get_current_user)],
    user_service: Annotated[UserService, Depends(get_user_service)],
    tz_name: Annotated[str | None, Depends(get_timezone_header)],
) -> ProfileDetailResponse:
    return await user_service.update_profile(user, payload, tz_name)


@router.post(
    "/me/reset-progress",
    response_model=ProgressSnapshot,
    summary="Reset all learning progress, XP, streaks, and badges for current user",
)
async def reset_my_progress(
    user: Annotated[User, Depends(get_current_user)],
    user_service: Annotated[UserService, Depends(get_user_service)],
    tz_name: Annotated[str | None, Depends(get_timezone_header)],
) -> ProgressSnapshot:
    return await user_service.reset_progress(user, tz_name)


@router.get(
    "/{user_id}/public-profile",
    response_model=PublicProfileResponse,
    summary="View another learner's public profile (excludes private email and logs)",
)
async def get_public_profile(
    user_id: uuid.UUID,
    user_service: Annotated[UserService, Depends(get_user_service)],
) -> PublicProfileResponse:
    return await user_service.get_public_profile(user_id)
