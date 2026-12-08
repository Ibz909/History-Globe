"""Runtime settings from environment variables (repo-root .env in development; see .env.example)."""

from pathlib import Path
from typing import Literal

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT = Path(__file__).resolve().parents[2]
STATUSES = ("imported", "pending_review", "verified", "disputed", "rejected")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="HG_", env_file=ROOT / ".env", extra="ignore")

    environment: Literal["development", "test", "production"] = "development"
    database_url: str = "postgresql+psycopg://history_globe@127.0.0.1:5432/history_globe"
    # Used only by the test suite (a separate database it creates and migrates).
    test_database_url: str | None = None
    cors_origins: list[str] = ["http://localhost:5173"]
    # Which record statuses the API may return. CLAUDE.md: production exposes `verified` only.
    visible_statuses: list[str] = ["imported", "pending_review", "verified", "disputed"]

    @field_validator("visible_statuses")
    @classmethod
    def known_statuses(cls, value: list[str]) -> list[str]:
        unknown = set(value) - set(STATUSES)
        if unknown:
            raise ValueError(f"unknown statuses: {sorted(unknown)}")
        if "rejected" in value:
            raise ValueError("rejected records are never served")
        return value

    def model_post_init(self, _context: object) -> None:
        if self.environment == "production" and self.visible_statuses != ["verified"]:
            raise ValueError("In production HG_VISIBLE_STATUSES must be ['verified'] (CLAUDE.md)")


settings = Settings()
