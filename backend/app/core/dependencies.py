import uuid
from typing import Annotated

from fastapi import Depends, Header, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.exceptions import ForbiddenError, UnauthorizedError
from app.core.security import auth_rate_limiter, decode_access_token
from app.database.session import get_db_session
from app.integrations.supabase import SupabaseAuthProvider
from app.models.user import User
from app.repositories.catalog_repo import CatalogRepository
from app.repositories.progress_repo import ProgressRepository
from app.repositories.user_repo import UserRepository
from app.services.auth_service import AuthService
from app.services.gamification_service import GamificationService
from app.services.learning_service import LearningService
from app.services.user_service import UserService

bearer_scheme = HTTPBearer(auto_error=False)


def get_timezone_header(
    x_timezone: Annotated[str | None, Header(alias="X-Timezone")] = None,
) -> str | None:
    return x_timezone


def enforce_auth_rate_limit(
    request: Request,
    settings: Annotated[Settings, Depends(get_settings)],
) -> None:
    client_host = request.client.host if request.client else "unknown"
    key = f"auth:{client_host}:{request.url.path}"
    auth_rate_limiter.check(
        key,
        max_requests=settings.auth_rate_limit_requests,
        window_seconds=settings.auth_rate_limit_window_seconds,
    )


def get_user_repo(db: Annotated[AsyncSession, Depends(get_db_session)]) -> UserRepository:
    return UserRepository(db)


def get_catalog_repo(db: Annotated[AsyncSession, Depends(get_db_session)]) -> CatalogRepository:
    return CatalogRepository(db)


def get_progress_repo(db: Annotated[AsyncSession, Depends(get_db_session)]) -> ProgressRepository:
    return ProgressRepository(db)


def get_gamification_service(
    progress_repo: Annotated[ProgressRepository, Depends(get_progress_repo)],
    catalog_repo: Annotated[CatalogRepository, Depends(get_catalog_repo)],
) -> GamificationService:
    return GamificationService(progress_repo=progress_repo, catalog_repo=catalog_repo)


def get_auth_service(
    db: Annotated[AsyncSession, Depends(get_db_session)],
    settings: Annotated[Settings, Depends(get_settings)],
    user_repo: Annotated[UserRepository, Depends(get_user_repo)],
    catalog_repo: Annotated[CatalogRepository, Depends(get_catalog_repo)],
    progress_repo: Annotated[ProgressRepository, Depends(get_progress_repo)],
    gamification: Annotated[GamificationService, Depends(get_gamification_service)],
) -> AuthService:
    return AuthService(
        db=db,
        settings=settings,
        user_repo=user_repo,
        catalog_repo=catalog_repo,
        progress_repo=progress_repo,
        gamification=gamification,
    )


def get_learning_service(
    db: Annotated[AsyncSession, Depends(get_db_session)],
    user_repo: Annotated[UserRepository, Depends(get_user_repo)],
    catalog_repo: Annotated[CatalogRepository, Depends(get_catalog_repo)],
    progress_repo: Annotated[ProgressRepository, Depends(get_progress_repo)],
    gamification: Annotated[GamificationService, Depends(get_gamification_service)],
) -> LearningService:
    return LearningService(
        db=db,
        user_repo=user_repo,
        catalog_repo=catalog_repo,
        progress_repo=progress_repo,
        gamification=gamification,
    )


def get_user_service(
    db: Annotated[AsyncSession, Depends(get_db_session)],
    user_repo: Annotated[UserRepository, Depends(get_user_repo)],
    catalog_repo: Annotated[CatalogRepository, Depends(get_catalog_repo)],
    progress_repo: Annotated[ProgressRepository, Depends(get_progress_repo)],
    gamification: Annotated[GamificationService, Depends(get_gamification_service)],
) -> UserService:
    return UserService(
        db=db,
        user_repo=user_repo,
        catalog_repo=catalog_repo,
        progress_repo=progress_repo,
        gamification=gamification,
    )


def get_supabase_provider(
    settings: Annotated[Settings, Depends(get_settings)],
) -> SupabaseAuthProvider:
    return SupabaseAuthProvider(settings)


async def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
    settings: Annotated[Settings, Depends(get_settings)],
    user_repo: Annotated[UserRepository, Depends(get_user_repo)],
) -> User:
    if credentials is None or not credentials.credentials:
        raise UnauthorizedError("Authentication required.")
    payload = decode_access_token(credentials.credentials, settings)
    try:
        user_id = uuid.UUID(str(payload["sub"]))
    except (ValueError, KeyError) as exc:
        raise UnauthorizedError("Invalid authentication subject.") from exc

    user = await user_repo.get_by_id(user_id)
    if user is None or not user.is_active:
        raise UnauthorizedError("User account is unavailable.")
    return user


async def get_optional_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
    settings: Annotated[Settings, Depends(get_settings)],
    user_repo: Annotated[UserRepository, Depends(get_user_repo)],
) -> User | None:
    if credentials is None or not credentials.credentials:
        return None
    payload = decode_access_token(credentials.credentials, settings)
    try:
        user_id = uuid.UUID(str(payload["sub"]))
    except (ValueError, KeyError):
        return None
    user = await user_repo.get_by_id(user_id)
    if user is None or not user.is_active:
        return None
    return user


async def require_admin(
    user: Annotated[User, Depends(get_current_user)],
) -> User:
    if user.role != "admin":
        raise ForbiddenError("Administrator privileges required to modify global content.")
    return user
