from functools import lru_cache
from typing import Annotated

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables and .env."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    app_name: str = "LearnQuest API"
    app_env: str = "development"
    debug: bool = False
    api_v1_prefix: str = "/api/v1"

    database_url: str = Field(
        default="postgresql+asyncpg://learnquest:learnquest@localhost:5432/learnquest"
    )
    test_database_url: str = Field(
        default="postgresql+asyncpg://learnquest:learnquest@localhost:5432/learnquest_test"
    )

    jwt_secret_key: str = Field(
        default="dev-only-insecure-secret-change-in-production-min-32-chars",
        min_length=32,
    )
    jwt_algorithm: str = "HS256"
    jwt_issuer: str = "learnquest-api"
    jwt_audience: str = "learnquest-web"
    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 14

    cors_origins: Annotated[list[str], NoDecode] = Field(
        default_factory=lambda: ["http://localhost:5173", "http://127.0.0.1:5173"]
    )

    auth_rate_limit_requests: int = 30
    auth_rate_limit_window_seconds: int = 60

    # Future Supabase Google Auth integration settings
    supabase_url: str = ""
    supabase_jwt_audience: str = "authenticated"
    supabase_jwks_url: str = ""
    supabase_jwt_secret: str = ""

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: object) -> list[str]:
        if isinstance(value, str):
            raw = value.strip()
            if raw.startswith("["):
                import json

                parsed = json.loads(raw)
                return [str(origin).strip() for origin in parsed if str(origin).strip()]
            return [origin.strip() for origin in raw.split(",") if origin.strip()]
        if isinstance(value, list):
            return [str(origin).strip() for origin in value if str(origin).strip()]
        return ["http://localhost:5173"]

    @field_validator("jwt_secret_key")
    @classmethod
    def validate_secret_in_production(cls, value: str, info) -> str:
        env = str(info.data.get("app_env", "development")).lower()
        if env == "production" and (
            "CHANGE_ME" in value or "dev-only-insecure" in value or len(value) < 32
        ):
            raise ValueError("JWT_SECRET_KEY must be set to a strong secret in production.")
        return value


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
