from datetime import datetime, timedelta, timezone

import jwt
import pytest
from httpx import AsyncClient

from app.core.config import get_settings


@pytest.mark.asyncio
async def test_register_and_duplicate_conflict(client: AsyncClient) -> None:
    payload = {
        "name": "Priya Nair",
        "email": "priya@college.edu",
        "password": "Password123!",
        "interest": "uiux",
    }
    res = await client.post("/api/v1/auth/register", json=payload)
    assert res.status_code == 201, res.text
    body = res.json()
    assert body["user"]["email"] == "priya@college.edu"
    assert body["user"]["interest"] == "uiux"
    assert body["progress"]["xp"] == 0
    assert body["tokens"]["access_token"]
    assert body["tokens"]["refresh_token"]

    dup = await client.post("/api/v1/auth/register", json=payload)
    assert dup.status_code == 409
    assert dup.json()["error"]["field"] == "email"


@pytest.mark.asyncio
async def test_login_invalid_and_valid(client: AsyncClient) -> None:
    await client.post(
        "/api/v1/auth/register",
        json={
            "name": "Aarav Sharma",
            "email": "aarav@college.edu",
            "password": "StrongPass99!",
            "interest": "web",
        },
    )

    bad = await client.post(
        "/api/v1/auth/login",
        json={"email": "aarav@college.edu", "password": "wrong-password"},
    )
    assert bad.status_code == 401
    assert bad.json()["error"]["field"] == "password"

    ok = await client.post(
        "/api/v1/auth/login",
        json={"email": "AARAV@COLLEGE.EDU", "password": "StrongPass99!"},
    )
    assert ok.status_code == 200
    assert ok.json()["user"]["name"] == "Aarav Sharma"


@pytest.mark.asyncio
async def test_expired_access_token_rejected(client: AsyncClient) -> None:
    reg = await client.post(
        "/api/v1/auth/register",
        json={
            "name": "Test User",
            "email": "expired@college.edu",
            "password": "Password123!",
            "interest": "web",
        },
    )
    user_id = reg.json()["user"]["id"]
    settings = get_settings()
    expired_payload = {
        "sub": user_id,
        "role": "learner",
        "type": "access",
        "iss": settings.jwt_issuer,
        "aud": settings.jwt_audience,
        "iat": int((datetime.now(timezone.utc) - timedelta(minutes=30)).timestamp()),
        "exp": int((datetime.now(timezone.utc) - timedelta(minutes=15)).timestamp()),
    }
    expired_token = jwt.encode(
        expired_payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm
    )

    res = await client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {expired_token}"},
    )
    assert res.status_code == 401


@pytest.mark.asyncio
async def test_refresh_rotation_reuse_detection_and_logout(client: AsyncClient) -> None:
    reg = await client.post(
        "/api/v1/auth/register",
        json={
            "name": "Refresh Learner",
            "email": "refresh@college.edu",
            "password": "Password123!",
            "interest": "ai",
        },
    )
    first_refresh = reg.json()["tokens"]["refresh_token"]

    # Rotate once -> succeeds and issues new refresh token
    rotated = await client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": first_refresh},
    )
    assert rotated.status_code == 200
    second_refresh = rotated.json()["tokens"]["refresh_token"]
    assert second_refresh != first_refresh

    # Reusing already-rotated first_refresh triggers family revocation
    reuse = await client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": first_refresh},
    )
    assert reuse.status_code == 401

    # Even second_refresh in that compromised family is now revoked
    compromised = await client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": second_refresh},
    )
    assert compromised.status_code == 401

    # Fresh login + explicit logout revokes token cleanly
    login = await client.post(
        "/api/v1/auth/login",
        json={"email": "refresh@college.edu", "password": "Password123!"},
    )
    rt = login.json()["tokens"]["refresh_token"]
    out = await client.post("/api/v1/auth/logout", json={"refresh_token": rt})
    assert out.status_code == 204

    after_logout = await client.post("/api/v1/auth/refresh", json={"refresh_token": rt})
    assert after_logout.status_code == 401


@pytest.mark.asyncio
async def test_demo_login_and_forgot_password(client: AsyncClient) -> None:
    demo = await client.post("/api/v1/auth/demo")
    assert demo.status_code == 200
    body = demo.json()
    assert body["user"]["email"] == "demo@learnquest.app"
    assert body["user"]["is_demo"] is True
    assert body["progress"]["xp"] == 260
    assert body["progress"]["proj"]["web-0"]["s"] == "done"

    forgot_unknown = await client.post(
        "/api/v1/auth/forgot-password",
        json={"email": "nobody@college.edu"},
    )
    forgot_known = await client.post(
        "/api/v1/auth/forgot-password",
        json={"email": "demo@learnquest.app"},
    )
    assert forgot_unknown.status_code == 202
    assert forgot_known.status_code == 202
    assert forgot_unknown.json() == forgot_known.json()
    assert "delivery is not configured" in forgot_unknown.json()["message"]
    assert "nobody@college.edu" not in forgot_unknown.json()["message"]


@pytest.mark.asyncio
async def test_supabase_exchange_links_existing_user_without_duplicate(
    client: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    # Register a local user first
    await client.post(
        "/api/v1/auth/register",
        json={
            "name": "Existing Learner",
            "email": "linked@college.edu",
            "password": "Password123!",
            "interest": "web",
        },
    )

    from app.integrations.supabase.provider import ExternalIdentity, SupabaseAuthProvider

    def fake_verify(self, _token: str) -> ExternalIdentity:
        return ExternalIdentity(
            provider="supabase_google",
            subject="google-sub-12345",
            email="linked@college.edu",
            email_verified=True,
            name="Existing Learner Google",
        )

    monkeypatch.setattr(SupabaseAuthProvider, "verify_access_token", fake_verify)

    ex = await client.post(
        "/api/v1/auth/supabase/exchange",
        json={"access_token": "fake-supabase-jwt-token", "interest": "web"},
    )
    assert ex.status_code == 200
    assert ex.json()["user"]["email"] == "linked@college.edu"
    assert ex.json()["user"]["name"] == "Existing Learner"
