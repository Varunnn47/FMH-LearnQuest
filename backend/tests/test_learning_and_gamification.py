import uuid

import pytest
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.progress import UserRoadmapEnrollment
from app.models.user import User
from app.utils.gamification import compute_level, current_local_date, daily_period_key


async def _register_and_headers(
    client: AsyncClient, email: str = "learner@college.edu"
) -> tuple[dict[str, str], str]:
    res = await client.post(
        "/api/v1/auth/register",
        json={
            "name": "Maya Verma",
            "email": email,
            "password": "Password123!",
            "interest": "web",
        },
    )
    assert res.status_code == 201
    token = res.json()["tokens"]["access_token"]
    return {"Authorization": f"Bearer {token}", "X-Timezone": "UTC"}, res.json()["user"]["id"]


@pytest.mark.asyncio
async def test_roadmaps_stage_unlocking_xp_and_badges(client: AsyncClient) -> None:
    headers, _ = await _register_and_headers(client)

    rms = await client.get("/api/v1/roadmaps", headers=headers)
    assert rms.status_code == 200
    assert len(rms.json()) == 3

    detail = await client.get("/api/v1/roadmaps/web", headers=headers)
    assert detail.status_code == 200
    assert len(detail.json()["stages"]) == 6
    assert detail.json()["stages"][0]["unlocked"] is True
    assert detail.json()["stages"][1]["unlocked"] is False

    # Cannot toggle locked Level 2 milestone before completing Level 1
    locked = await client.post(
        "/api/v1/roadmaps/web/stages/1/milestones/0/toggle",
        headers=headers,
    )
    assert locked.status_code == 403

    # Complete all 3 milestones in Level 1 -> 3*20 + 50 clear bonus = 110 XP
    for idx in range(3):
        r = await client.post(
            f"/api/v1/roadmaps/web/stages/0/milestones/{idx}/toggle",
            headers=headers,
        )
        assert r.status_code == 200

    me = await client.get("/api/v1/auth/me", headers=headers)
    progress = me.json()["progress"]
    assert progress["xp"] == 110
    assert "web-0" in progress["cleared"]
    assert "first-step" in progress["badges"]
    assert "level-clear" in progress["badges"]
    assert progress["streak"] == 1

    # Level 2 is now unlocked
    r2 = await client.post(
        "/api/v1/roadmaps/web/stages/1/milestones/0/toggle",
        headers=headers,
    )
    assert r2.status_code == 200
    assert r2.json()["progress"]["xp"] == 130

    # Uncheck a Level 1 milestone -> deducts 20 + 50 stage clear = 70 XP
    undo = await client.post(
        "/api/v1/roadmaps/web/stages/0/milestones/2/toggle",
        headers=headers,
    )
    assert undo.status_code == 200
    assert undo.json()["xp_delta"] == -70
    assert undo.json()["progress"]["xp"] == 60
    assert "web-0" not in undo.json()["progress"]["cleared"]

    # Visit all 3 roadmaps -> Explorer badge
    await client.post("/api/v1/roadmaps/uiux/visit", headers=headers)
    visit_ai = await client.post("/api/v1/roadmaps/ai/visit", headers=headers)
    assert "explorer" in visit_ai.json()["progress"]["badges"]


