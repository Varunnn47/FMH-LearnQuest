from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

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
from app.models.progress import RoadmapVote


class CatalogRepository:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def roadmap_exists(self, slug: str) -> bool:
        stmt = select(Roadmap.id).where(Roadmap.slug == slug, Roadmap.is_published.is_(True))
        return (await self.db.execute(stmt)).scalar_one_or_none() is not None

    async def list_roadmaps_with_stages(self) -> list[Roadmap]:
        stmt = (
            select(Roadmap)
            .where(Roadmap.is_published.is_(True))
            .order_by(Roadmap.display_order)
            .options(
                selectinload(Roadmap.stages).selectinload(RoadmapStage.milestones),
                selectinload(Roadmap.stages).selectinload(RoadmapStage.resources),
                selectinload(Roadmap.stages).selectinload(RoadmapStage.project),
            )
        )
        return list((await self.db.execute(stmt)).scalars().unique().all())

    async def get_roadmap_by_slug(self, slug: str) -> Roadmap | None:
        stmt = (
            select(Roadmap)
            .where(Roadmap.slug == slug, Roadmap.is_published.is_(True))
            .options(
                selectinload(Roadmap.stages).selectinload(RoadmapStage.milestones),
                selectinload(Roadmap.stages).selectinload(RoadmapStage.resources),
                selectinload(Roadmap.stages).selectinload(RoadmapStage.project),
            )
        )
        return (await self.db.execute(stmt)).scalar_one_or_none()

    async def list_projects(
        self,
        *,
        roadmap_slug: str | None = None,
        difficulty: str | None = None,
        search: str | None = None,
    ) -> list[tuple[Project, Roadmap, RoadmapStage]]:
        stmt = (
            select(Project, Roadmap, RoadmapStage)
            .join(Roadmap, Project.roadmap_id == Roadmap.id)
            .join(RoadmapStage, Project.stage_id == RoadmapStage.id)
            .where(Roadmap.is_published.is_(True))
            .order_by(Roadmap.display_order, Project.stage_order)
        )
        if roadmap_slug and roadmap_slug != "all":
            stmt = stmt.where(Roadmap.slug == roadmap_slug)
        if difficulty and difficulty != "all":
            stmt = stmt.where(Project.difficulty == difficulty)
        rows = (await self.db.execute(stmt)).all()
        if search:
            q = search.strip().lower()
            rows = [
                (p, r, s)
                for (p, r, s) in rows
                if q in f"{p.title} {p.description} {' '.join(p.skills or [])}".lower()
            ]
        return list(rows)

    async def get_project_by_slug(self, slug: str) -> tuple[Project, Roadmap, RoadmapStage] | None:
        stmt = (
            select(Project, Roadmap, RoadmapStage)
            .join(Roadmap, Project.roadmap_id == Roadmap.id)
            .join(RoadmapStage, Project.stage_id == RoadmapStage.id)
            .where(Project.slug == slug, Roadmap.is_published.is_(True))
        )
        return (await self.db.execute(stmt)).one_or_none()

    async def list_resources(
        self,
        *,
        roadmap_slug: str | None = None,
        resource_type: str | None = None,
        search: str | None = None,
    ) -> list[tuple[LearningResource, Roadmap]]:
        stmt = (
            select(LearningResource, Roadmap)
            .join(Roadmap, LearningResource.roadmap_id == Roadmap.id)
            .where(Roadmap.is_published.is_(True))
            .order_by(
                Roadmap.display_order,
                LearningResource.stage_order,
                LearningResource.resource_order,
            )
        )
        if roadmap_slug and roadmap_slug != "all":
            stmt = stmt.where(Roadmap.slug == roadmap_slug)
        if resource_type and resource_type != "all":
            stmt = stmt.where(LearningResource.resource_type == resource_type)
        if search:
            stmt = stmt.where(LearningResource.title.ilike(f"%{search.strip()}%"))
        return list((await self.db.execute(stmt)).all())

    async def get_resource_by_slug(self, slug: str) -> LearningResource | None:
        stmt = select(LearningResource).where(LearningResource.slug == slug)
        return (await self.db.execute(stmt)).scalar_one_or_none()

    async def list_challenges_by_type(self, challenge_type: str) -> list[Challenge]:
        stmt = (
            select(Challenge)
            .where(Challenge.challenge_type == challenge_type)
            .order_by(Challenge.rotation_index)
        )
        return list((await self.db.execute(stmt)).scalars().all())

    async def list_upcoming_with_counts(self) -> list[tuple[UpcomingRoadmap, int]]:
        stmt = (
            select(UpcomingRoadmap, func.count(RoadmapVote.id))
            .outerjoin(RoadmapVote, RoadmapVote.upcoming_roadmap_id == UpcomingRoadmap.id)
            .group_by(UpcomingRoadmap.id)
            .order_by(UpcomingRoadmap.display_order)
        )
        return [(row[0], int(row[1])) for row in (await self.db.execute(stmt)).all()]

    async def get_upcoming_by_slug(self, slug: str) -> UpcomingRoadmap | None:
        stmt = select(UpcomingRoadmap).where(UpcomingRoadmap.slug == slug)
        return (await self.db.execute(stmt)).scalar_one_or_none()

    async def count_votes_for_upcoming(self, upcoming_id) -> int:
        stmt = select(func.count(RoadmapVote.id)).where(
            RoadmapVote.upcoming_roadmap_id == upcoming_id
        )
        return int((await self.db.execute(stmt)).scalar_one())

    async def list_badges(self) -> list[Badge]:
        stmt = select(Badge).order_by(Badge.display_order)
        return list((await self.db.execute(stmt)).scalars().all())

    async def get_milestone_by_key(self, key: str) -> RoadmapMilestone | None:
        stmt = select(RoadmapMilestone).where(RoadmapMilestone.key == key)
        return (await self.db.execute(stmt)).scalar_one_or_none()
