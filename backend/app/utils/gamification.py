from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

XP_MILESTONE = 20
XP_STAGE_CLEAR = 50
XP_DAILY_CHALLENGE = 30
XP_WEEKLY_CHALLENGE = 120

PROJECT_XP_BY_DIFFICULTY: dict[str, int] = {
    "Beginner": 80,
    "Intermediate": 120,
    "Advanced": 180,
}

XP_PER_LEVEL = 250

LEVEL_TITLES: tuple[str, ...] = (
    "Newcomer",
    "Explorer",
    "Tinkerer",
    "Builder",
    "Maker",
    "Architect",
    "Pathfinder",
    "Trailblazer",
)


@dataclass(frozen=True)
class LevelInfo:
    level: int
    title: str
    into_level_xp: int
    progress_pct: float
    next_level_xp: int


def compute_level(total_xp: int) -> LevelInfo:
    """Calculate level number, title, and progress using frontend XP rules."""
    safe_xp = max(0, total_xp)
    level = (safe_xp // XP_PER_LEVEL) + 1
    title = LEVEL_TITLES[min(level - 1, len(LEVEL_TITLES) - 1)]
    into = safe_xp % XP_PER_LEVEL
    pct = (into / XP_PER_LEVEL) * 100.0
    nxt = XP_PER_LEVEL - into
    return LevelInfo(
        level=level,
        title=title,
        into_level_xp=into,
        progress_pct=round(pct, 2),
        next_level_xp=nxt,
    )


def resolve_timezone(tz_name: str | None) -> ZoneInfo | timezone:
    """Validate an IANA timezone name, falling back to UTC on missing/invalid values."""
    if not tz_name:
        return timezone.utc
    try:
        return ZoneInfo(tz_name.strip())
    except ZoneInfoNotFoundError:
        return timezone.utc


def current_local_date(tz_name: str | None = None) -> date:
    """Return today's calendar date in the user's validated timezone (or UTC)."""
    tz = resolve_timezone(tz_name)
    return datetime.now(tz).date()


def daily_period_key(local_date: date) -> str:
    """Format daily challenge period key matching frontend `d-YYYY-MM-DD`."""
    return f"d-{local_date.isoformat()}"


def weekly_period_key(local_date: date) -> str:
    """Format ISO week challenge period key matching frontend `w-YYYY-Www`."""
    iso_year, iso_week, _ = local_date.isocalendar()
    return f"w-{iso_year}-W{iso_week:02d}"


def effective_streak(
    current_streak: int,
    last_activity_date: date | None,
    today_date: date,
) -> int:
    """Return active streak count (0 if user missed yesterday and today)."""
    if not last_activity_date:
        return 0
    if last_activity_date == today_date or last_activity_date == (today_date - timedelta(days=1)):
        return current_streak
    return 0
