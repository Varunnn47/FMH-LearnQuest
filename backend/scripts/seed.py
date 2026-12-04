"""Idempotent seed script for LearnQuest catalog, badges, challenges, and demo user."""

import asyncio
from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_password
from app.database.base import utc_now
from app.database.session import AsyncSessionLocal
from app.models.catalog import (
    Badge,
    Challenge,
    LearningResource,
    Project,
    Roadmap,
    RoadmapMilestone,
    RoadmapStage,
    UpcomingRoadmap,
)
from app.models.gamification import ActivityLog, UserActivityDay, UserBadge, UserStreak, XPTransaction
from app.models.progress import (
    UserChallengeCompletion,
    UserMilestoneProgress,
    UserProjectProgress,
    UserRoadmapEnrollment,
    UserSavedResource,
    UserStageClear,
)
from app.models.user import User, UserProfile
from app.utils.gamification import (
    PROJECT_XP_BY_DIFFICULTY,
    XP_DAILY_CHALLENGE,
    XP_MILESTONE,
    XP_STAGE_CLEAR,
    XP_WEEKLY_CHALLENGE,
    current_local_date,
    daily_period_key,
)
from scripts.seed_data import (
    BADGES_DATA,
    DAILY_CHALLENGES_DATA,
    ROADMAPS_DATA,
    UPCOMING_ROADMAPS_DATA,
    WEEKLY_CHALLENGES_DATA,
)


