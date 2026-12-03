import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_unauthenticated_protected_endpoints_return_401(client: AsyncClient) -> None:
    protected = [
        ("GET", "/api/v1/auth/me"),
        ("GET", "/api/v1/dashboard"),
        ("GET", "/api/v1/users/me/profile"),
        ("PATCH", "/api/v1/users/me/profile"),
        ("POST", "/api/v1/users/me/reset-progress"),
        ("POST", "/api/v1/roadmaps/web/visit"),
        ("POST", "/api/v1/roadmaps/web/stages/0/milestones/0/toggle"),
        ("GET", "/api/v1/projects"),
        ("PATCH", "/api/v1/projects/web-0/progress"),
        ("GET", "/api/v1/resources"),
        ("POST", "/api/v1/resources/web-0-0/bookmark"),
        ("GET", "/api/v1/challenges"),
        ("POST", "/api/v1/challenges/complete"),
        ("GET", "/api/v1/gamification/badges"),
        ("GET", "/api/v1/gamification/xp-history"),
    ]
    for method, path in protected:
        res = await client.request(method, path)
        assert res.status_code == 401, f"{method} {path} returned {res.status_code}"


@pytest.mark.asyncio
async def test_learner_cannot_modify_global_roadmaps_or_access_other_users_private_data(
    client: AsyncClient,
) -> None:
    u1 = await client.post(
        "/api/v1/auth/register",
        json={
            "name": "User One",
            "email": "one@college.edu",
            "password": "Password123!",
            "interest": "web",
        },
    )
    u2 = await client.post(
        "/api/v1/auth/register",
        json={
            "name": "User Two",
            "email": "two@college.edu",
            "password": "Password123!",
            "interest": "ai",
        },
    )
    t1 = u1.json()["tokens"]["access_token"]
    t2 = u2.json()["tokens"]["access_token"]
    u1_id = u1.json()["user"]["id"]

    # Ordinary learner blocked from global roadmap mutation
    admin_attempt = await client.post(
        "/api/v1/roadmaps",
        headers={"Authorization": f"Bearer {t1}"},
    )
    assert admin_attempt.status_code == 403

    # User 1 earns progress; User 2 remains isolated
    await client.post(
        "/api/v1/roadmaps/web/stages/0/milestones/0/toggle",
        headers={"Authorization": f"Bearer {t1}"},
    )
    u2_me = await client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {t2}"})
    assert u2_me.status_code == 200
    assert u2_me.json()["progress"]["xp"] == 0
    assert u2_me.json()["progress"]["done"] == {}

    # Public profile omits private email and private activity logs
    pub = await client.get(f"/api/v1/users/{u1_id}/public-profile")
    assert pub.status_code == 200
    pub_json = pub.json()
    assert pub_json["name"] == "User One"
    assert pub_json["total_xp"] == 20
    assert "email" not in pub_json
    assert "log" not in pub_json
