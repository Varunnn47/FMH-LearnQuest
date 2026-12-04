from typing import Annotated

from fastapi import APIRouter, Depends, status

from app.core.dependencies import (
    enforce_auth_rate_limit,
    get_auth_service,
    get_current_user,
    get_optional_user,
    get_supabase_provider,
    get_timezone_header,
)
from app.integrations.supabase import SupabaseAuthProvider
from app.models.user import User
from app.schemas.auth import (
    AuthSessionResponse,
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    LoginRequest,
    LogoutRequest,
    MeResponse,
    RefreshRequest,
    RegisterRequest,
    SupabaseExchangeRequest,
)
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post(
    "/register",
    response_model=AuthSessionResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(enforce_auth_rate_limit)],
    summary="Register a new learner account",
)
async def register(
    payload: RegisterRequest,
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
    tz_name: Annotated[str | None, Depends(get_timezone_header)],
) -> AuthSessionResponse:
    return await auth_service.register(payload, tz_name)


@router.post(
    "/login",
    response_model=AuthSessionResponse,
    dependencies=[Depends(enforce_auth_rate_limit)],
    summary="Authenticate with email and password",
)
async def login(
    payload: LoginRequest,
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
    tz_name: Annotated[str | None, Depends(get_timezone_header)],
) -> AuthSessionResponse:
    return await auth_service.login(payload, tz_name)


@router.post(
    "/demo",
    response_model=AuthSessionResponse,
    dependencies=[Depends(enforce_auth_rate_limit)],
    summary="Sign in to the seeded demo student account",
)
async def login_demo(
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
    tz_name: Annotated[str | None, Depends(get_timezone_header)],
) -> AuthSessionResponse:
    return await auth_service.login_demo(tz_name)


@router.post(
    "/refresh",
    response_model=AuthSessionResponse,
    dependencies=[Depends(enforce_auth_rate_limit)],
    summary="Rotate refresh token and issue a fresh token pair",
)
async def refresh(
    payload: RefreshRequest,
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
    tz_name: Annotated[str | None, Depends(get_timezone_header)],
) -> AuthSessionResponse:
    return await auth_service.refresh(payload.refresh_token, tz_name)


@router.post(
    "/logout",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Revoke active refresh token family",
)
async def logout(
    payload: LogoutRequest,
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
    user: Annotated[User | None, Depends(get_optional_user)],
) -> None:
    await auth_service.logout(payload.refresh_token, user=user)


@router.post(
    "/forgot-password",
    response_model=ForgotPasswordResponse,
    status_code=status.HTTP_202_ACCEPTED,
    dependencies=[Depends(enforce_auth_rate_limit)],
    summary="Request a password reset email",
)
async def forgot_password(
    payload: ForgotPasswordRequest,
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
) -> ForgotPasswordResponse:
    return await auth_service.forgot_password(payload.email)


@router.get(
    "/me",
    response_model=MeResponse,
    summary="Get current authenticated user and progress snapshot",
)
async def get_me(
    user: Annotated[User, Depends(get_current_user)],
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
    tz_name: Annotated[str | None, Depends(get_timezone_header)],
) -> MeResponse:
    return await auth_service.get_me(user, tz_name)


@router.post(
    "/supabase/exchange",
    response_model=AuthSessionResponse,
    dependencies=[Depends(enforce_auth_rate_limit)],
    summary="Exchange a verified Supabase JWT for a LearnQuest session",
)
async def exchange_supabase(
    payload: SupabaseExchangeRequest,
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
    provider: Annotated[SupabaseAuthProvider, Depends(get_supabase_provider)],
    tz_name: Annotated[str | None, Depends(get_timezone_header)],
) -> AuthSessionResponse:
    return await auth_service.exchange_external_token(
        provider=provider,
        external_token=payload.access_token,
        interest=payload.interest,
        tz_name=tz_name,
    )