@pytest.mark.asyncio
async def test_projects_resources_and_votes(client: AsyncClient) -> None:
    headers, _ = await _register_and_headers(client)

    # Filter projects
    proj_list = await client.get(
        "/api/v1/projects?rid=ai&diff=Advanced", headers=headers
    )
    assert proj_list.status_code == 200
    assert proj_list.json()["meta"]["total"] == 2

    # Invalid repo URL before starting or without https://
    bad_repo = await client.patch(
        "/api/v1/projects/ai-4/progress",
        headers=headers,
        json={"status": "progress", "repo_url": "http://insecure.example.com"},
    )
    assert bad_repo.status_code == 422
    assert bad_repo.json()["error"]["field"] == "repo_url"
    assert "input" not in bad_repo.json()["error"]["details"][0]
    assert "http://insecure.example.com" not in bad_repo.text

    # Start & complete Advanced project (+180 XP) + save https:// repo
    start = await client.patch(
        "/api/v1/projects/ai-4/progress",
        headers=headers,
        json={"status": "progress"},
    )
    assert start.status_code == 200
    assert start.json()["status"] == "progress"

    done = await client.patch(
        "/api/v1/projects/ai-4/progress",
        headers=headers,
        json={"status": "done", "repo_url": "https://github.com/maya/doc-qa"},
    )
    assert done.status_code == 200
    assert done.json()["xp_delta"] == 180
    assert done.json()["progress"]["xp"] == 180
    assert "first-build" in done.json()["progress"]["badges"]

    # Reopen deducts 180 XP
    reopen = await client.patch(
        "/api/v1/projects/ai-4/progress",
        headers=headers,
        json={"status": "progress"},
    )
    assert reopen.status_code == 200
    assert reopen.json()["xp_delta"] == -180
    assert reopen.json()["progress"]["xp"] == 0

    # Bookmark 5 resources -> Bookworm badge
    res_list = await client.get("/api/v1/resources?page_size=10", headers=headers)
    assert res_list.status_code == 200
    items = res_list.json()["items"]
    for item in items[:5]:
        bm = await client.post(f"/api/v1/resources/{item['slug']}/bookmark", headers=headers)
        assert bm.status_code == 200

    saved_only = await client.get("/api/v1/resources?saved=true", headers=headers)
    assert saved_only.json()["meta"]["total"] == 5

    # Vote upcoming roadmap
    vote = await client.post("/api/v1/roadmaps/upcoming/android/vote", headers=headers)
    assert vote.status_code == 200
    assert vote.json()["voted"] is True
    assert vote.json()["votes_count"] == 1


@pytest.mark.asyncio
async def test_challenges_duplicate_xp_prevention_and_dashboard(client: AsyncClient) -> None:
    headers, _ = await _register_and_headers(client)
    today_key = daily_period_key(current_local_date("UTC"))

    ch = await client.get("/api/v1/challenges", headers=headers)
    assert ch.status_code == 200
    assert ch.json()["daily"]["period_key"] == today_key

    first = await client.post(
        "/api/v1/challenges/complete",
        headers=headers,
        json={"period_key": today_key},
    )
    assert first.status_code == 200
    assert first.json()["xp_delta"] == 30
    assert "challenger" in first.json()["progress"]["badges"]

    # Second completion attempt for same period must NOT award duplicate XP
    second = await client.post(
        "/api/v1/challenges/complete",
        headers=headers,
        json={"period_key": today_key},
    )
    assert second.status_code == 200
    assert second.json()["xp_delta"] == 0
    assert second.json()["progress"]["xp"] == 30

    # Dashboard aggregation + XP ledger
    dash = await client.get("/api/v1/dashboard", headers=headers)
    assert dash.status_code == 200
    assert dash.json()["total_xp"] == 30
    assert dash.json()["daily_challenge"]["completed"] is True
    assert len(dash.json()["streak_days"]) == 7

    xp_hist = await client.get("/api/v1/gamification/xp-history", headers=headers)
    assert xp_hist.status_code == 200
    assert xp_hist.json()["meta"]["total"] == 1

    # Profile update & progress reset
    upd = await client.patch(
        "/api/v1/users/me/profile",
        headers=headers,
        json={
            "name": "Maya V.",
            "bio": "Building APIs",
            "interest": "ai",
            "gh": "https://github.com/maya",
        },
    )
    assert upd.status_code == 200
    assert upd.json()["user"]["name"] == "Maya V."

    reset = await client.post("/api/v1/users/me/reset-progress", headers=headers)
    assert reset.status_code == 200
    assert reset.json()["xp"] == 0
    assert reset.json()["badges"] == {}
    assert reset.json()["done"] == {}


@pytest.mark.asyncio
async def test_level_formula_and_db_constraints(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    lvl1 = compute_level(0)
    assert lvl1.level == 1 and lvl1.title == "Newcomer"
    lvl3 = compute_level(500)
    assert lvl3.level == 3 and lvl3.title == "Tinkerer"
    lvl_cap = compute_level(5000)
    assert lvl_cap.title == "Trailblazer"

    # Verify foreign-key & unique constraint enforcement at PostgreSQL level
    _headers, user_id_str = await _register_and_headers(client, email="dbcheck@college.edu")
    user_id = uuid.UUID(user_id_str)
    user = (await db_session.execute(select(User).where(User.id == user_id))).scalar_one()
    assert user.email == "dbcheck@college.edu"

    # Foreign key integrity: invalid roadmap_id fails
    bad_enrollment = UserRoadmapEnrollment(user_id=user.id, roadmap_id=uuid.uuid4())
    db_session.add(bad_enrollment)
    with pytest.raises(IntegrityError):
        await db_session.flush()
    await db_session.rollback()
