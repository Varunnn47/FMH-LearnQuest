import logging
import sys


class SensitiveDataFilter(logging.Filter):
    """Prevent accidental logging of sensitive credential keys."""

    REDACTED_KEYS = ("password", "token", "secret", "authorization")

    def filter(self, record: logging.LogRecord) -> bool:
        msg = str(record.msg).lower()
        if any(f"{key}=" in msg for key in self.REDACTED_KEYS):
            record.msg = "[REDACTED SENSITIVE LOG ENTRY]"
        return True


def configure_logging(debug: bool = False) -> None:
    """Configure application-wide structured console logging."""
    level = logging.DEBUG if debug else logging.INFO
    handler = logging.StreamHandler(sys.stdout)
    handler.setLevel(level)
    handler.addFilter(SensitiveDataFilter())
    formatter = logging.Formatter(
        fmt="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
        datefmt="%Y-%m-%dT%H:%M:%S%z",
    )
    handler.setFormatter(formatter)

    root = logging.getLogger()
    root.setLevel(level)
    root.handlers.clear()
    root.addHandler(handler)

    # Keep SQLAlchemy engine noise controlled unless debugging
    logging.getLogger("sqlalchemy.engine").setLevel(logging.INFO if debug else logging.WARNING)