async def seed_catalog(db: AsyncSession) -> None:
    """Seed roadmaps, stages, milestones, resources, projects, upcoming roadmaps, challenges, and badges."""
    for rm_idx, rm_data in enumerate(ROADMAPS_DATA):
        rm = (
            await db.execute(select(Roadmap).where(Roadmap.slug == rm_data["slug"]))
        ).scalar_one_or_none()
        if rm is None:
            rm = Roadmap(
                slug=rm_data["slug"],
                name=rm_data["name"],
                short_name=rm_data["short_name"],
                tagline=rm_data["tagline"],
                description=rm_data["description"],
                display_order=rm_idx,
                is_published=True,
            )
            db.add(rm)
            await db.flush()

        for st_idx, st_data in enumerate(rm_data["stages"]):
            stage = (
                await db.execute(
                    select(RoadmapStage).where(
                        RoadmapStage.roadmap_id == rm.id,
                        RoadmapStage.stage_order == st_idx,
                    )
                )
            ).scalar_one_or_none()
            if stage is None:
                stage = RoadmapStage(
                    roadmap_id=rm.id,
                    stage_order=st_idx,
                    title=st_data["title"],
                    focus=st_data["focus"],
                    tools=st_data["tools"],
                    next_text=st_data["next_text"],
                )
                db.add(stage)
                await db.flush()

            for ms_idx, ms_title in enumerate(st_data["milestones"]):
                ms_key = f"{rm.slug}-{st_idx}-{ms_idx}"
                ms = (
                    await db.execute(select(RoadmapMilestone).where(RoadmapMilestone.key == ms_key))
                ).scalar_one_or_none()
                if ms is None:
                    db.add(
                        RoadmapMilestone(
                            stage_id=stage.id,
                            milestone_order=ms_idx,
                            key=ms_key,
                            title=ms_title,
                            xp_reward=XP_MILESTONE,
                        )
                    )

            for res_idx, (res_title, res_url, res_type) in enumerate(st_data["resources"]):
                res_slug = f"{rm.slug}-{st_idx}-{res_idx}"
                res = (
                    await db.execute(
                        select(LearningResource).where(LearningResource.slug == res_slug)
                    )
                ).scalar_one_or_none()
                if res is None:
                    db.add(
                        LearningResource(
                            slug=res_slug,
                            roadmap_id=rm.id,
                            stage_id=stage.id,
                            stage_order=st_idx,
                            resource_order=res_idx,
                            title=res_title,
                            url=res_url,
                            resource_type=res_type,
                        )
                    )

            proj_data = st_data["project"]
            proj_slug = f"{rm.slug}-{st_idx}"
            proj = (
                await db.execute(select(Project).where(Project.slug == proj_slug))
            ).scalar_one_or_none()
            if proj is None:
                db.add(
                    Project(
                        slug=proj_slug,
                        roadmap_id=rm.id,
                        stage_id=stage.id,
                        stage_order=st_idx,
                        title=proj_data["title"],
                        description=proj_data["description"],
                        difficulty=proj_data["difficulty"],
                        skills=proj_data["skills"],
                        expected_outcome=proj_data["expected_outcome"],
                        extensions=proj_data["extensions"],
                        xp_reward=PROJECT_XP_BY_DIFFICULTY[proj_data["difficulty"]],
                    )
                )

    for idx, (slug, title, desc) in enumerate(UPCOMING_ROADMAPS_DATA):
        existing = (
            await db.execute(select(UpcomingRoadmap).where(UpcomingRoadmap.slug == slug))
        ).scalar_one_or_none()
        if existing is None:
            db.add(
                UpcomingRoadmap(
                    slug=slug,
                    title=title,
                    description=desc,
                    display_order=idx,
                )
            )

    for idx, (title, desc, rm_slug) in enumerate(DAILY_CHALLENGES_DATA):
        slug = f"daily-{idx}"
        existing = (
            await db.execute(select(Challenge).where(Challenge.slug == slug))
        ).scalar_one_or_none()
        if existing is None:
            db.add(
                Challenge(
                    slug=slug,
                    challenge_type="daily",
                    rotation_index=idx,
                    title=title,
                    description=desc,
                    roadmap_slug=rm_slug,
                    xp_reward=XP_DAILY_CHALLENGE,
                )
            )

    for idx, (title, desc, rm_slug) in enumerate(WEEKLY_CHALLENGES_DATA):
        slug = f"weekly-{idx}"
        existing = (
            await db.execute(select(Challenge).where(Challenge.slug == slug))
        ).scalar_one_or_none()
        if existing is None:
            db.add(
                Challenge(
                    slug=slug,
                    challenge_type="weekly",
                    rotation_index=idx,
                    title=title,
                    description=desc,
                    roadmap_slug=rm_slug,
                    xp_reward=XP_WEEKLY_CHALLENGE,
                )
            )

    for idx, (slug, title, desc, icon) in enumerate(BADGES_DATA):
        existing = (
            await db.execute(select(Badge).where(Badge.slug == slug))
        ).scalar_one_or_none()
        if existing is None:
            db.add(
                Badge(
                    slug=slug,
                    title=title,
                    description=desc,
                    icon=icon,
                    display_order=idx,
                )
            )

    await db.flush()


