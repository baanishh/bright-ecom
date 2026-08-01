from __future__ import annotations

from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import secrets

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from bright_ecom.application.use_cases.auth import IssuedOtp
from bright_ecom.infrastructure.models import EmailOtpModel


class SqlAlchemyRegisterOtpService:
    PURPOSE_REGISTER = "register"
    PURPOSE_CHANGE_PASSWORD = "change_password"

    def __init__(
        self,
        session: Session,
        expiry_minutes: int = 10,
        max_attempts: int = 5,
        resend_seconds: int = 60,
        pepper: str = "",
        debug_log_codes: bool = True,
    ) -> None:
        self._session = session
        self._expiry_minutes = expiry_minutes
        self._max_attempts = max_attempts
        self._resend_seconds = resend_seconds
        self._pepper = pepper
        self._debug_log_codes = debug_log_codes

    def issue(self, email: str) -> IssuedOtp:
        return self._issue_for_purpose(email=email, purpose=self.PURPOSE_REGISTER)

    def issue_password_change(self, email: str) -> IssuedOtp:
        return self._issue_for_purpose(email=email, purpose=self.PURPOSE_CHANGE_PASSWORD)

    def validate(self, email: str, code: str) -> bool:
        return self._verify(email=email, code=code, consume=False, purpose=self.PURPOSE_REGISTER)

    def validate_password_change(self, email: str, code: str) -> bool:
        return self._verify(email=email, code=code, consume=False, purpose=self.PURPOSE_CHANGE_PASSWORD)

    def consume(self, email: str, code: str) -> bool:
        return self._verify(email=email, code=code, consume=True, purpose=self.PURPOSE_REGISTER)

    def consume_password_change(self, email: str, code: str) -> bool:
        return self._verify(email=email, code=code, consume=True, purpose=self.PURPOSE_CHANGE_PASSWORD)

    def _issue_for_purpose(self, *, email: str, purpose: str) -> IssuedOtp:
        now = datetime.now(timezone.utc)
        self._cleanup(now=now)
        latest = self._latest_active_otp(email=email, now=now, purpose=purpose)
        if latest is not None and (now - latest.created_at).total_seconds() < self._resend_seconds:
            raise ValueError("OTP already sent recently. Please wait before requesting a new code.")
        code = f"{secrets.randbelow(1_000_000):06d}"
        salt = secrets.token_hex(16)
        expires_at = now + timedelta(minutes=self._expiry_minutes)
        self._session.add(
            EmailOtpModel(
                email=email,
                purpose=purpose,
                otp_hash=self._hash_code(code=code, salt=salt),
                salt=salt,
                attempts=0,
                max_attempts=self._max_attempts,
                expires_at=expires_at,
            )
        )
        self._session.flush()
        if self._debug_log_codes:
            print(f"[auth-otp] {purpose} email={email} otp={code} expires_at={expires_at.isoformat()}")
        return IssuedOtp(code=code, expires_at=expires_at)

    def _verify(self, *, email: str, code: str, consume: bool, purpose: str) -> bool:
        now = datetime.now(timezone.utc)
        self._cleanup(now=now)
        row = self._latest_active_otp(email=email, now=now, purpose=purpose)
        if row is None:
            return False
        expected = self._hash_code(code=code, salt=row.salt)
        if not hmac.compare_digest(row.otp_hash, expected):
            row.attempts += 1
            if row.attempts >= row.max_attempts:
                row.used_at = now
            self._session.flush()
            return False
        if consume:
            row.used_at = now
            self._session.flush()
        return True

    def _latest_active_otp(self, *, email: str, now: datetime, purpose: str) -> EmailOtpModel | None:
        stmt = (
            select(EmailOtpModel)
            .where(EmailOtpModel.email == email)
            .where(EmailOtpModel.purpose == purpose)
            .where(EmailOtpModel.used_at.is_(None))
            .where(EmailOtpModel.expires_at > now)
            .order_by(EmailOtpModel.created_at.desc())
            .limit(1)
        )
        return self._session.scalar(stmt)

    def _cleanup(self, *, now: datetime) -> None:
        self._session.execute(
            delete(EmailOtpModel).where(
                (EmailOtpModel.expires_at <= now) | (EmailOtpModel.used_at.is_not(None))
            )
        )
        self._session.flush()

    def _hash_code(self, *, code: str, salt: str) -> str:
        payload = f"{salt}:{code}:{self._pepper}".encode("utf-8")
        return hashlib.sha256(payload).hexdigest()
