import uuid

from sqlalchemy import Boolean, ForeignKey, Index, Integer, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin


class Roadmap(Base, TimestampMixin):
    __tablename__ = "roadmaps"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    slug: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    short_name: Mapped[str] = mapped_column(String(64), nullable=False)
    tagline: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_published: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    stages: Mapped[list["RoadmapStage"]] = relationship(
        back_populates="roadmap",
        cascade="all, delete-orphan",
        order_by="RoadmapStage.stage_order",
    )


class RoadmapStage(Base, TimestampMixin):
    __tablename__ = "roadmap_stages"
    __table_args__ = (UniqueConstraint("roadmap_id", "stage_order", name="uq_stage_roadmap_order"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    roadmap_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("roadmaps.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    stage_order: Mapped[int] = mapped_column(Integer, nullable=False)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    focus: Mapped[str] = mapped_column(String(255), nullable=False)
    tools: Mapped[list[str]] = mapped_column(JSONB, default=list, nullable=False)
    next_text: Mapped[str] = mapped_column(Text, nullable=False)

    roadmap: Mapped["Roadmap"] = relationship(back_populates="stages")
    milestones: Mapped[list["RoadmapMilestone"]] = relationship(
        back_populates="stage",
        cascade="all, delete-orphan",
        order_by="RoadmapMilestone.milestone_order",
    )
    resources: Mapped[list["LearningResource"]] = relationship(
        back_populates="stage",
        cascade="all, delete-orphan",
        order_by="LearningResource.resource_order",
    )
    project: Mapped["Project"] = relationship(
        back_populates="stage",
        uselist=False,
        cascade="all, delete-orphan",
    )


class RoadmapMilestone(Base, TimestampMixin):
    __tablename__ = "roadmap_milestones"
    __table_args__ = (
        UniqueConstraint("stage_id", "milestone_order", name="uq_milestone_stage_order"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    stage_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("roadmap_stages.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    milestone_order: Mapped[int] = mapped_column(Integer, nullable=False)
    key: Mapped[str] = mapped_column(String(96), unique=True, nullable=False, index=True)
    title: Mapped[str] = mapped_column(Text, nullable=False)
    xp_reward: Mapped[int] = mapped_column(Integer, default=20, nullable=False)

    stage: Mapped["RoadmapStage"] = relationship(back_populates="milestones")


class LearningResource(Base, TimestampMixin):
    __tablename__ = "learning_resources"
    __table_args__ = (
        UniqueConstraint("stage_id", "resource_order", name="uq_resource_stage_order"),
        Index("ix_learning_resources_roadmap_type", "roadmap_id", "resource_type"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    slug: Mapped[str] = mapped_column(String(96), unique=True, nullable=False, index=True)
    roadmap_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("roadmaps.id", ondelete="CASCADE"),
        nullable=False,
    )
    stage_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("roadmap_stages.id", ondelete="CASCADE"),
        nullable=False,
    )
    stage_order: Mapped[int] = mapped_column(Integer, nullable=False)
    resource_order: Mapped[int] = mapped_column(Integer, nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    url: Mapped[str] = mapped_column(String(1024), nullable=False)
    resource_type: Mapped[str] = mapped_column(String(40), nullable=False)

    stage: Mapped["RoadmapStage"] = relationship(back_populates="resources")


class Project(Base, TimestampMixin):
    __tablename__ = "projects"
    __table_args__ = (Index("ix_projects_roadmap_difficulty", "roadmap_id", "difficulty"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    slug: Mapped[str] = mapped_column(String(96), unique=True, nullable=False, index=True)
    roadmap_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("roadmaps.id", ondelete="CASCADE"),
        nullable=False,
    )
    stage_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("roadmap_stages.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )
    stage_order: Mapped[int] = mapped_column(Integer, nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    difficulty: Mapped[str] = mapped_column(String(32), nullable=False)
    skills: Mapped[list[str]] = mapped_column(JSONB, default=list, nullable=False)
    expected_outcome: Mapped[str] = mapped_column(Text, nullable=False)
    extensions: Mapped[list[str]] = mapped_column(JSONB, default=list, nullable=False)
    xp_reward: Mapped[int] = mapped_column(Integer, nullable=False)

    stage: Mapped["RoadmapStage"] = relationship(back_populates="project")


class Challenge(Base, TimestampMixin):
    __tablename__ = "challenges"
    __table_args__ = (
        UniqueConstraint("challenge_type", "rotation_index", name="uq_challenge_type_rotation"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    slug: Mapped[str] = mapped_column(String(96), unique=True, nullable=False, index=True)
    challenge_type: Mapped[str] = mapped_column(String(16), nullable=False)
    rotation_index: Mapped[int] = mapped_column(Integer, nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    roadmap_slug: Mapped[str | None] = mapped_column(
        String(64),
        ForeignKey("roadmaps.slug", onupdate="CASCADE", ondelete="SET NULL"),
        nullable=True,
    )
    xp_reward: Mapped[int] = mapped_column(Integer, nullable=False)


class UpcomingRoadmap(Base, TimestampMixin):
    __tablename__ = "upcoming_roadmaps"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    slug: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)


class Badge(Base):
    __tablename__ = "badges"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    slug: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str] = mapped_column(String(255), nullable=False)
    icon: Mapped[str] = mapped_column(String(32), nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
