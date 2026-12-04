import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import BadRequestError, NotFoundError
from app.models.user import User
from app.repositories.catalog_repo import CatalogRepository
from app.repositories.progress_repo import ProgressRepository
from app.repositories.user_repo import UserRepository
from app.schemas.user import (
    BadgeStatusItem,
    CompletedProjectSummary,
    ProfileDetailResponse,
    ProfileStats,
    ProgressSnapshot,
    PublicProfileResponse,
    UpdateProfileRequest,
    XPTransactionOut,
)
from app.services.gamification_service import GamificationService
from app.utils.gamification import current_local_date, effective_streak
from app.utils.pagination import PaginatedResponse, build_pagination_meta


class UserService:
    """Handles user profile retrieval, updates, progress reset, and XP/badge history."""

    def __init__(
        self,
        db: AsyncSession,
        user_repo: UserRepository,
        catalog_repo: CatalogRepository,
        progress_repo: ProgressRepository,
        gamification: GamificationService,
    ) -> None:
        self.db = db
        self.user_repo = user_repo
        self.catalog_repo = catalog_repo
        self.progress_repo = progress_repo
        self.gamification = gamification

    async def get_profile_detail(self, user: User, tz_name: str | None) -> ProfileDetailResponse:
        local_date = current_local_date(tz_name)
        bundle = await self.progress_repo.load_bundle(user.id)
        snapshot = self.gamification.build_progress_snapshot(user, bundle, local_date)
        badges = await self.gamification.build_badge_items(bundle)

        projects = await self.catalog_repo.list_projects()
        completed_projects = [
            CompletedProjectSummary(
                slug=p.slug,
                roadmap_slug=r.slug,
                roadmap_short=r.short_name,
                stage_order=p.stage_order,
                title=p.title,
                difficulty=p.difficulty,
                repo_url=bundle.project_progress[p.slug][1],
            )
            for p, r, _s in projects
            if p.slug in bundle.project_progress and bundle.project_progress[p.slug][0] == "done"
        ]

        return ProfileDetailResponse(
            user=self.gamification.build_user_summary(user),
            progress=snapshot,
            stats=ProfileStats(
                level=snapshot.level.level,
                level_title=snapshot.level.title,
                total_xp=snapshot.xp,
                current_streak=effective_streak(
                    bundle.streak_row.current_streak,
                    bundle.streak_row.last_activity_date,
                    local_date,
                ),
                best_streak=bundle.streak_row.best_streak,
                milestones_done=len(bundle.completed_milestone_keys),
                projects_done=len(completed_projects),
                daily_challenges_done=sum(
                    1 for k in bundle.completed_challenge_keys if k.startswith("d-")
                ),
                weekly_challenges_done=sum(
                    1 for k in bundle.completed_challenge_keys if k.startswith("w-")
                ),
            ),
            badges=badges,
            completed_projects=completed_projects,
        )

    async def update_profile(
        self, user: User, req: UpdateProfileRequest, tz_name: str | None
    ) -> ProfileDetailResponse:
        if not await self.catalog_repo.roadmap_exists(req.interest):
            raise BadRequestError("Selected starting roadmap does not exist.", field="interest")
        if user.profile is None:
            raise BadRequestError("User profile is missing.")

        await self.user_repo.update_profile(
            user.profile,
            name=req.name,
            bio=req.bio,
            starting_roadmap_slug=req.interest,
            github_url=req.gh,
        )
        await self.db.commit()
        refreshed = await self.user_repo.get_by_id(user.id)
        return await self.get_profile_detail(refreshed or user, tz_name)

    async def reset_progress(self, user: User, tz_name: str | None) -> ProgressSnapshot:
        await self.progress_repo.reset_user_progress(user.id)
        await self.user_repo.update_last_roadmap(user.id, None)
        if user.profile:
            user.profile.last_roadmap_slug = None
        await self.db.commit()

        local_date = current_local_date(tz_name)
        bundle = await self.progress_repo.load_bundle(user.id)
        return self.gamification.build_progress_snapshot(user, bundle, local_date)

    async def get_public_profile(self, target_user_id: uuid.UUID) -> PublicProfileResponse:
        target = await self.user_repo.get_by_id(target_user_id)
        if target is None or not target.is_active:
            raise NotFoundError("Learner profile not found.")
        bundle = await self.progress_repo.load_bundle(target.id)
        badges = await self.gamification.build_badge_items(bundle)
        projects = await self.catalog_repo.list_projects()
        completed_projects = [
            CompletedProjectSummary(
                slug=p.slug,
                roadmap_slug=r.slug,
                roadmap_short=r.short_name,
                stage_order=p.stage_order,
                title=p.title,
                difficulty=p.difficulty,
                repo_url=bundle.project_progress[p.slug][1],
            )
            for p, r, _s in projects
            if p.slug in bundle.project_progress and bundle.project_progress[p.slug][0] == "done"
        ]
        profile = target.profile
        return PublicProfileResponse(
            id=target.id,
            name=profile.name if profile else "Learner",
            bio=profile.bio if profile else "",
            interest=profile.starting_roadmap_slug if profile else "web",
            gh=profile.github_url if profile else "",
            joined_at=target.joined_at,
            level=self.gamification.build_level_summary(bundle.streak_row.total_xp),
            total_xp=bundle.streak_row.total_xp,
            milestones_done=len(bundle.completed_milestone_keys),
            projects_done=len(completed_projects),
            badges=[b for b in badges if b.unlocked],
            completed_projects=completed_projects,
        )

    async def list_badges(self, user: User) -> list[BadgeStatusItem]:
        bundle = await self.progress_repo.load_bundle(user.id)
        return await self.gamification.build_badge_items(bundle)

    async def list_xp_history(
        self, user: User, page: int, page_size: int
    ) -> PaginatedResponse[XPTransactionOut]:
        offset = (page - 1) * page_size
        rows, total = await self.progress_repo.list_xp_transactions(
            user.id, limit=page_size, offset=offset
        )
        return PaginatedResponse(
            items=[XPTransactionOut.model_validate(r) for r in rows],
            meta=build_pagination_meta(page, page_size, total),
        )
