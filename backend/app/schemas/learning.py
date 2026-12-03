from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator

from app.schemas.user import (
    ActivityLogItem,
    BadgeStatusItem,
    LevelSummary,
    ProgressSnapshot,
    UserSummary,
)


class MilestoneOut(BaseModel):
    key: str
    order: int
    title: str
    xp_reward: int
    completed: bool = False


class ResourceOut(BaseModel):
    slug: str
    roadmap_slug: str
    roadmap_short: str
    stage_order: int
    resource_order: int
    title: str
    url: str
    resource_type: str
    saved: bool = False


class ProjectOut(BaseModel):
    slug: str
    roadmap_slug: str
    roadmap_short: str
    roadmap_name: str
    stage_order: int
    title: str
    description: str
    difficulty: str
    skills: list[str]
    tools: list[str]
    expected_outcome: str
    extensions: list[str]
    xp_reward: int
    status: Literal["todo", "progress", "done"] = "todo"
    repo_url: str = ""


class StageOut(BaseModel):
    order: int
    title: str
    focus: str
    tools: list[str]
    next_text: str
    milestones: list[MilestoneOut]
    resources: list[ResourceOut]
    project: ProjectOut
    unlocked: bool = True
    completed: bool = False


class RoadmapSummaryOut(BaseModel):
    slug: str
    name: str
    short_name: str
    tagline: str
    description: str
    stage_count: int
    milestone_count: int
    project_count: int
    progress_pct: int = 0
    stage_states: list[Literal["done", "cur", "lock"]] = Field(default_factory=list)


class RoadmapDetailOut(BaseModel):
    slug: str
    name: str
    short_name: str
    tagline: str
    description: str
    progress_pct: int
    completed_milestones: int
    total_milestones: int
    current_stage_order: int
    stages: list[StageOut]


class UpcomingRoadmapOut(BaseModel):
    slug: str
    title: str
    description: str
    votes_count: int
    voted: bool = False


class RoadmapVisitResponse(BaseModel):
    roadmap_slug: str
    progress: ProgressSnapshot


class MilestoneToggleResponse(BaseModel):
    milestone_key: str
    completed: bool
    stage_cleared: bool
    xp_delta: int
    newly_unlocked_badges: list[str]
    progress: ProgressSnapshot


class ProjectProgressUpdateRequest(BaseModel):
    status: Literal["todo", "progress", "done"] | None = None
    repo_url: str | None = Field(default=None, max_length=1024)

    @field_validator("repo_url")
    @classmethod
    def validate_repo_url(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        if cleaned and not cleaned.startswith("https://"):
            raise ValueError("Start the link with https://")
        return cleaned


class ProjectProgressUpdateResponse(BaseModel):
    project_slug: str
    status: Literal["todo", "progress", "done"]
    repo_url: str
    xp_delta: int
    newly_unlocked_badges: list[str]
    progress: ProgressSnapshot


class ResourceBookmarkResponse(BaseModel):
    resource_slug: str
    saved: bool
    newly_unlocked_badges: list[str]
    progress: ProgressSnapshot


class VoteToggleResponse(BaseModel):
    upcoming_slug: str
    voted: bool
    votes_count: int
    progress: ProgressSnapshot


class ActiveChallengeOut(BaseModel):
    slug: str
    challenge_type: Literal["daily", "weekly"]
    period_key: str
    title: str
    description: str
    roadmap_slug: str | None = None
    roadmap_short: str
    xp_reward: int
    completed: bool


class ChallengesOverviewResponse(BaseModel):
    daily: ActiveChallengeOut
    weekly: ActiveChallengeOut
    current_streak: int
    best_streak: int
    daily_completed_count: int
    weekly_completed_count: int
    xp_rules: dict[str, int | dict[str, int]]


class ChallengeCompleteRequest(BaseModel):
    period_key: str = Field(..., min_length=3, max_length=32)


class ChallengeCompleteResponse(BaseModel):
    period_key: str
    xp_delta: int
    newly_unlocked_badges: list[str]
    progress: ProgressSnapshot


class DashboardNextActivity(BaseModel):
    roadmap_slug: str
    roadmap_name: str
    roadmap_completed: bool
    progress_pct: int
    stage_order: int
    stage_title: str
    next_milestone_title: str | None = None


class DashboardStreakDay(BaseModel):
    date: str
    day_char: str
    active: bool
    is_today: bool


class DashboardResponse(BaseModel):
    user: UserSummary
    level: LevelSummary
    total_xp: int
    current_streak: int
    best_streak: int
    streak_days: list[DashboardStreakDay]
    next_activity: DashboardNextActivity
    roadmaps: list[RoadmapSummaryOut]
    ongoing_projects: list[ProjectOut]
    daily_challenge: ActiveChallengeOut
    earned_badges: list[BadgeStatusItem]
    recent_activity: list[ActivityLogItem]
    progress: ProgressSnapshot
