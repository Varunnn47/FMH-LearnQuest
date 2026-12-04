import uuid
from datetime import timedelta

from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.core.exceptions import BadRequestError, ConflictError, UnauthorizedError
from app.core.security import (
    create_access_token,
    generate_refresh_token,
    hash_password,
    hash_token,
    verify_password,
)
from app.database.base import utc_now
from app.integrations.supabase import ExternalAuthProvider
from app.models.user import User
from app.repositories.catalog_repo import CatalogRepository
from app.repositories.progress_repo import ProgressRepository
from app.repositories.user_repo import UserRepository
from app.schemas.auth import (
    AuthSessionResponse,
    ForgotPasswordResponse,
    LoginRequest,
    MeResponse,
    RegisterRequest,
    TokenPair,
)
from app.services.gamification_service import GamificationService
from app.utils.gamification import current_local_date


class AuthService:
    """Handles registration, login, demo provisioning, token rotation, logout, and external auth exchange."""

    def __init__(
        self,
        db: AsyncSession,
        settings: Settings,
        user_repo: UserRepository,
        catalog_repo: CatalogRepository,
        progress_repo: ProgressRepository,
        gamification: GamificationService,
    ) -> None:
        self.db = db
        self.settings = settings
        self.user_repo = user_repo
        self.catalog_repo = catalog_repo
        self.progress_repo = progress_repo
        self.gamification = gamification

    async def _issue_session(self, user: User, tz_name: str | None) -> AuthSessionResponse:
        access_token, expires_in = create_access_token(user.id, user.role, self.settings)
        raw_refresh, refresh_hash = generate_refresh_token()
        expires_at = utc_now() + timedelta(days=self.settings.refresh_token_expire_days)
        await self.user_repo.create_refresh_token(
            user_id=user.id,
            token_hash=refresh_hash,
            family_id=uuid.uuid4(),
            expires_at=expires_at,
        )
        bundle = await self.progress_repo.load_bundle(user.id)
        today_date = current_local_date(tz_name)
        await self.db.commit()
        return AuthSessionResponse(
            tokens=TokenPair(
                access_token=access_token,
                refresh_token=raw_refresh,
                expires_in=expires_in,
            ),
            user=self.gamification.build_user_summary(user),
            progress=self.gamification.build_progress_snapshot(user, bundle, today_date),
        )

    async def register(self, req: RegisterRequest, tz_name: str | None) -> AuthSessionResponse:
        existing = await self.user_repo.get_by_email(req.email)
        if existing is not None:
            raise ConflictError(
                "An account with this email already exists. Log in instead.",
                field="email",
            )
        if not await self.catalog_repo.roadmap_exists(req.interest):
            raise BadRequestError("Selected starting roadmap does not exist.", field="interest")

        try:
            user = await self.user_repo.create_user(
                email=req.email,
                password_hash=hash_password(req.password),
                name=req.name,
                starting_roadmap_slug=req.interest,
            )
        except IntegrityError:
            await self.db.rollback()
            if await self.user_repo.get_by_email(req.email) is not None:
                raise ConflictError(
                    "An account with this email already exists. Log in instead.",
                    field="email",
                ) from None
            raise
        return await self._issue_session(user, tz_name)

    async def login(self, req: LoginRequest, tz_name: str | None) -> AuthSessionResponse:
        user = await self.user_repo.get_by_email(req.email)
        if user is None or not user.password_hash or not verify_password(req.password, user.password_hash):
            raise UnauthorizedError(
                "Email or password is incorrect. Check both and try again.",
                field="password",
            )
        if not user.is_active:
            raise UnauthorizedError("This account is disabled.")
        return await self._issue_session(user, tz_name)

    async def login_demo(self, tz_name: str | None) -> AuthSessionResponse:
        demo_email = "demo@learnquest.app"
        user = await self.user_repo.get_by_email(demo_email)
        if user is None:
            from scripts.seed import seed_demo_user

            await seed_demo_user(self.db, tz_name=tz_name)
            user = await self.user_repo.get_by_email(demo_email)
        if user is None:
            raise BadRequestError("Demo user could not be initialized.")
        return await self._issue_session(user, tz_name)

    async def refresh(self, raw_refresh_token: str, tz_name: str | None) -> AuthSessionResponse:
        token_hash = hash_token(raw_refresh_token)
        stored = await self.user_repo.get_refresh_token_by_hash(token_hash)
        if stored is None:
            raise UnauthorizedError("Invalid refresh token.")

        if stored.revoked_at is not None:
            # Refresh token reuse detected -> revoke entire family
            await self.user_repo.revoke_token_family(stored.family_id)
            await self.db.commit()
            raise UnauthorizedError("Refresh token has already been used or revoked.")

        if stored.expires_at <= utc_now():
            await self.user_repo.revoke_refresh_token(stored)
            await self.db.commit()
            raise UnauthorizedError("Refresh token has expired. Please log in again.")

        user = await self.user_repo.get_by_id(stored.user_id)
        if user is None or not user.is_active:
            await self.user_repo.revoke_token_family(stored.family_id)
            await self.db.commit()
            raise UnauthorizedError("User account is unavailable.")

        new_raw_refresh, new_hash = generate_refresh_token()
        new_expires = utc_now() + timedelta(days=self.settings.refresh_token_expire_days)
        new_rt = await self.user_repo.create_refresh_token(
            user_id=user.id,
            token_hash=new_hash,
            family_id=stored.family_id,
            expires_at=new_expires,
        )
        await self.user_repo.revoke_refresh_token(stored, replaced_by_id=new_rt.id)

        access_token, expires_in = create_access_token(user.id, user.role, self.settings)
        bundle = await self.progress_repo.load_bundle(user.id)
        today_date = current_local_date(tz_name)
        await self.db.commit()

        return AuthSessionResponse(
            tokens=TokenPair(
                access_token=access_token,
                refresh_token=new_raw_refresh,
                expires_in=expires_in,
            ),
            user=self.gamification.build_user_summary(user),
            progress=self.gamification.build_progress_snapshot(user, bundle, today_date),
        )

    async def logout(self, raw_refresh_token: str | None, user: User | None = None) -> None:
        if raw_refresh_token:
            stored = await self.user_repo.get_refresh_token_by_hash(hash_token(raw_refresh_token))
            if stored is not None:
                await self.user_repo.revoke_token_family(stored.family_id)
        elif user is not None:
            await self.user_repo.revoke_all_user_tokens(user.id)
        await self.db.commit()

    async def forgot_password(self, email: str) -> ForgotPasswordResponse:
        # Uniform response avoids user enumeration; ready for email dispatch integration.
        return ForgotPasswordResponse(
            message="Password reset email delivery is not configured yet."
        )

    async def get_me(self, user: User, tz_name: str | None) -> MeResponse:
        bundle = await self.progress_repo.load_bundle(user.id)
        today_date = current_local_date(tz_name)
        return MeResponse(
            user=self.gamification.build_user_summary(user),
            progress=self.gamification.build_progress_snapshot(user, bundle, today_date),
        )

    async def exchange_external_token(
        self,
        *,
        provider: ExternalAuthProvider,
        external_token: str,
        interest: str,
        tz_name: str | None,
    ) -> AuthSessionResponse:
        identity = provider.verify_access_token(external_token)
        linked = await self.user_repo.get_external_account(identity.provider, identity.subject)
        user: User | None = None
        if linked is not None:
            user = await self.user_repo.get_by_id(linked.user_id)
        else:
            if identity.email and identity.email_verified:
                user = await self.user_repo.get_by_email(identity.email)
            if user is None:
                if not identity.email:
                    raise UnauthorizedError("External identity did not provide a usable email.")
                roadmap_slug = interest if await self.catalog_repo.roadmap_exists(interest) else "web"
                display_name = identity.name or identity.email.split("@")[0]
                user = await self.user_repo.create_user(
                    email=identity.email,
                    password_hash=None,
                    name=display_name[:120],
                    starting_roadmap_slug=roadmap_slug,
                )
            await self.user_repo.link_external_account(
                user_id=user.id,
                provider=identity.provider,
                subject=identity.subject,
                email=identity.email,
                email_verified=identity.email_verified,
            )

        if user is None or not user.is_active:
            raise UnauthorizedError("User account is unavailable.")
        return await self._issue_session(user, tz_name)
