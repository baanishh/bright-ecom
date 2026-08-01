from __future__ import annotations

from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    port: int = Field(default=3002, validation_alias="PORT")
    database_url: str = Field(
        default="postgresql+psycopg://bright:bright@127.0.0.1:5432/bright_ecom",
        validation_alias="DATABASE_URL",
    )
    # HS256 signing key — set a long random value in production.
    jwt_secret: str = Field(
        default="dev-jwt-secret-change-me-min-32-chars!!",
        validation_alias="JWT_SECRET",
    )
    jwt_algorithm: str = Field(default="HS256", validation_alias="JWT_ALGORITHM")
    jwt_expire_minutes: int = Field(default=60 * 24 * 7, validation_alias="JWT_EXPIRE_MINUTES")
    auth_register_otp_expire_minutes: int = Field(default=10, validation_alias="AUTH_REGISTER_OTP_EXPIRE_MINUTES")
    auth_register_otp_max_attempts: int = Field(default=5, validation_alias="AUTH_REGISTER_OTP_MAX_ATTEMPTS")
    auth_register_otp_resend_seconds: int = Field(default=60, validation_alias="AUTH_REGISTER_OTP_RESEND_SECONDS")
    auth_register_otp_debug_log: bool = Field(default=True, validation_alias="AUTH_REGISTER_OTP_DEBUG_LOG")
    auth_register_otp_pepper: str = Field(
        default="dev-register-otp-pepper-change-me",
        validation_alias="AUTH_REGISTER_OTP_PEPPER",
    )
    smtp_enabled: bool = Field(default=False, validation_alias="SMTP_ENABLED")
    smtp_host: str | None = Field(default=None, validation_alias="SMTP_HOST")
    smtp_port: int = Field(default=587, validation_alias="SMTP_PORT")
    smtp_user: str | None = Field(default=None, validation_alias="SMTP_USER")
    smtp_password: str | None = Field(default=None, validation_alias="SMTP_PASSWORD")
    smtp_from_email: str = Field(default="no-reply@example.com", validation_alias="SMTP_FROM_EMAIL")
    smtp_from_name: str = Field(default="Bright Ecom", validation_alias="SMTP_FROM_NAME")
    smtp_use_starttls: bool = Field(default=True, validation_alias="SMTP_USE_STARTTLS")
    smtp_use_ssl: bool = Field(default=False, validation_alias="SMTP_USE_SSL")
    smtp_timeout_seconds: int = Field(default=10, validation_alias="SMTP_TIMEOUT_SECONDS")
    # Required (non-empty) to allow `role: "admin"` on POST /api/auth/register, plus matching header.
    admin_invite_secret: str | None = Field(default=None, validation_alias="ADMIN_INVITE_SECRET")


@lru_cache
def get_settings() -> Settings:
    return Settings()
