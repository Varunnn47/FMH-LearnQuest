from unittest.mock import AsyncMock, Mock

import pytest
from sqlalchemy.exc import IntegrityError

from app.core.exceptions import ConflictError
from app.schemas.auth import RegisterRequest
from app.services.auth_service import AuthService


@pytest.mark.asyncio
async def test_registration_translates_concurrent_duplicate_email() -> None:
    db = Mock()
    db.rollback = AsyncMock()
    duplicate = Mock()
    user_repo = Mock()
    user_repo.get_by_email = AsyncMock(side_effect=[None, duplicate])
    user_repo.create_user = AsyncMock(
        side_effect=IntegrityError("INSERT", {}, Exception("unique violation"))
    )
    catalog_repo = Mock()
    catalog_repo.roadmap_exists = AsyncMock(return_value=True)
    service = AuthService(
        db=db,
        settings=Mock(),
        user_repo=user_repo,
        catalog_repo=catalog_repo,
        progress_repo=Mock(),
        gamification=Mock(),
    )

    with pytest.raises(ConflictError) as raised:
        await service.register(
            RegisterRequest(
                name="Learner Name",
                email="learner@example.com",
                password="secure-password",
                interest="web",
            ),
            tz_name=None,
        )

    assert raised.value.field == "email"
    db.rollback.assert_awaited_once()


@pytest.mark.asyncio
async def test_registration_reraises_unrelated_integrity_errors() -> None:
    db = Mock()
    db.rollback = AsyncMock()
    user_repo = Mock()
    user_repo.get_by_email = AsyncMock(return_value=None)
    integrity_error = IntegrityError("INSERT", {}, Exception("other constraint"))
    user_repo.create_user = AsyncMock(side_effect=integrity_error)
    catalog_repo = Mock()
    catalog_repo.roadmap_exists = AsyncMock(return_value=True)
    service = AuthService(
        db=db,
        settings=Mock(),
        user_repo=user_repo,
        catalog_repo=catalog_repo,
        progress_repo=Mock(),
        gamification=Mock(),
    )

    with pytest.raises(IntegrityError) as raised:
        await service.register(
            RegisterRequest(
                name="Learner Name",
                email="learner@example.com",
                password="secure-password",
                interest="web",
            ),
            tz_name=None,
        )

    assert raised.value is integrity_error
    db.rollback.assert_awaited_once()
