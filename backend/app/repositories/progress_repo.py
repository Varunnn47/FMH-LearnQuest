import uuid
from dataclasses import dataclass
from datetime import date, datetime

from sqlalchemy import delete, func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.base import utc_now
from app.models.catalog import (
    Badge,
    LearningResource,
    Project,
    Roadmap,
    RoadmapMilestone,
    RoadmapStage,
    UpcomingRoadmap,
)
from app.models.gamification import (
    ActivityLog,
    UserActivityDay,
    UserBadge,
    UserStreak,
    XPTransaction,
)
from app.models.progress import (
    RoadmapVote,
    UserChallengeCompletion,
    UserMilestoneProgress,
    UserProjectProgress,
    UserRoadmapEnrollment,
    UserSavedResource,
    UserStageClear,
)


@dataclass
class UserProgressBundle:
    streak_row: UserStreak
    completed_milestone_keys: set[str]
    cleared_stage_keys: set[str]
    project_progress: dict[str, tuple[str, str]]
    saved_resource_slugs: set[str]
    completed_challenge_keys: set[str]
    enrolled_roadmap_slugs: set[str]
    voted_upcoming_slugs: set[str]
    earned_badges: dict[str, datetime]
    activity_days: set[date]
    recent_logs: list[ActivityLog]


