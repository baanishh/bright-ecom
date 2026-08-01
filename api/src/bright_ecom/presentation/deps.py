from __future__ import annotations

from functools import lru_cache
from typing import Annotated

from fastapi import Depends
from sqlalchemy.orm import Session

from bright_ecom.config import Settings, get_settings
from bright_ecom.infrastructure.database import get_db, get_session_factory
from bright_ecom.infrastructure.security.email_otp import SqlAlchemyRegisterOtpService
from bright_ecom.infrastructure.security.smtp_otp_notifier import (
    NoopRegisterOtpNotifier,
    SmtpRegisterOtpNotifier,
)
from bright_ecom.infrastructure.unit_of_work import SqlAlchemyUnitOfWorkFactory

SessionDep = Annotated[Session, Depends(get_db)]


@lru_cache
def _uow_factory() -> SqlAlchemyUnitOfWorkFactory:
    return SqlAlchemyUnitOfWorkFactory(get_session_factory())


def get_uow_factory() -> SqlAlchemyUnitOfWorkFactory:
    return _uow_factory()


UowFactoryDep = Annotated[SqlAlchemyUnitOfWorkFactory, Depends(get_uow_factory)]


def get_register_otp_service(session: SessionDep, settings: Annotated[Settings, Depends(get_settings)]) -> SqlAlchemyRegisterOtpService:
    return SqlAlchemyRegisterOtpService(
        session=session,
        expiry_minutes=settings.auth_register_otp_expire_minutes,
        max_attempts=settings.auth_register_otp_max_attempts,
        resend_seconds=settings.auth_register_otp_resend_seconds,
        pepper=settings.auth_register_otp_pepper,
        debug_log_codes=settings.auth_register_otp_debug_log,
    )


RegisterOtpServiceDep = Annotated[SqlAlchemyRegisterOtpService, Depends(get_register_otp_service)]


def get_register_otp_notifier(settings: Annotated[Settings, Depends(get_settings)]) -> SmtpRegisterOtpNotifier | NoopRegisterOtpNotifier:
    if not settings.smtp_enabled:
        return NoopRegisterOtpNotifier()
    if not settings.smtp_host:
        raise ValueError("SMTP_HOST is required when SMTP_ENABLED=true")
    return SmtpRegisterOtpNotifier(
        host=settings.smtp_host,
        port=settings.smtp_port,
        username=settings.smtp_user,
        password=settings.smtp_password,
        from_email=settings.smtp_from_email,
        from_name=settings.smtp_from_name,
        use_starttls=settings.smtp_use_starttls,
        use_ssl=settings.smtp_use_ssl,
        timeout_seconds=settings.smtp_timeout_seconds,
    )


RegisterOtpNotifierDep = Annotated[SmtpRegisterOtpNotifier | NoopRegisterOtpNotifier, Depends(get_register_otp_notifier)]
