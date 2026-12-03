from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import BadRequestError, ForbiddenError, NotFoundError
from app.database.base import utc_now
from app.models.catalog import Roadmap, RoadmapStage
from app.models.user import User
from app.repositories.catalog_repo import CatalogRepository
from app.repositories.progress_repo import ProgressRepository, UserProgressBundle
from app.repositories.user_repo import UserRepository
from app.schemas.learning import (
    ActiveChallengeOut,
    ChallengeCompleteResponse,
    ChallengesOverviewResponse,
    DashboardNextActivity,
    DashboardResponse,
    DashboardStreakDay,
    MilestoneOut,
    MilestoneToggleResponse,
    ProjectOut,
    ProjectProgressUpdateRequest,
    ProjectProgressUpdateResponse,
    ResourceBookmarkResponse,
    ResourceOut,
    RoadmapDetailOut,
    RoadmapSummaryOut,
    RoadmapVisitResponse,
    StageOut,
    UpcomingRoadmapOut,
    VoteToggleResponse,
)
from app.services.gamification_service import GamificationService
from app.utils.gamification import (
    PROJECT_XP_BY_DIFFICULTY,
    XP_DAILY_CHALLENGE,
    XP_MILESTONE,
    XP_PER_LEVEL,
    XP_STAGE_CLEAR,
    XP_WEEKLY_CHALLENGE,
    current_local_date,
    daily_period_key,
    effective_streak,
    weekly_period_key,
)
from app.utils.pagination import PaginatedResponse, build_pagination_meta