class ProgressRepository:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def lock_streak(self, user_id: uuid.UUID) -> UserStreak:
        stmt = select(UserStreak).where(UserStreak.user_id == user_id).with_for_update()
        row = (await self.db.execute(stmt)).scalar_one_or_none()
        if row is None:
            row = UserStreak(user_id=user_id, current_streak=0, best_streak=0, total_xp=0)
            self.db.add(row)
            await self.db.flush()
        return row

    async def load_bundle(self, user_id: uuid.UUID, log_limit: int = 20) -> UserProgressBundle:
        streak_row = (
            await self.db.execute(select(UserStreak).where(UserStreak.user_id == user_id))
        ).scalar_one_or_none()
        if streak_row is None:
            streak_row = UserStreak(user_id=user_id, current_streak=0, best_streak=0, total_xp=0)

        ms_rows = (
            await self.db.execute(
                select(RoadmapMilestone.key)
                .join(
                    UserMilestoneProgress,
                    UserMilestoneProgress.milestone_id == RoadmapMilestone.id,
                )
                .where(UserMilestoneProgress.user_id == user_id)
            )
        ).scalars().all()

        stage_rows = (
            await self.db.execute(
                select(Roadmap.slug, RoadmapStage.stage_order)
                .join(RoadmapStage, RoadmapStage.roadmap_id == Roadmap.id)
                .join(UserStageClear, UserStageClear.stage_id == RoadmapStage.id)
                .where(UserStageClear.user_id == user_id)
            )
        ).all()

        proj_rows = (
            await self.db.execute(
                select(Project.slug, UserProjectProgress.status, UserProjectProgress.repo_url)
                .join(UserProjectProgress, UserProjectProgress.project_id == Project.id)
                .where(UserProjectProgress.user_id == user_id)
            )
        ).all()

        saved_rows = (
            await self.db.execute(
                select(LearningResource.slug)
                .join(UserSavedResource, UserSavedResource.resource_id == LearningResource.id)
                .where(UserSavedResource.user_id == user_id)
            )
        ).scalars().all()

        ch_rows = (
            await self.db.execute(
                select(UserChallengeCompletion.period_key).where(
                    UserChallengeCompletion.user_id == user_id
                )
            )
        ).scalars().all()

        enrolled_rows = (
            await self.db.execute(
                select(Roadmap.slug)
                .join(UserRoadmapEnrollment, UserRoadmapEnrollment.roadmap_id == Roadmap.id)
                .where(UserRoadmapEnrollment.user_id == user_id)
            )
        ).scalars().all()

        vote_rows = (
            await self.db.execute(
                select(UpcomingRoadmap.slug)
                .join(RoadmapVote, RoadmapVote.upcoming_roadmap_id == UpcomingRoadmap.id)
                .where(RoadmapVote.user_id == user_id)
            )
        ).scalars().all()

        badge_rows = (
            await self.db.execute(
                select(Badge.slug, UserBadge.earned_at)
                .join(UserBadge, UserBadge.badge_id == Badge.id)
                .where(UserBadge.user_id == user_id)
            )
        ).all()

        day_rows = (
            await self.db.execute(
                select(UserActivityDay.activity_date).where(UserActivityDay.user_id == user_id)
            )
        ).scalars().all()

        log_rows = (
            await self.db.execute(
                select(ActivityLog)
                .where(ActivityLog.user_id == user_id)
                .order_by(ActivityLog.created_at.desc())
                .limit(log_limit)
            )
        ).scalars().all()

        return UserProgressBundle(
            streak_row=streak_row,
            completed_milestone_keys=set(ms_rows),
            cleared_stage_keys={f"{slug}-{order}" for slug, order in stage_rows},
            project_progress={slug: (status, repo) for slug, status, repo in proj_rows},
            saved_resource_slugs=set(saved_rows),
            completed_challenge_keys=set(ch_rows),
            enrolled_roadmap_slugs=set(enrolled_rows),
            voted_upcoming_slugs=set(vote_rows),
            earned_badges={slug: earned_at for slug, earned_at in badge_rows},
            activity_days=set(day_rows),
            recent_logs=list(log_rows),
        )

    async def upsert_enrollment(self, user_id: uuid.UUID, roadmap_id: uuid.UUID) -> None:
        now = utc_now()
        stmt = (
            insert(UserRoadmapEnrollment)
            .values(user_id=user_id, roadmap_id=roadmap_id, started_at=now, last_visited_at=now)
            .on_conflict_do_update(
                constraint="uq_user_roadmap_enrollment",
                set_={"last_visited_at": now},
            )
        )
        await self.db.execute(stmt)

    async def get_milestone_progress(
        self, user_id: uuid.UUID, milestone_id: uuid.UUID
    ) -> UserMilestoneProgress | None:
        stmt = select(UserMilestoneProgress).where(
            UserMilestoneProgress.user_id == user_id,
            UserMilestoneProgress.milestone_id == milestone_id,
        )
        return (await self.db.execute(stmt)).scalar_one_or_none()

    async def add_milestone_completion(
        self, user_id: uuid.UUID, milestone_id: uuid.UUID
    ) -> UserMilestoneProgress:
        row = UserMilestoneProgress(user_id=user_id, milestone_id=milestone_id)
        self.db.add(row)
        await self.db.flush()
        return row

    async def remove_milestone_completion(self, row: UserMilestoneProgress) -> None:
        await self.db.delete(row)
        await self.db.flush()

    async def count_stage_completed_milestones(
        self, user_id: uuid.UUID, stage_id: uuid.UUID
    ) -> int:
        stmt = (
            select(func.count(UserMilestoneProgress.id))
            .join(RoadmapMilestone, UserMilestoneProgress.milestone_id == RoadmapMilestone.id)
            .where(
                UserMilestoneProgress.user_id == user_id,
                RoadmapMilestone.stage_id == stage_id,
            )
        )
        return int((await self.db.execute(stmt)).scalar_one())

    async def get_stage_clear(self, user_id: uuid.UUID, stage_id: uuid.UUID) -> UserStageClear | None:
        stmt = select(UserStageClear).where(
            UserStageClear.user_id == user_id,
            UserStageClear.stage_id == stage_id,
        )
        return (await self.db.execute(stmt)).scalar_one_or_none()

    async def add_stage_clear(self, user_id: uuid.UUID, stage_id: uuid.UUID) -> UserStageClear:
        row = UserStageClear(user_id=user_id, stage_id=stage_id)
        self.db.add(row)
        await self.db.flush()
        return row

    async def remove_stage_clear(self, row: UserStageClear) -> None:
        await self.db.delete(row)
        await self.db.flush()

    async def get_project_progress(
        self, user_id: uuid.UUID, project_id: uuid.UUID
    ) -> UserProjectProgress | None:
        stmt = select(UserProjectProgress).where(
            UserProjectProgress.user_id == user_id,
            UserProjectProgress.project_id == project_id,
        )
        return (await self.db.execute(stmt)).scalar_one_or_none()

    async def save_project_progress(
        self,
        *,
        user_id: uuid.UUID,
        project_id: uuid.UUID,
        status: str,
        repo_url: str,
        completed_at: datetime | None,
    ) -> UserProjectProgress:
        existing = await self.get_project_progress(user_id, project_id)
        if existing is None:
            existing = UserProjectProgress(
                user_id=user_id,
                project_id=project_id,
                status=status,
                repo_url=repo_url,
                completed_at=completed_at,
            )
            self.db.add(existing)
        else:
            existing.status = status
            existing.repo_url = repo_url
            existing.completed_at = completed_at
        await self.db.flush()
        return existing

    async def delete_project_progress(self, row: UserProjectProgress) -> None:
        await self.db.delete(row)
        await self.db.flush()

    async def get_saved_resource(
        self, user_id: uuid.UUID, resource_id: uuid.UUID
    ) -> UserSavedResource | None:
        stmt = select(UserSavedResource).where(
            UserSavedResource.user_id == user_id,
            UserSavedResource.resource_id == resource_id,
        )
        return (await self.db.execute(stmt)).scalar_one_or_none()

    async def add_saved_resource(self, user_id: uuid.UUID, resource_id: uuid.UUID) -> None:
        self.db.add(UserSavedResource(user_id=user_id, resource_id=resource_id))
        await self.db.flush()

    async def remove_saved_resource(self, row: UserSavedResource) -> None:
        await self.db.delete(row)
        await self.db.flush()

    async def get_challenge_completion(
        self, user_id: uuid.UUID, period_key: str
    ) -> UserChallengeCompletion | None:
        stmt = select(UserChallengeCompletion).where(
            UserChallengeCompletion.user_id == user_id,
            UserChallengeCompletion.period_key == period_key,
        )
        return (await self.db.execute(stmt)).scalar_one_or_none()

    async def add_challenge_completion(
        self, user_id: uuid.UUID, challenge_id: uuid.UUID, period_key: str
    ) -> UserChallengeCompletion:
        row = UserChallengeCompletion(
            user_id=user_id,
            challenge_id=challenge_id,
            period_key=period_key,
        )
        self.db.add(row)
        await self.db.flush()
        return row

    async def get_upcoming_vote(
        self, user_id: uuid.UUID, upcoming_id: uuid.UUID
    ) -> RoadmapVote | None:
        stmt = select(RoadmapVote).where(
            RoadmapVote.user_id == user_id,
            RoadmapVote.upcoming_roadmap_id == upcoming_id,
        )
        return (await self.db.execute(stmt)).scalar_one_or_none()

    async def add_upcoming_vote(self, user_id: uuid.UUID, upcoming_id: uuid.UUID) -> None:
        self.db.add(RoadmapVote(user_id=user_id, upcoming_roadmap_id=upcoming_id))
        await self.db.flush()

    async def remove_upcoming_vote(self, row: RoadmapVote) -> None:
        await self.db.delete(row)
        await self.db.flush()

    async def ensure_activity_day(self, user_id: uuid.UUID, activity_date: date) -> None:
        stmt = (
            insert(UserActivityDay)
            .values(user_id=user_id, activity_date=activity_date)
            .on_conflict_do_nothing(constraint="uq_user_activity_day")
        )
        await self.db.execute(stmt)

    async def add_xp_transaction(
        self,
        *,
        user_id: uuid.UUID,
        amount: int,
        reason: str,
        reference_type: str,
        reference_id: str,
    ) -> XPTransaction:
        tx = XPTransaction(
            user_id=user_id,
            amount=amount,
            reason=reason,
            reference_type=reference_type,
            reference_id=reference_id,
        )
        self.db.add(tx)
        await self.db.flush()
        return tx

    async def list_xp_transactions(
        self, user_id: uuid.UUID, limit: int = 50, offset: int = 0
    ) -> tuple[list[XPTransaction], int]:
        total = int(
            (
                await self.db.execute(
                    select(func.count(XPTransaction.id)).where(XPTransaction.user_id == user_id)
                )
            ).scalar_one()
        )
        rows = (
            await self.db.execute(
                select(XPTransaction)
                .where(XPTransaction.user_id == user_id)
                .order_by(XPTransaction.created_at.desc())
                .offset(offset)
                .limit(limit)
            )
        ).scalars().all()
        return list(rows), total

    async def add_activity_log(
        self, *, user_id: uuid.UUID, message: str, activity_type: str
    ) -> ActivityLog:
        entry = ActivityLog(user_id=user_id, message=message, activity_type=activity_type)
        self.db.add(entry)
        await self.db.flush()
        return entry

    async def award_badge(self, user_id: uuid.UUID, badge_id: uuid.UUID) -> UserBadge:
        row = UserBadge(user_id=user_id, badge_id=badge_id)
        self.db.add(row)
        await self.db.flush()
        return row

    async def reset_user_progress(self, user_id: uuid.UUID) -> None:
        for model in (
            UserRoadmapEnrollment,
            UserMilestoneProgress,
            UserStageClear,
            UserProjectProgress,
            UserSavedResource,
            UserChallengeCompletion,
            RoadmapVote,
            UserBadge,
            UserActivityDay,
            ActivityLog,
        ):
            await self.db.execute(delete(model).where(model.user_id == user_id))

        streak_row = await self.lock_streak(user_id)
        if streak_row.total_xp:
            await self.add_xp_transaction(
                user_id=user_id,
                amount=-streak_row.total_xp,
                reason="Progress reset",
                reference_type="progress_reset",
                reference_id=str(uuid.uuid4()),
            )
        streak_row.current_streak = 0
        streak_row.best_streak = 0
        streak_row.last_activity_date = None
        streak_row.total_xp = 0
        await self.db.flush()
