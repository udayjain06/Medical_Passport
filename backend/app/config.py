from __future__ import annotations

import os
import secrets
from pathlib import Path
from typing import Literal

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[1]


def _default_app_env() -> Literal["development", "test", "production"]:
    if os.environ.get("VERCEL_ENV") in {"preview", "production"}:
        return "production"
    return "development"


def _default_document_storage_backend() -> Literal["filesystem", "vercel_blob"]:
    if os.environ.get("VERCEL_ENV") in {"preview", "production"}:
        return "vercel_blob"
    return "filesystem"


def _default_document_max_size_bytes() -> int:
    if os.environ.get("VERCEL_ENV") in {"preview", "production"}:
        # Vercel's standard request body limit is 4.5 MB including multipart overhead.
        return 4 * 1024 * 1024
    return 10 * 1024 * 1024


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: Literal["development", "test", "production"] = Field(default_factory=_default_app_env)
    vercel_env: Literal["development", "preview", "production"] | None = Field(
        default=None, exclude=True
    )
    vercel_blob_store_id: str | None = Field(
        default=None, validation_alias="BLOB_STORE_ID", exclude=True
    )
    demo_mode: bool = False
    secret_key: str = "GENERATE_A_UNIQUE_SECRET_WITH_THE_COMMAND_ABOVE"
    database_url: str = "sqlite:///./medical_passport.db"
    cors_origins: list[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
    ]
    session_ttl_minutes: int = Field(default=720, ge=5, le=10080)
    cookie_secure: bool = False
    auth_rate_limit_count: int = Field(default=10, ge=1, le=1000)
    auth_rate_limit_window_seconds: int = Field(default=600, ge=1, le=86400)
    auth_uniform_response_ms: int = Field(default=150, ge=0, le=2000)
    document_process_rate_limit_count: int = Field(default=10, ge=1, le=1000)
    document_process_rate_limit_window_seconds: int = Field(default=600, ge=1, le=86400)
    redis_url: str | None = None
    document_storage_path: Path = BACKEND_DIR / "private_uploads"
    document_storage_backend: Literal["filesystem", "vercel_blob"] = Field(
        default_factory=_default_document_storage_backend
    )
    document_max_size_bytes: int = Field(
        default_factory=_default_document_max_size_bytes,
        ge=1024,
        le=100 * 1024 * 1024,
    )
    request_max_size_bytes: int = Field(default=12 * 1024 * 1024, ge=1024, le=100 * 1024 * 1024)
    malware_scan: Literal["off", "clamav"] = "off"
    clamav_host: str = "127.0.0.1"
    clamav_port: int = Field(default=3310, ge=1, le=65535)
    clamav_timeout_seconds: int = Field(default=5, ge=1, le=120)
    public_app_url: str = "http://localhost:3000"
    # Number of trusted reverse proxies in front of the API (Next.js proxy = 1). 0 = use socket IP.
    trusted_proxy_count: int = Field(default=0, ge=0, le=5)
    # Fernet key (urlsafe base64, 32 bytes). Required in production; encrypts stored documents.
    document_encryption_key: str | None = None
    # Ordered key list: first key encrypts new values; all listed keys decrypt existing values.
    document_encryption_keys: list[str] = Field(default_factory=list)
    emergency_max_hours: int = Field(default=8760, ge=1, le=87600)
    emergency_access_rate_per_minute: int = Field(default=30, ge=1, le=1000)
    email_provider: Literal["console", "smtp", "resend"] = "console"
    email_from: str = "Medical Passport <noreply@example.invalid>"
    smtp_host: str | None = None
    smtp_port: int = Field(default=587, ge=1, le=65535)
    smtp_username: str | None = None
    smtp_password: str | None = None
    smtp_starttls: bool = True
    smtp_use_ssl: bool = False
    resend_api_key: str | None = None
    email_test_hook_enabled: bool = False
    medical_ai_endpoint: str | None = None
    medical_ai_api_key: str | None = None
    medical_ai_model: str | None = None

    @model_validator(mode="after")
    def validate_production_security(self) -> Settings:
        placeholder = "GENERATE_A_UNIQUE_SECRET_WITH_THE_COMMAND_ABOVE"
        if self.vercel_env in {"preview", "production"}:
            if self.app_env != "production":
                raise ValueError("APP_ENV must be production on Vercel Preview and Production")
            if self.document_storage_backend != "vercel_blob":
                raise ValueError("DOCUMENT_STORAGE_BACKEND=vercel_blob is required on Vercel")
            if not self.vercel_blob_store_id:
                raise ValueError("BLOB_STORE_ID must be set for Vercel private document storage")
            if self.document_max_size_bytes > 4 * 1024 * 1024:
                raise ValueError("DOCUMENT_MAX_SIZE_BYTES must not exceed 4 MiB on Vercel")
        if self.app_env == "production":
            if self.demo_mode:
                raise ValueError("DEMO_MODE must be false in production")
            if "secret_key" not in self.model_fields_set:
                raise ValueError("SECRET_KEY must be explicitly configured in production")
            if len(self.secret_key) < 32 or self.secret_key == placeholder:
                raise ValueError("SECRET_KEY must be a unique value of at least 32 characters")
            if not self.cookie_secure:
                raise ValueError("COOKIE_SECURE must be true in production")
            encryption_keys = self.get_document_encryption_keys()
            if not encryption_keys:
                raise ValueError(
                    "DOCUMENT_ENCRYPTION_KEYS or DOCUMENT_ENCRYPTION_KEY is required in production"
                )
            try:
                from cryptography.fernet import Fernet

                for encryption_key in encryption_keys:
                    Fernet(encryption_key.encode())
            except Exception:
                raise ValueError("All document encryption keys must be valid Fernet keys") from None
            if any(not o.startswith("https://") for o in self.cors_origins):
                raise ValueError("CORS_ORIGINS must be explicit https origins in production")
            if not self.public_app_url.startswith("https://"):
                raise ValueError("PUBLIC_APP_URL must use https in production")
            if not self.database_url.startswith("postgresql+psycopg://"):
                raise ValueError("Production DATABASE_URL must use the PostgreSQL psycopg driver")
            if not self.redis_url:
                raise ValueError("REDIS_URL is required in production")
            if self.trusted_proxy_count < 1:
                raise ValueError("TRUSTED_PROXY_COUNT must be at least 1 in production")
            if self.email_provider == "console":
                raise ValueError("EMAIL_PROVIDER=console is allowed only outside production")
            if self.email_provider == "smtp" and not self.smtp_host:
                raise ValueError("SMTP_HOST is required when EMAIL_PROVIDER=smtp")
            if self.email_provider == "smtp" and not self.smtp_use_ssl and not self.smtp_starttls:
                raise ValueError("Production SMTP delivery must use TLS")
            if self.email_provider == "resend" and not self.resend_api_key:
                raise ValueError("RESEND_API_KEY is required when EMAIL_PROVIDER=resend")
            if self.email_test_hook_enabled:
                raise ValueError("EMAIL_TEST_HOOK_ENABLED must be false in production")
            if self.malware_scan != "clamav":
                raise ValueError("MALWARE_SCAN=clamav is required in production")
        elif self.secret_key == placeholder:
            # The example value is deliberately unusable as a real signing key.
            self.secret_key = secrets.token_urlsafe(48)
        return self

    def get_document_encryption_keys(self) -> list[str]:
        keys = list(self.document_encryption_keys)
        if self.document_encryption_key and self.document_encryption_key not in keys:
            keys.append(self.document_encryption_key)
        return keys


settings = Settings()
