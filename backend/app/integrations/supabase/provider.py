from abc import ABC, abstractmethod
from dataclasses import dataclass

import jwt
from jwt import PyJWKClient

from app.core.config import Settings
from app.core.exceptions import AppException, UnauthorizedError


@dataclass(frozen=True)
class ExternalIdentity:
    """Verified identity extracted from an external auth provider token."""

    provider: str
    subject: str
    email: str | None
    email_verified: bool
    name: str | None = None


class ExternalAuthProvider(ABC):
    """Abstract authentication provider contract for external identity exchange."""

    provider_name: str

    @abstractmethod
    def verify_access_token(self, token: str) -> ExternalIdentity:
        """Verify an external token and return a trusted ExternalIdentity."""


class SupabaseAuthProvider(ExternalAuthProvider):
    """
    Validates Supabase-issued JWTs (e.g. from Google OAuth via Supabase Auth).

    Supabase JWTs are NEVER interchangeable with LearnQuest's own access tokens:
    they are only accepted at `/api/v1/auth/supabase/exchange` to resolve or
    provision a linked `ExternalAuthAccount` and mint LearnQuest's own JWT pair.
    """

    provider_name = "supabase"

    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._jwks_client: PyJWKClient | None = None
        if settings.supabase_jwks_url:
            self._jwks_client = PyJWKClient(settings.supabase_jwks_url)

    @property
    def is_configured(self) -> bool:
        return bool(
            self._settings.supabase_url
            and (self._settings.supabase_jwks_url or self._settings.supabase_jwt_secret)
        )

    def verify_access_token(self, token: str) -> ExternalIdentity:
        if not self.is_configured:
            raise AppException(
                "Supabase authentication is not configured on this server.",
                status_code=501,
                code="PROVIDER_NOT_CONFIGURED",
            )

        expected_issuer = f"{self._settings.supabase_url.rstrip('/')}/auth/v1"
        try:
            if self._jwks_client is not None:
                signing_key = self._jwks_client.get_signing_key_from_jwt(token)
                payload = jwt.decode(
                    token,
                    signing_key.key,
                    algorithms=["RS256", "ES256"],
                    audience=self._settings.supabase_jwt_audience,
                    issuer=expected_issuer,
                    options={"require": ["sub", "exp", "iat", "iss", "aud"]},
                )
            else:
                payload = jwt.decode(
                    token,
                    self._settings.supabase_jwt_secret,
                    algorithms=["HS256"],
                    audience=self._settings.supabase_jwt_audience,
                    issuer=expected_issuer,
                    options={"require": ["sub", "exp", "iat", "iss", "aud"]},
                )
        except jwt.PyJWTError as exc:
            raise UnauthorizedError("Invalid or expired Supabase token.") from exc

        sub = str(payload.get("sub", "")).strip()
        if not sub:
            raise UnauthorizedError("Supabase token is missing a subject identifier.")

        email_raw = payload.get("email")
        email = str(email_raw).strip().lower() if email_raw else None
        user_meta = payload.get("user_metadata") or {}
        app_meta = payload.get("app_metadata") or {}
        provider_tag = str(app_meta.get("provider") or "google").lower()
        email_verified = bool(
            payload.get("email_confirmed_at")
            or user_meta.get("email_verified")
            or payload.get("email_verified")
        )
        name = user_meta.get("full_name") or user_meta.get("name")

        return ExternalIdentity(
            provider=f"supabase_{provider_tag}",
            subject=sub,
            email=email,
            email_verified=email_verified,
            name=str(name).strip() if name else None,
        )
