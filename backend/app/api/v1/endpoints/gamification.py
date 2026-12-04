from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.core.dependencies import get_current_user, get_user_service
from app.models.user import User
from app.schemas.user import BadgeStatusItem, XPTransactionOut
from app.services.user_service import UserService
from app.utils.pagination import PaginatedResponse

router = APIRouter(prefix="/gamification", tags=["Gamification"])


@router.get("/badges", response_model=list[BadgeStatusItem], summary="List all badges and unlock status")
async def list_badges(
    user: Annotated[User, Depends(get_current_user)],
    user_service: Annotated[UserService, Depends(get_user_service)],
) -> list[BadgeStatusItem]:
    return await user_service.list_badges(user)


@router.get(
    "/xp-history",
    response_model=PaginatedResponse[XPTransactionOut],
    summary="Get immutable XP transaction ledger for current user",
)
async def list_xp_history(
    user: Annotated[User, Depends(get_current_user)],
    user_service: Annotated[UserService, Depends(get_user_service)],
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
) -> PaginatedResponse[XPTransactionOut]:
    return await user_service.list_xp_history(user, page=page, page_size=page_size)
