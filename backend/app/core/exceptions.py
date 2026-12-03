import logging
from typing import Any

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

logger = logging.getLogger(__name__)


class AppException(Exception):
    """Base application error mapped cleanly to structured JSON responses."""

    def __init__(
        self,
        message: str,
        status_code: int = status.HTTP_400_BAD_REQUEST,
        code: str = "BAD_REQUEST",
        field: str | None = None,
        headers: dict[str, str] | None = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.code = code
        self.field = field
        self.headers = headers


class BadRequestError(AppException):
    def __init__(self, message: str, field: str | None = None) -> None:
        super().__init__(message, status.HTTP_400_BAD_REQUEST, "BAD_REQUEST", field=field)


class UnauthorizedError(AppException):
    def __init__(
        self,
        message: str = "Authentication required.",
        field: str | None = None,
    ) -> None:
        super().__init__(
            message,
            status.HTTP_401_UNAUTHORIZED,
            "UNAUTHORIZED",
            field=field,
            headers={"WWW-Authenticate": "Bearer"},
        )


class ForbiddenError(AppException):
    def __init__(self, message: str = "You do not have permission for this action.") -> None:
        super().__init__(message, status.HTTP_403_FORBIDDEN, "FORBIDDEN")


class NotFoundError(AppException):
    def __init__(self, message: str = "Requested resource was not found.") -> None:
        super().__init__(message, status.HTTP_404_NOT_FOUND, "NOT_FOUND")


class ConflictError(AppException):
    def __init__(self, message: str, field: str | None = None) -> None:
        super().__init__(message, status.HTTP_409_CONFLICT, "CONFLICT", field=field)


class RateLimitExceededError(AppException):
    def __init__(self, retry_after: int = 60) -> None:
        super().__init__(
            "Too many requests. Please wait a moment and try again.",
            status.HTTP_429_TOO_MANY_REQUESTS,
            "RATE_LIMITED",
            headers={"Retry-After": str(retry_after)},
        )


def _error_payload(code: str, message: str, field: str | None = None, details: Any = None) -> dict:
    payload: dict[str, Any] = {"error": {"code": code, "message": message}}
    if field:
        payload["error"]["field"] = field
    if details is not None:
        payload["error"]["details"] = details
    return payload


def register_exception_handlers(app: FastAPI, is_production: bool = False) -> None:
    """Attach global exception handlers to FastAPI application."""

    @app.exception_handler(AppException)
    async def app_exception_handler(_request: Request, exc: AppException) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content=_error_payload(exc.code, exc.message, field=exc.field),
            headers=exc.headers,
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(
        _request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        first = exc.errors()[0] if exc.errors() else {}
        loc = first.get("loc", [])
        field = str(loc[-1]) if loc else None
        msg = first.get("msg", "Invalid input data.")
        details = None
        if not is_production:
            details = [
                {
                    "loc": list(error.get("loc", [])),
                    "msg": error.get("msg", "Invalid input data."),
                    "type": error.get("type", "value_error"),
                }
                for error in exc.errors()
            ]
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content=_error_payload("VALIDATION_ERROR", msg, field=field, details=details),
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(_request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled server exception: %s", type(exc).__name__)
        message = "An unexpected internal error occurred." if is_production else str(exc)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content=_error_payload("INTERNAL_ERROR", message),
        )
