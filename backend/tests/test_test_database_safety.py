import pytest

from tests.conftest import assert_test_database_is_isolated


def test_test_database_guard_rejects_same_host_database_with_different_credentials() -> None:
    test_url = "postgresql+asyncpg://test_user:test_password@localhost:5432/learnquest"
    app_url = "postgresql+asyncpg://app_user:app_password@localhost:5432/learnquest"

    with pytest.raises(RuntimeError, match="Refusing to run tests"):
        assert_test_database_is_isolated(test_url, app_url)


def test_test_database_guard_allows_dedicated_database() -> None:
    test_url = "postgresql+asyncpg://test_user:test_password@localhost:5432/learnquest_test"
    app_url = "postgresql+asyncpg://app_user:app_password@localhost:5432/learnquest"

    assert_test_database_is_isolated(test_url, app_url)
