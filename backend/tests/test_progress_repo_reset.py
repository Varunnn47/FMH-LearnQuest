import uuid
from types import SimpleNamespace
from unittest.mock import AsyncMock, Mock

import pytest

from app.models.gamification import XPTransaction
from app.repositories.progress_repo import ProgressRepository


@pytest.mark.asyncio
async def test_reset_progress_preserves_xp_ledger_with_reversal() -> None:
    db = Mock()
    db.execute = AsyncMock()
    db.flush = AsyncMock()
    repository = ProgressRepository(db)
    streak = SimpleNamespace(
        total_xp=275,
        current_streak=4,
        best_streak=7,
        last_activity_date=None,
    )
    repository.lock_streak = AsyncMock(return_value=streak)

    await repository.reset_user_progress(uuid.uuid4())

    deleted_tables = {call.args[0].table.name for call in db.execute.await_args_list}
    transaction = db.add.call_args.args[0]
    assert "xp_transactions" not in deleted_tables
    assert isinstance(transaction, XPTransaction)
    assert transaction.amount == -275
    assert transaction.reason == "Progress reset"
    assert streak.total_xp == 0
    assert streak.current_streak == 0
    assert streak.best_streak == 0


@pytest.mark.asyncio
async def test_reset_without_xp_does_not_create_ledger_entry() -> None:
    db = Mock()
    db.execute = AsyncMock()
    db.flush = AsyncMock()
    repository = ProgressRepository(db)
    streak = SimpleNamespace(total_xp=0, current_streak=0, best_streak=0, last_activity_date=None)
    repository.lock_streak = AsyncMock(return_value=streak)

    await repository.reset_user_progress(uuid.uuid4())

    db.add.assert_not_called()
