import uuid
from datetime import date, timedelta

from app.models.catalog import Badge
from app.models.gamification import UserStreak
from app.models.user import User
from app.repositories.catalog_repo import CatalogRepository
from app.repositories.progress_repo import ProgressRepository, UserProgressBundle
from app.schemas.user import (
    ActivityLogItem,
    BadgeStatusItem,
    LevelSummary,
    ProgressSnapshot,
    ProjectProgressEntry,
    UserSummary,
)
from app.utils.gamification import compute_level, effective_streak


class GamificationService:
    """Owns server-side XP ledger updates, level computation, streaks, and badge awards."""

    def __init__(self, progress_repo: ProgressRepository, catalog_repo: CatalogRepository) -> None:
        self.progress_repo = progress_repo
        self.catalog_repo = catalog_repo

    @staticmethod
    def build_user_summary(user: User) -> UserSummary:
        profile = user.profile
        return UserSummary(
            id=user.id,
            email=user.email,
            name=profile.name if profile else "Learner",
            bio=profile.bio if profile else "",
            interest=profile.starting_roadmap_slug if profile else "web",
            gh=profile.github_url if profile else "",
            is_demo=user.is_demo,
            role=user.role,
            joined_at=user.joined_at,
            joined=int(user.joined_at.timestamp() * 1000),
        )

    @staticmethod
    def build_level_summary(total_xp: int) -> LevelSummary:
        info = compute_level(total_xp)
        return LevelSummary(
            level=info.level,
            title=info.title,
            into_level_xp=info.into_level_xp,
            progress_pct=info.progress_pct,
            next_level_xp=info.next_level_xp,
        )

    def build_progress_snapshot(
        self,
        user: User,
        bundle: UserProgressBundle,
        today_date: date,
    ) -> ProgressSnapshot:
        s = bundle.streak_row
        active_streak = effective_streak(s.current_streak, s.last_activity_date, today_date)
        return ProgressSnapshot(
            xp=s.total_xp,
            level=self.build_level_summary(s.total_xp),
            done={k: 1 for k in sorted(bundle.completed_milestone_keys)},
            cleared={k: 1 for k in sorted(bundle.cleared_stage_keys)},
            proj={
                slug: ProjectProgressEntry(s=status, repo=repo)
                for slug, (status, repo) in sorted(bundle.project_progress.items())
            },
            saved={slug: 1 for slug in sorted(bundle.saved_resource_slugs)},
            ch={k: 1 for k in sorted(bundle.completed_challenge_keys)},
            started={slug: 1 for slug in sorted(bundle.enrolled_roadmap_slugs)},
            votes={slug: 1 for slug in sorted(bundle.voted_upcoming_slugs)},
            badges={
                slug: int(earned_at.timestamp() * 1000)
                for slug, earned_at in bundle.earned_badges.items()
            },
            days={d.isoformat(): 1 for d in sorted(bundle.activity_days)},
            streak=active_streak,
            best=s.best_streak,
            last_day=s.last_activity_date.isoformat() if s.last_activity_date else "",
            last_rm=(user.profile.last_roadmap_slug or "") if user.profile else "",
            log=[
                ActivityLogItem(
                    t=int(item.created_at.timestamp() * 1000),
                    m=item.message,
                    activity_type=item.activity_type,
                    created_at=item.created_at,
                )
                for item in bundle.recent_logs
            ],
        )

    async def apply_xp_delta(
        self,
        *,
        user_id: uuid.UUID,
        streak_row: UserStreak,
        delta: int,
        reason: str,
        reference_type: str,
        reference_id: str,
    ) -> int:
        """Apply an XP delta atomically and record an immutable XP transaction."""
        previous_xp = streak_row.total_xp
        new_xp = max(0, previous_xp + delta)
        actual_delta = new_xp - previous_xp
        streak_row.total_xp = new_xp

        if actual_delta != 0:
            await self.progress_repo.add_xp_transaction(
                user_id=user_id,
                amount=actual_delta,
                reason=reason,
                reference_type=reference_type,
                reference_id=reference_id,
            )
        return actual_delta

    async def touch_streak(
        self,
        *,
        user_id: uuid.UUID,
        streak_row: UserStreak,
        today_date: date,
    ) -> None:
        """Mark today as active and update current/best streak."""
        await self.progress_repo.ensure_activity_day(user_id, today_date)
        if streak_row.last_activity_date == today_date:
            return
        if streak_row.last_activity_date == (today_date - timedelta(days=1)):
            streak_row.current_streak += 1
        else:
            streak_row.current_streak = 1
        streak_row.last_activity_date = today_date
        streak_row.best_streak = max(streak_row.best_streak, streak_row.current_streak)

    async def evaluate_and_award_badges(
        self,
        user_id: uuid.UUID,
        bundle: UserProgressBundle,
    ) -> list[str]:
        """Evaluate all badge rules against current persisted progress and award missing badges."""
        all_badges: list[Badge] = await self.catalog_repo.list_badges()
        completed_projects = sum(
            1 for status, _repo in bundle.project_progress.values() if status == "done"
        )
        rules: dict[str, bool] = {
            "first-step": len(bundle.completed_milestone_keys) >= 1,
            "level-clear": len(bundle.cleared_stage_keys) >= 1,
            "first-build": completed_projects >= 1,
            "portfolio": completed_projects >= 3,
            "on-a-roll": bundle.streak_row.best_streak >= 3,
            "seven": bundle.streak_row.best_streak >= 7,
            "explorer": len(bundle.enrolled_roadmap_slugs) >= 3,
            "challenger": any(k.startswith("d-") for k in bundle.completed_challenge_keys),
            "bookworm": len(bundle.saved_resource_slugs) >= 5,
            "xp-500": bundle.streak_row.total_xp >= 500,
        }

        newly_unlocked: list[str] = []
        for badge in all_badges:
            if badge.slug not in bundle.earned_badges and rules.get(badge.slug, False):
                awarded = await self.progress_repo.award_badge(user_id, badge.id)
                bundle.earned_badges[badge.slug] = awarded.earned_at
                newly_unlocked.append(badge.title)
        return newly_unlocked

    async def build_badge_items(self, bundle: UserProgressBundle) -> list[BadgeStatusItem]:
        all_badges = await self.catalog_repo.list_badges()
        return [
            BadgeStatusItem(
                slug=b.slug,
                title=b.title,
                description=b.description,
                icon=b.icon,
                unlocked=b.slug in bundle.earned_badges,
                earned_at=bundle.earned_badges.get(b.slug),
            )
            for b in all_badges
        ]
