import uuid
from datetime import datetime

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database.base import utc_now
from app.models.gamification import UserStreak
from app.models.user import ExternalAuthAccount, RefreshToken, User, UserProfile


class UserRepository:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def get_by_id(self, user_id: uuid.UUID) -> User | None:
        stmt = (
            select(User)
            .where(User.id == user_id)
            .options(selectinload(User.profile), selectinload(User.streak))
        )
        return (await self.db.execute(stmt)).scalar_one_or_none()

    async def get_by_email(self, email: str) -> User | None:
        stmt = (
            select(User)
            .where(User.email == email.strip().lower())
            .options(selectinload(User.profile), selectinload(User.streak))
        )
        return (await self.db.execute(stmt)).scalar_one_or_none()

    async def create_user(
        self,
        *,
        email: str,
        password_hash: str | None,
        name: str,
        starting_roadmap_slug: str,
        bio: str = "",
        github_url: str = "",
        is_demo: bool = False,
        joined_at: datetime | None = None,
    ) -> User:
        ts = joined_at or utc_now()
        user = User(
            email=email.strip().lower(),
            password_hash=password_hash,
            is_demo=is_demo,
            joined_at=ts,
        )
        user.profile = UserProfile(
            name=name,
            bio=bio,
            starting_roadmap_slug=starting_roadmap_slug,
            github_url=github_url,
        )
        user.streak = UserStreak(
            current_streak=0,
            best_streak=0,
            last_activity_date=None,
            total_xp=0,
        )
        self.db.add(user)
        await self.db.flush()
        return user

    async def update_profile(
        self,
        profile: UserProfile,
        *,
        name: str,
        bio: str,
        starting_roadmap_slug: str,
        github_url: str,
    ) -> UserProfile:
        profile.name = name
        profile.bio = bio
        profile.starting_roadmap_slug = starting_roadmap_slug
        profile.github_url = github_url
        await self.db.flush()
        return profile

    async def update_last_roadmap(self, user_id: uuid.UUID, roadmap_slug: str | None) -> None:
        await self.db.execute(
            update(UserProfile)
            .where(UserProfile.user_id == user_id)
            .values(last_roadmap_slug=roadmap_slug, updated_at=utc_now())
        )

    async def create_refresh_token(
        self,
        *,
        user_id: uuid.UUID,
        token_hash: str,
        family_id: uuid.UUID,
        expires_at: datetime,
    ) -> RefreshToken:
        rt = RefreshToken(
            user_id=user_id,
            token_hash=token_hash,
            family_id=family_id,
            expires_at=expires_at,
        )
        self.db.add(rt)
        await self.db.flush()
        return rt

    async def get_refresh_token_by_hash(self, token_hash: str) -> RefreshToken | None:
        stmt = select(RefreshToken).where(RefreshToken.token_hash == token_hash).with_for_update()
        return (await self.db.execute(stmt)).scalar_one_or_none()

    async def revoke_refresh_token(
        self,
        token: RefreshToken,
        replaced_by_id: uuid.UUID | None = None,
    ) -> None:
        token.revoked_at = utc_now()
        if replaced_by_id is not None:
            token.replaced_by_id = replaced_by_id
        await self.db.flush()

    async def revoke_token_family(self, family_id: uuid.UUID) -> None:
        await self.db.execute(
            update(RefreshToken)
            .where(RefreshToken.family_id == family_id, RefreshToken.revoked_at.is_(None))
            .values(revoked_at=utc_now())
        )

    async def revoke_all_user_tokens(self, user_id: uuid.UUID) -> None:
        await self.db.execute(
            update(RefreshToken)
            .where(RefreshToken.user_id == user_id, RefreshToken.revoked_at.is_(None))
            .values(revoked_at=utc_now())
        )

    async def get_external_account(
        self, provider: str, subject: str
    ) -> ExternalAuthAccount | None:
        stmt = select(ExternalAuthAccount).where(
            ExternalAuthAccount.provider == provider,
            ExternalAuthAccount.provider_subject == subject,
        )
        return (await self.db.execute(stmt)).scalar_one_or_none()

    async def link_external_account(
        self,
        *,
        user_id: uuid.UUID,
        provider: str,
        subject: str,
        email: str | None,
        email_verified: bool,
    ) -> ExternalAuthAccount:
        acc = ExternalAuthAccount(
            user_id=user_id,
            provider=provider,
            provider_subject=subject,
            provider_email=email,
            email_verified=email_verified,
        )
        self.db.add(acc)
        await self.db.flush()
        return acc