async def seed_demo_user(db: AsyncSession, tz_name: str | None = None) -> None:
    """Seed the demo student account (`demo@learnquest.app`) with sample progress."""
    demo_email = "demo@learnquest.app"
    existing = (await db.execute(select(User).where(User.email == demo_email))).scalar_one_or_none()
    if existing is not None:
        return

    now = utc_now()
    today_date = current_local_date(tz_name)
    yesterday = today_date - timedelta(days=1)

    user = User(
        email=demo_email,
        password_hash=hash_password("demo1234"),
        is_demo=True,
        joined_at=now - timedelta(days=6),
    )
    user.profile = UserProfile(
        name="Demo Student",
        bio="Learning web development one level at a time.",
        starting_roadmap_slug="web",
        github_url="",
        last_roadmap_slug="web",
    )
    total_demo_xp = 5 * XP_MILESTONE + XP_STAGE_CLEAR + PROJECT_XP_BY_DIFFICULTY["Beginner"] + XP_DAILY_CHALLENGE
    user.streak = UserStreak(
        current_streak=4,
        best_streak=4,
        last_activity_date=yesterday,
        total_xp=total_demo_xp,
    )
    db.add(user)
    await db.flush()

    web_rm = (await db.execute(select(Roadmap).where(Roadmap.slug == "web"))).scalar_one()
    db.add(UserRoadmapEnrollment(user_id=user.id, roadmap_id=web_rm.id))

    ms_keys = ["web-0-0", "web-0-1", "web-0-2", "web-1-0", "web-1-1"]
    milestones = (
        await db.execute(select(RoadmapMilestone).where(RoadmapMilestone.key.in_(ms_keys)))
    ).scalars().all()
    for ms in milestones:
        db.add(UserMilestoneProgress(user_id=user.id, milestone_id=ms.id))
        db.add(
            XPTransaction(
                user_id=user.id,
                amount=XP_MILESTONE,
                reason="milestone_completed",
                reference_type="milestone",
                reference_id=ms.key,
            )
        )

    stage0 = (
        await db.execute(
            select(RoadmapStage).where(
                RoadmapStage.roadmap_id == web_rm.id, RoadmapStage.stage_order == 0
            )
        )
    ).scalar_one()
    db.add(UserStageClear(user_id=user.id, stage_id=stage0.id))
    db.add(
        XPTransaction(
            user_id=user.id,
            amount=XP_STAGE_CLEAR,
            reason="stage_cleared",
            reference_type="stage",
            reference_id="web-0",
        )
    )

    proj0 = (await db.execute(select(Project).where(Project.slug == "web-0"))).scalar_one()
    db.add(
        UserProjectProgress(
            user_id=user.id,
            project_id=proj0.id,
            status="done",
            repo_url="",
            completed_at=now - timedelta(days=3),
        )
    )
    db.add(
        XPTransaction(
            user_id=user.id,
            amount=PROJECT_XP_BY_DIFFICULTY["Beginner"],
            reason="project_completed",
            reference_type="project",
            reference_id="web-0",
        )
    )

    saved_res = (
        await db.execute(
            select(LearningResource).where(LearningResource.slug.in_(["web-0-0", "web-1-0"]))
        )
    ).scalars().all()
    for r in saved_res:
        db.add(UserSavedResource(user_id=user.id, resource_id=r.id))

    yday_idx = yesterday.timetuple().tm_yday % len(DAILY_CHALLENGES_DATA)
    yday_ch = (
        await db.execute(select(Challenge).where(Challenge.slug == f"daily-{yday_idx}"))
    ).scalar_one()
    yday_key = daily_period_key(yesterday)
    db.add(
        UserChallengeCompletion(
            user_id=user.id,
            challenge_id=yday_ch.id,
            period_key=yday_key,
            completed_at=now - timedelta(days=1),
        )
    )
    db.add(
        XPTransaction(
            user_id=user.id,
            amount=XP_DAILY_CHALLENGE,
            reason="daily_challenge",
            reference_type="challenge",
            reference_id=yday_key,
        )
    )

    for offset in range(1, 5):
        db.add(UserActivityDay(user_id=user.id, activity_date=today_date - timedelta(days=offset)))

    badge_slugs = ["first-step", "level-clear", "first-build", "on-a-roll", "challenger"]
    badges = (await db.execute(select(Badge).where(Badge.slug.in_(badge_slugs)))).scalars().all()
    for idx, badge in enumerate(badges):
        db.add(
            UserBadge(
                user_id=user.id,
                badge_id=badge.id,
                earned_at=now - timedelta(days=4 - (idx % 3)),
            )
        )

    logs = [
        (now - timedelta(days=1), "Completed the daily challenge", "challenge"),
        (now - timedelta(days=2), "Completed a milestone in Web Level 2", "milestone"),
        (now - timedelta(days=3), "Completed project: Personal portfolio website", "project"),
        (now - timedelta(days=3), "Cleared Web Level 1", "stage"),
    ]
    for ts, msg, kind in logs:
        db.add(ActivityLog(user_id=user.id, message=msg, activity_type=kind, created_at=ts))

    await db.flush()


async def main() -> None:
    async with AsyncSessionLocal() as session:
        await seed_catalog(session)
        await seed_demo_user(session)
        await session.commit()
    print("LearnQuest database seeded successfully.")


if __name__ == "__main__":
    asyncio.run(main())
