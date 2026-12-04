import asyncio
import os
from collections.abc import AsyncGenerator

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text
from sqlalchemy.engine import make_url
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

from app.core.config import get_settings
from app.core.security import auth_rate_limiter
from app.database.base import Base
from app.database.session import get_db_session
from app.main import create_app
import app.models  # noqa: F401
from scripts.seed import seed_catalog

settings = get_settings()
TEST_DB_URL = os.environ.get("TEST_DATABASE_URL", settings.test_database_url)


def assert_test_database_is_isolated(test_url: str, app_url: str) -> None:
    test_target = make_url(test_url)
    app_target = make_url(app_url)
    same_target = (
        (test_target.host or "").lower() == (app_target.host or "").lower()
        and (test_target.port or 5432) == (app_target.port or 5432)
        and test_target.database == app_target.database
    )
    if same_target:
        raise RuntimeError("Refusing to run tests against the development DATABASE_URL.")


@pytest.fixture(scope="session")
def event_loop():
    loop = asyncio.new_event_loop()
    yield loop
    loop.close()


@pytest_asyncio.fixture(scope="session")
async def test_engine():
    assert_test_database_is_isolated(TEST_DB_URL, settings.database_url)

    engine = create_async_engine(TEST_DB_URL, poolclass=NullPool, echo=False)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)

    session_factory = async_sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)
    async with session_factory() as session:
        await seed_catalog(session)
        await session.commit()

    yield engine

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await engine.dispose()


@pytest_asyncio.fixture
async def db_session(test_engine) -> AsyncGenerator[AsyncSession, None]:
    session_factory = async_sessionmaker(
        bind=test_engine, class_=AsyncSession, expire_on_commit=False, autoflush=False
    )
    async with session_factory() as session:
        # Clean user-owned tables before each test while preserving global catalog seed
        await session.execute(
            text(
                """
                TRUNCATE TABLE
                    activity_logs,
                    xp_transactions,
                    user_activity_days,
                    user_badges,
                    roadmap_votes,
                    user_challenge_completions,
                    user_saved_resources,
                    user_project_progress,
                    user_stage_clears,
                    user_milestone_progress,
                    user_roadmap_enrollments,
                    external_auth_accounts,
                    refresh_tokens,
                    user_streaks,
                    user_profiles,
                    users
                RESTART IDENTITY CASCADE
                """
            )
        )
        await session.commit()
        yield session


@pytest_asyncio.fixture
async def client(test_engine, db_session: AsyncSession) -> AsyncGenerator[AsyncClient, None]:
    auth_rate_limiter.reset()
    app = create_app()
    session_factory = async_sessionmaker(
        bind=test_engine, class_=AsyncSession, expire_on_commit=False, autoflush=False
    )

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        async with session_factory() as session:
            try:
                yield session
            except Exception:
                await session.rollback()
                raise

    app.dependency_overrides[get_db_session] = override_get_db
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as ac:
        yield ac
    app.dependency_overrides.clear()