class LearningService:
    """Owns roadmaps, milestones, projects, resources, challenges, voting, and dashboard aggregation."""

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

    @staticmethod
    def _stage_completed(stage: RoadmapStage, done_keys: set[str]) -> bool:
        return bool(stage.milestones) and all(m.key in done_keys for m in stage.milestones)

    def _stage_states(self, roadmap: Roadmap, done_keys: set[str]) -> list[str]:
        states: list[str] = []
        for idx, stage in enumerate(roadmap.stages):
            if self._stage_completed(stage, done_keys):
                states.append("done")
            elif idx == 0 or self._stage_completed(roadmap.stages[idx - 1], done_keys):
                states.append("cur")
            else:
                states.append("lock")
        return states

    def _roadmap_progress_pct(self, roadmap: Roadmap, done_keys: set[str]) -> tuple[int, int, int]:
        total = sum(len(s.milestones) for s in roadmap.stages)
        done = sum(1 for s in roadmap.stages for m in s.milestones if m.key in done_keys)
        pct = round((done / total) * 100) if total > 0 else 0
        return pct, done, total

    @staticmethod
    def _current_stage_order(roadmap: Roadmap, done_keys: set[str]) -> int:
        for stage in roadmap.stages:
            if not all(m.key in done_keys for m in stage.milestones):
                return stage.stage_order
        return roadmap.stages[-1].stage_order if roadmap.stages else 0

    def _build_project_out(
        self,
        *,
        project,
        roadmap: Roadmap,
        stage: RoadmapStage,
        bundle: UserProgressBundle | None,
    ) -> ProjectOut:
        status, repo_url = ("todo", "")
        if bundle and project.slug in bundle.project_progress:
            status, repo_url = bundle.project_progress[project.slug]
        return ProjectOut(
            slug=project.slug,
            roadmap_slug=roadmap.slug,
            roadmap_short=roadmap.short_name,
            roadmap_name=roadmap.name,
            stage_order=project.stage_order,
            title=project.title,
            description=project.description,
            difficulty=project.difficulty,
            skills=list(project.skills or []),
            tools=list(stage.tools or []),
            expected_outcome=project.expected_outcome,
            extensions=list(project.extensions or []),
            xp_reward=project.xp_reward,
            status=status,  # type: ignore[arg-type]
            repo_url=repo_url,
        )

    def _build_roadmap_summary(
        self, roadmap: Roadmap, bundle: UserProgressBundle | None
    ) -> RoadmapSummaryOut:
        done_keys = bundle.completed_milestone_keys if bundle else set()
        pct, _done, total = self._roadmap_progress_pct(roadmap, done_keys)
        return RoadmapSummaryOut(
            slug=roadmap.slug,
            name=roadmap.name,
            short_name=roadmap.short_name,
            tagline=roadmap.tagline,
            description=roadmap.description,
            stage_count=len(roadmap.stages),
            milestone_count=total,
            project_count=sum(1 for s in roadmap.stages if s.project is not None),
            progress_pct=pct,
            stage_states=self._stage_states(roadmap, done_keys),  # type: ignore[arg-type]
        )

    async def list_roadmaps(self, user: User | None) -> list[RoadmapSummaryOut]:
        roadmaps = await self.catalog_repo.list_roadmaps_with_stages()
        bundle = await self.progress_repo.load_bundle(user.id) if user else None
        return [self._build_roadmap_summary(r, bundle) for r in roadmaps]

    async def get_roadmap_detail(self, slug: str, user: User | None) -> RoadmapDetailOut:
        roadmap = await self.catalog_repo.get_roadmap_by_slug(slug)
        if roadmap is None:
            raise NotFoundError(f"Roadmap '{slug}' was not found.")
        bundle = await self.progress_repo.load_bundle(user.id) if user else None
        done_keys = bundle.completed_milestone_keys if bundle else set()
        saved_slugs = bundle.saved_resource_slugs if bundle else set()
        pct, done_count, total_count = self._roadmap_progress_pct(roadmap, done_keys)
        states = self._stage_states(roadmap, done_keys)

        stages_out: list[StageOut] = []
        for idx, stage in enumerate(roadmap.stages):
            st_state = states[idx]
            project_out = self._build_project_out(
                project=stage.project,
                roadmap=roadmap,
                stage=stage,
                bundle=bundle,
            )
            stages_out.append(
                StageOut(
                    order=stage.stage_order,
                    title=stage.title,
                    focus=stage.focus,
                    tools=list(stage.tools or []),
                    next_text=stage.next_text,
                    unlocked=(st_state != "lock"),
                    completed=(st_state == "done"),
                    milestones=[
                        MilestoneOut(
                            key=m.key,
                            order=m.milestone_order,
                            title=m.title,
                            xp_reward=m.xp_reward,
                            completed=(m.key in done_keys),
                        )
                        for m in stage.milestones
                    ],
                    resources=[
                        ResourceOut(
                            slug=r.slug,
                            roadmap_slug=roadmap.slug,
                            roadmap_short=roadmap.short_name,
                            stage_order=r.stage_order,
                            resource_order=r.resource_order,
                            title=r.title,
                            url=r.url,
                            resource_type=r.resource_type,
                            saved=(r.slug in saved_slugs),
                        )
                        for r in stage.resources
                    ],
                    project=project_out,
                )
            )

        return RoadmapDetailOut(
            slug=roadmap.slug,
            name=roadmap.name,
            short_name=roadmap.short_name,
            tagline=roadmap.tagline,
            description=roadmap.description,
            progress_pct=pct,
            completed_milestones=done_count,
            total_milestones=total_count,
            current_stage_order=self._current_stage_order(roadmap, done_keys),
            stages=stages_out,
        )

    async def visit_roadmap(
        self, slug: str, user: User, tz_name: str | None
    ) -> RoadmapVisitResponse:
        roadmap = await self.catalog_repo.get_roadmap_by_slug(slug)
        if roadmap is None:
            raise NotFoundError(f"Roadmap '{slug}' was not found.")

        await self.progress_repo.lock_streak(user.id)
        await self.progress_repo.upsert_enrollment(user.id, roadmap.id)
        await self.user_repo.update_last_roadmap(user.id, roadmap.slug)
        if user.profile:
            user.profile.last_roadmap_slug = roadmap.slug

        bundle = await self.progress_repo.load_bundle(user.id)
        await self.gamification.evaluate_and_award_badges(user.id, bundle)
        await self.db.commit()

        today_date = current_local_date(tz_name)
        return RoadmapVisitResponse(
            roadmap_slug=roadmap.slug,
            progress=self.gamification.build_progress_snapshot(user, bundle, today_date),
        )

    async def toggle_milestone(
        self,
        *,
        slug: str,
        stage_order: int,
        milestone_order: int,
        user: User,
        tz_name: str | None,
    ) -> MilestoneToggleResponse:
        roadmap = await self.catalog_repo.get_roadmap_by_slug(slug)
        if roadmap is None:
            raise NotFoundError(f"Roadmap '{slug}' was not found.")

        stage = next((s for s in roadmap.stages if s.stage_order == stage_order), None)
        if stage is None:
            raise NotFoundError(f"Stage {stage_order} was not found in '{slug}'.")

        milestone = next(
            (m for m in stage.milestones if m.milestone_order == milestone_order), None
        )
        if milestone is None:
            raise NotFoundError(f"Milestone {milestone_order} was not found.")

        today_date = current_local_date(tz_name)
        streak_row = await self.progress_repo.lock_streak(user.id)

        # Enforce sequential stage unlocking server-side
        if stage_order > 0:
            prev_stage = next((s for s in roadmap.stages if s.stage_order == stage_order - 1), None)
            if prev_stage is not None:
                prev_done = await self.progress_repo.count_stage_completed_milestones(
                    user.id, prev_stage.id
                )
                if prev_done < len(prev_stage.milestones):
                    raise ForbiddenError(
                        f"Finish all Level {stage_order} milestones to unlock Level {stage_order + 1}."
                    )

        await self.progress_repo.upsert_enrollment(user.id, roadmap.id)
        await self.user_repo.update_last_roadmap(user.id, roadmap.slug)
        if user.profile:
            user.profile.last_roadmap_slug = roadmap.slug

        existing_completion = await self.progress_repo.get_milestone_progress(user.id, milestone.id)
        existing_stage_clear = await self.progress_repo.get_stage_clear(user.id, stage.id)

        xp_delta = 0
        completed_now: bool
        stage_cleared_now = existing_stage_clear is not None

        if existing_completion is not None:
            # Uncheck milestone and revoke stage clear if previously cleared
            await self.progress_repo.remove_milestone_completion(existing_completion)
            completed_now = False
            xp_delta += await self.gamification.apply_xp_delta(
                user_id=user.id,
                streak_row=streak_row,
                delta=-milestone.xp_reward,
                reason="milestone_reverted",
                reference_type="milestone",
                reference_id=milestone.key,
            )
            if existing_stage_clear is not None:
                await self.progress_repo.remove_stage_clear(existing_stage_clear)
                stage_cleared_now = False
                xp_delta += await self.gamification.apply_xp_delta(
                    user_id=user.id,
                    streak_row=streak_row,
                    delta=-XP_STAGE_CLEAR,
                    reason="stage_unclear",
                    reference_type="stage",
                    reference_id=f"{roadmap.slug}-{stage_order}",
                )
        else:
            await self.progress_repo.add_milestone_completion(user.id, milestone.id)
            completed_now = True
            xp_delta += await self.gamification.apply_xp_delta(
                user_id=user.id,
                streak_row=streak_row,
                delta=milestone.xp_reward,
                reason="milestone_completed",
                reference_type="milestone",
                reference_id=milestone.key,
            )
            await self.gamification.touch_streak(
                user_id=user.id, streak_row=streak_row, today_date=today_date
            )
            await self.progress_repo.add_activity_log(
                user_id=user.id,
                message=f"Completed a milestone in {roadmap.short_name} Level {stage_order + 1}",
                activity_type="milestone",
            )

            done_in_stage = await self.progress_repo.count_stage_completed_milestones(
                user.id, stage.id
            )
            if done_in_stage >= len(stage.milestones) and existing_stage_clear is None:
                await self.progress_repo.add_stage_clear(user.id, stage.id)
                stage_cleared_now = True
                xp_delta += await self.gamification.apply_xp_delta(
                    user_id=user.id,
                    streak_row=streak_row,
                    delta=XP_STAGE_CLEAR,
                    reason="stage_cleared",
                    reference_type="stage",
                    reference_id=f"{roadmap.slug}-{stage_order}",
                )
                await self.progress_repo.add_activity_log(
                    user_id=user.id,
                    message=f"Cleared {roadmap.short_name} Level {stage_order + 1}",
                    activity_type="stage",
                )

        bundle = await self.progress_repo.load_bundle(user.id)
        newly_unlocked = await self.gamification.evaluate_and_award_badges(user.id, bundle)
        await self.db.commit()

        return MilestoneToggleResponse(
            milestone_key=milestone.key,
            completed=completed_now,
            stage_cleared=stage_cleared_now,
            xp_delta=xp_delta,
            newly_unlocked_badges=newly_unlocked,
            progress=self.gamification.build_progress_snapshot(user, bundle, today_date),
        )

    async def list_projects(
        self,
        *,
        user: User,
        roadmap_slug: str | None,
        difficulty: str | None,
        status_filter: str | None,
        search: str | None,
        page: int,
        page_size: int,
        sort: str,
    ) -> PaginatedResponse[ProjectOut]:
        bundle = await self.progress_repo.load_bundle(user.id)
        rows = await self.catalog_repo.list_projects(
            roadmap_slug=roadmap_slug,
            difficulty=difficulty,
            search=search,
        )
        items = [
            self._build_project_out(project=p, roadmap=r, stage=s, bundle=bundle)
            for p, r, s in rows
        ]
        if status_filter and status_filter != "all":
            items = [item for item in items if item.status == status_filter]

        if sort == "difficulty":
            rank = {"Beginner": 0, "Intermediate": 1, "Advanced": 2}
            items.sort(key=lambda x: (rank.get(x.difficulty, 9), x.title))
        elif sort == "title":
            items.sort(key=lambda x: x.title.lower())

        total = len(items)
        start = (page - 1) * page_size
        paged = items[start : start + page_size]
        return PaginatedResponse(items=paged, meta=build_pagination_meta(page, page_size, total))

    async def get_project_detail(self, slug: str, user: User) -> ProjectOut:
        row = await self.catalog_repo.get_project_by_slug(slug)
        if row is None:
            raise NotFoundError(f"Project '{slug}' was not found.")
        project, roadmap, stage = row
        bundle = await self.progress_repo.load_bundle(user.id)
        return self._build_project_out(project=project, roadmap=roadmap, stage=stage, bundle=bundle)

    async def update_project_progress(
        self,
        *,
        slug: str,
        req: ProjectProgressUpdateRequest,
        user: User,
        tz_name: str | None,
    ) -> ProjectProgressUpdateResponse:
        row = await self.catalog_repo.get_project_by_slug(slug)
        if row is None:
            raise NotFoundError(f"Project '{slug}' was not found.")
        project, _roadmap, _stage = row

        today_date = current_local_date(tz_name)
        streak_row = await self.progress_repo.lock_streak(user.id)
        existing = await self.progress_repo.get_project_progress(user.id, project.id)
        prev_status = existing.status if existing else "todo"
        prev_repo = existing.repo_url if existing else ""

        next_status = req.status if req.status is not None else prev_status
        next_repo = req.repo_url if req.repo_url is not None else prev_repo

        if req.repo_url is not None and next_status == "todo":
            raise BadRequestError("Start the project before saving a repository link.", field="repo_url")

        xp_delta = 0
        if req.status is not None and next_status != prev_status:
            if prev_status == "done":
                xp_delta += await self.gamification.apply_xp_delta(
                    user_id=user.id,
                    streak_row=streak_row,
                    delta=-project.xp_reward,
                    reason="project_reverted",
                    reference_type="project",
                    reference_id=project.slug,
                )

            if next_status == "todo":
                if existing is not None:
                    await self.progress_repo.delete_project_progress(existing)
                next_repo = ""
            else:
                completed_at = utc_now() if next_status == "done" else None
                await self.progress_repo.save_project_progress(
                    user_id=user.id,
                    project_id=project.id,
                    status=next_status,
                    repo_url=next_repo,
                    completed_at=completed_at,
                )
                if next_status == "done":
                    xp_delta += await self.gamification.apply_xp_delta(
                        user_id=user.id,
                        streak_row=streak_row,
                        delta=project.xp_reward,
                        reason="project_completed",
                        reference_type="project",
                        reference_id=project.slug,
                    )
                    await self.gamification.touch_streak(
                        user_id=user.id, streak_row=streak_row, today_date=today_date
                    )
                    await self.progress_repo.add_activity_log(
                        user_id=user.id,
                        message=f"Completed project: {project.title}",
                        activity_type="project",
                    )
                elif next_status == "progress" and prev_status == "todo":
                    await self.gamification.touch_streak(
                        user_id=user.id, streak_row=streak_row, today_date=today_date
                    )
                    await self.progress_repo.add_activity_log(
                        user_id=user.id,
                        message=f"Started project: {project.title}",
                        activity_type="project",
                    )
        elif req.repo_url is not None and existing is not None:
            await self.progress_repo.save_project_progress(
                user_id=user.id,
                project_id=project.id,
                status=existing.status,
                repo_url=next_repo,
                completed_at=existing.completed_at,
            )

        bundle = await self.progress_repo.load_bundle(user.id)
        newly_unlocked = await self.gamification.evaluate_and_award_badges(user.id, bundle)
        await self.db.commit()

        return ProjectProgressUpdateResponse(
            project_slug=project.slug,
            status=next_status,  # type: ignore[arg-type]
            repo_url=next_repo,
            xp_delta=xp_delta,
            newly_unlocked_badges=newly_unlocked,
            progress=self.gamification.build_progress_snapshot(user, bundle, today_date),
        )

    async def list_resources(
        self,
        *,
        user: User,
        roadmap_slug: str | None,
        resource_type: str | None,
        saved_only: bool,
        search: str | None,
        page: int,
        page_size: int,
    ) -> PaginatedResponse[ResourceOut]:
        bundle = await self.progress_repo.load_bundle(user.id)
        rows = await self.catalog_repo.list_resources(
            roadmap_slug=roadmap_slug,
            resource_type=resource_type,
            search=search,
        )
        items = [
            ResourceOut(
                slug=res.slug,
                roadmap_slug=rm.slug,
                roadmap_short=rm.short_name,
                stage_order=res.stage_order,
                resource_order=res.resource_order,
                title=res.title,
                url=res.url,
                resource_type=res.resource_type,
                saved=(res.slug in bundle.saved_resource_slugs),
            )
            for res, rm in rows
            if not saved_only or (res.slug in bundle.saved_resource_slugs)
        ]
        total = len(items)
        start = (page - 1) * page_size
        return PaginatedResponse(
            items=items[start : start + page_size],
            meta=build_pagination_meta(page, page_size, total),
        )

    async def get_resource_detail(self, slug: str, user: User) -> ResourceOut:
        res = await self.catalog_repo.get_resource_by_slug(slug)
        if res is None:
            raise NotFoundError(f"Resource '{slug}' was not found.")
        roadmaps = {r.id: r for r in await self.catalog_repo.list_roadmaps_with_stages()}
        rm = roadmaps.get(res.roadmap_id)
        bundle = await self.progress_repo.load_bundle(user.id)
        return ResourceOut(
            slug=res.slug,
            roadmap_slug=rm.slug if rm else "",
            roadmap_short=rm.short_name if rm else "",
            stage_order=res.stage_order,
            resource_order=res.resource_order,
            title=res.title,
            url=res.url,
            resource_type=res.resource_type,
            saved=(res.slug in bundle.saved_resource_slugs),
        )

    async def toggle_resource_bookmark(
        self, slug: str, user: User, tz_name: str | None
    ) -> ResourceBookmarkResponse:
        res = await self.catalog_repo.get_resource_by_slug(slug)
        if res is None:
            raise NotFoundError(f"Resource '{slug}' was not found.")

        await self.progress_repo.lock_streak(user.id)
        existing = await self.progress_repo.get_saved_resource(user.id, res.id)
        if existing is not None:
            await self.progress_repo.remove_saved_resource(existing)
            saved_now = False
        else:
            await self.progress_repo.add_saved_resource(user.id, res.id)
            saved_now = True

        bundle = await self.progress_repo.load_bundle(user.id)
        newly_unlocked = await self.gamification.evaluate_and_award_badges(user.id, bundle)
        await self.db.commit()

        today_date = current_local_date(tz_name)
        return ResourceBookmarkResponse(
            resource_slug=res.slug,
            saved=saved_now,
            newly_unlocked_badges=newly_unlocked,
            progress=self.gamification.build_progress_snapshot(user, bundle, today_date),
        )

    async def list_upcoming_roadmaps(self, user: User | None) -> list[UpcomingRoadmapOut]:
        rows = await self.catalog_repo.list_upcoming_with_counts()
        voted_slugs: set[str] = set()
        if user is not None:
            bundle = await self.progress_repo.load_bundle(user.id)
            voted_slugs = bundle.voted_upcoming_slugs
        return [
            UpcomingRoadmapOut(
                slug=up.slug,
                title=up.title,
                description=up.description,
                votes_count=count,
                voted=(up.slug in voted_slugs),
            )
            for up, count in rows
        ]

    async def toggle_upcoming_vote(
        self, slug: str, user: User, tz_name: str | None
    ) -> VoteToggleResponse:
        upcoming = await self.catalog_repo.get_upcoming_by_slug(slug)
        if upcoming is None:
            raise NotFoundError(f"Upcoming roadmap '{slug}' was not found.")

        await self.progress_repo.lock_streak(user.id)
        existing = await self.progress_repo.get_upcoming_vote(user.id, upcoming.id)
        if existing is not None:
            await self.progress_repo.remove_upcoming_vote(existing)
            voted_now = False
        else:
            await self.progress_repo.add_upcoming_vote(user.id, upcoming.id)
            voted_now = True

        votes_count = await self.catalog_repo.count_votes_for_upcoming(upcoming.id)
        bundle = await self.progress_repo.load_bundle(user.id)
        await self.db.commit()

        today_date = current_local_date(tz_name)
        return VoteToggleResponse(
            upcoming_slug=upcoming.slug,
            voted=voted_now,
            votes_count=votes_count,
            progress=self.gamification.build_progress_snapshot(user, bundle, today_date),
        )

    async def _resolve_active_challenges(
        self,
        bundle: UserProgressBundle,
        tz_name: str | None,
    ) -> tuple[ActiveChallengeOut, ActiveChallengeOut, object, object]:
        local_date = current_local_date(tz_name)
        daily_list = await self.catalog_repo.list_challenges_by_type("daily")
        weekly_list = await self.catalog_repo.list_challenges_by_type("weekly")
        if not daily_list or not weekly_list:
            raise BadRequestError("Challenge catalog has not been seeded.")

        roadmaps = {r.slug: r.short_name for r in await self.catalog_repo.list_roadmaps_with_stages()}

        day_idx = local_date.timetuple().tm_yday % len(daily_list)
        iso_week = local_date.isocalendar()[1]
        week_idx = iso_week % len(weekly_list)

        d_ch = daily_list[day_idx]
        w_ch = weekly_list[week_idx]
        d_key = daily_period_key(local_date)
        w_key = weekly_period_key(local_date)

        daily_out = ActiveChallengeOut(
            slug=d_ch.slug,
            challenge_type="daily",
            period_key=d_key,
            title=d_ch.title,
            description=d_ch.description,
            roadmap_slug=d_ch.roadmap_slug,
            roadmap_short=roadmaps.get(d_ch.roadmap_slug or "", "Any roadmap"),
            xp_reward=d_ch.xp_reward,
            completed=(d_key in bundle.completed_challenge_keys),
        )
        weekly_out = ActiveChallengeOut(
            slug=w_ch.slug,
            challenge_type="weekly",
            period_key=w_key,
            title=w_ch.title,
            description=w_ch.description,
            roadmap_slug=w_ch.roadmap_slug,
            roadmap_short=roadmaps.get(w_ch.roadmap_slug or "", "Any roadmap"),
            xp_reward=w_ch.xp_reward,
            completed=(w_key in bundle.completed_challenge_keys),
        )
        return daily_out, weekly_out, d_ch, w_ch

    async def get_challenges_overview(
        self, user: User, tz_name: str | None
    ) -> ChallengesOverviewResponse:
        bundle = await self.progress_repo.load_bundle(user.id)
        local_date = current_local_date(tz_name)
        daily_out, weekly_out, _, _ = await self._resolve_active_challenges(bundle, tz_name)

        return ChallengesOverviewResponse(
            daily=daily_out,
            weekly=weekly_out,
            current_streak=effective_streak(
                bundle.streak_row.current_streak, bundle.streak_row.last_activity_date, local_date
            ),
            best_streak=bundle.streak_row.best_streak,
            daily_completed_count=sum(
                1 for k in bundle.completed_challenge_keys if k.startswith("d-")
            ),
            weekly_completed_count=sum(
                1 for k in bundle.completed_challenge_keys if k.startswith("w-")
            ),
            xp_rules={
                "milestone": XP_MILESTONE,
                "stage_clear": XP_STAGE_CLEAR,
                "daily": XP_DAILY_CHALLENGE,
                "weekly": XP_WEEKLY_CHALLENGE,
                "level_step": XP_PER_LEVEL,
                "projects": PROJECT_XP_BY_DIFFICULTY,
            },
        )

    async def complete_challenge(
        self, period_key: str, user: User, tz_name: str | None
    ) -> ChallengeCompleteResponse:
        local_date = current_local_date(tz_name)
        streak_row = await self.progress_repo.lock_streak(user.id)
        bundle = await self.progress_repo.load_bundle(user.id)
        daily_out, weekly_out, d_ch, w_ch = await self._resolve_active_challenges(bundle, tz_name)

        if period_key == daily_out.period_key:
            challenge = d_ch
            label = "daily"
            reason = "daily_challenge"
        elif period_key == weekly_out.period_key:
            challenge = w_ch
            label = "weekly"
            reason = "weekly_challenge"
        else:
            raise BadRequestError("Challenge period is not active or has expired.", field="period_key")

        existing = await self.progress_repo.get_challenge_completion(user.id, period_key)
        if existing is not None:
            # Idempotent: already completed in this period; never award XP twice
            return ChallengeCompleteResponse(
                period_key=period_key,
                xp_delta=0,
                newly_unlocked_badges=[],
                progress=self.gamification.build_progress_snapshot(user, bundle, local_date),
            )

        await self.progress_repo.add_challenge_completion(user.id, challenge.id, period_key)
        xp_delta = await self.gamification.apply_xp_delta(
            user_id=user.id,
            streak_row=streak_row,
            delta=challenge.xp_reward,
            reason=reason,
            reference_type="challenge",
            reference_id=period_key,
        )
        await self.gamification.touch_streak(
            user_id=user.id, streak_row=streak_row, today_date=local_date
        )
        await self.progress_repo.add_activity_log(
            user_id=user.id,
            message=f"Completed the {label} challenge",
            activity_type="challenge",
        )

        bundle = await self.progress_repo.load_bundle(user.id)
        newly_unlocked = await self.gamification.evaluate_and_award_badges(user.id, bundle)
        await self.db.commit()

        return ChallengeCompleteResponse(
            period_key=period_key,
            xp_delta=xp_delta,
            newly_unlocked_badges=newly_unlocked,
            progress=self.gamification.build_progress_snapshot(user, bundle, local_date),
        )

    async def get_dashboard(self, user: User, tz_name: str | None) -> DashboardResponse:
        local_date = current_local_date(tz_name)
        bundle = await self.progress_repo.load_bundle(user.id)
        roadmaps = await self.catalog_repo.list_roadmaps_with_stages()
        roadmap_by_slug = {r.slug: r for r in roadmaps}

        last_rm = user.profile.last_roadmap_slug if user.profile else None
        interest = user.profile.starting_roadmap_slug if user.profile else "web"
        cur_slug = last_rm if last_rm in roadmap_by_slug else (interest if interest in roadmap_by_slug else "web")
        cur_rm = roadmap_by_slug[cur_slug]

        done_keys = bundle.completed_milestone_keys
        pct, _, _ = self._roadmap_progress_pct(cur_rm, done_keys)
        cur_stage_idx = self._current_stage_order(cur_rm, done_keys)
        cur_stage = next((s for s in cur_rm.stages if s.stage_order == cur_stage_idx), cur_rm.stages[0])
        next_ms = next((m.title for m in cur_stage.milestones if m.key not in done_keys), None)

        # 7-day streak strip matching frontend: Sunday=S .. Saturday=S
        day_letters = "SMTWTFS"
        streak_days: list[DashboardStreakDay] = []
        from datetime import timedelta

        for offset in range(6, -1, -1):
            d = local_date - timedelta(days=offset)
            js_weekday = (d.weekday() + 1) % 7
            streak_days.append(
                DashboardStreakDay(
                    date=d.isoformat(),
                    day_char=day_letters[js_weekday],
                    active=(d in bundle.activity_days),
                    is_today=(offset == 0),
                )
            )

        ongoing_rows = await self.catalog_repo.list_projects()
        ongoing_projects = [
            self._build_project_out(project=p, roadmap=r, stage=s, bundle=bundle)
            for p, r, s in ongoing_rows
            if bundle.project_progress.get(p.slug, ("todo", ""))[0] == "progress"
        ]

        daily_out, _weekly_out, _, _ = await self._resolve_active_challenges(bundle, tz_name)
        badge_items = await self.gamification.build_badge_items(bundle)
        earned_badges = sorted(
            [b for b in badge_items if b.unlocked and b.earned_at is not None],
            key=lambda b: b.earned_at,  # type: ignore[arg-type, return-value]
            reverse=True,
        )[:4]

        snapshot = self.gamification.build_progress_snapshot(user, bundle, local_date)
        return DashboardResponse(
            user=self.gamification.build_user_summary(user),
            level=snapshot.level,
            total_xp=snapshot.xp,
            current_streak=snapshot.streak,
            best_streak=snapshot.best,
            streak_days=streak_days,
            next_activity=DashboardNextActivity(
                roadmap_slug=cur_rm.slug,
                roadmap_name=cur_rm.name,
                roadmap_completed=(pct == 100),
                progress_pct=pct,
                stage_order=cur_stage.stage_order,
                stage_title=cur_stage.title,
                next_milestone_title=next_ms,
            ),
            roadmaps=[self._build_roadmap_summary(r, bundle) for r in roadmaps],
            ongoing_projects=ongoing_projects,
            daily_challenge=daily_out,
            earned_badges=earned_badges,
            recent_activity=snapshot.log[:5],
            progress=snapshot,
        )
