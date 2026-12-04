from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class LevelSummary(BaseModel):
    level: int
    title: str
    into_level_xp: int
    progress_pct: float
    next_level_xp: int


class ActivityLogItem(BaseModel):
    t: int
    m: str
    activity_type: str
    created_at: datetime


class ProjectProgressEntry(BaseModel):
    s: str
    repo: str = ""


class ProgressSnapshot(BaseModel):
    xp: int
    level: LevelSummary
    done: dict[str, int]
    cleared: dict[str, int]
    proj: dict[str, ProjectProgressEntry]
    saved: dict[str, int]
    ch: dict[str, int]
    started: dict[str, int]
    votes: dict[str, int]
    badges: dict[str, int]
    days: dict[str, int]
    streak: int
    best: int
    last_day: str
    last_rm: str
    log: list[ActivityLogItem]


class UserSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: EmailStr
    name: str
    bio: str
    interest: str
    gh: str
    is_demo: bool
    role: str
    joined_at: datetime
    joined: int


class UpdateProfileRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    bio: str = Field(default="", max_length=160)
    interest: str = Field(..., min_length=1, max_length=64)
    gh: str = Field(default="", max_length=512)

    @field_validator("name")
    @classmethod
    def strip_name(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("Enter your name.")
        return cleaned

    @field_validator("bio")
    @classmethod
    def trim_bio(cls, v: str) -> str:
        return v.strip()[:160]

    @field_validator("gh")
    @classmethod
    def validate_github_url(cls, v: str) -> str:
        cleaned = v.strip()
        if cleaned and not cleaned.startswith("https://"):
            raise ValueError("Start the link with https://")
        return cleaned


class BadgeStatusItem(BaseModel):
    slug: str
    title: str
    description: str
    icon: str
    unlocked: bool
    earned_at: datetime | None = None


class CompletedProjectSummary(BaseModel):
    slug: str
    roadmap_slug: str
    roadmap_short: str
    stage_order: int
    title: str
    difficulty: str
    repo_url: str


class ProfileStats(BaseModel):
    level: int
    level_title: str
    total_xp: int
    current_streak: int
    best_streak: int
    milestones_done: int
    projects_done: int
    daily_challenges_done: int
    weekly_challenges_done: int


class ProfileDetailResponse(BaseModel):
    user: UserSummary
    progress: ProgressSnapshot
    stats: ProfileStats
    badges: list[BadgeStatusItem]
    completed_projects: list[CompletedProjectSummary]


class PublicProfileResponse(BaseModel):
    id: UUID
    name: str
    bio: str
    interest: str
    gh: str
    joined_at: datetime
    level: LevelSummary
    total_xp: int
    milestones_done: int
    projects_done: int
    badges: list[BadgeStatusItem]
    completed_projects: list[CompletedProjectSummary]


class XPTransactionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    amount: int
    reason: str
    reference_type: str
    reference_id: str
    created_at: datetime
