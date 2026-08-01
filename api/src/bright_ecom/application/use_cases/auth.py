from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
import re
from typing import Protocol
from uuid import UUID

from bright_ecom.domain.repositories import AdminUserListItem, AuthUserData, IUserAuthRepository, RegisterUserData


class InvalidCredentialsError(ValueError):
    pass


class UnauthorizedError(ValueError):
    pass


class RegistrationError(ValueError):
    pass


class PasswordService(Protocol):
    def hash(self, plain: str) -> str: ...

    def verify(self, plain: str, password_hash: str) -> bool: ...


class AccessTokenService(Protocol):
    def issue(self, user_id: UUID, roles: list[str]) -> str: ...

    def parse_user_id(self, token: str) -> UUID: ...


class RegisterOtpService(Protocol):
    def issue(self, email: str) -> "IssuedOtp": ...

    def validate(self, email: str, code: str) -> bool: ...

    def consume(self, email: str, code: str) -> bool: ...

    def issue_password_change(self, email: str) -> "IssuedOtp": ...

    def validate_password_change(self, email: str, code: str) -> bool: ...

    def consume_password_change(self, email: str, code: str) -> bool: ...


class RegisterOtpNotifier(Protocol):
    def send_register_otp(self, email: str, otp_code: str, expires_at: datetime) -> None: ...

    def send_change_password_otp(self, email: str, otp_code: str, expires_at: datetime) -> None: ...


@dataclass
class IssuedOtp:
    code: str
    expires_at: datetime


@dataclass
class LoginIn:
    email: str
    password: str


@dataclass
class RegisterIn:
    email: str
    password: str
    name: str
    phone: str | None
    role: str
    otp_code: str | None
    admin_invite_secret: str | None


@dataclass
class RequestRegisterOtpIn:
    email: str


@dataclass
class ValidateRegisterOtpIn:
    email: str
    otp_code: str


@dataclass
class UpdateProfileIn:
    user_id: UUID
    name: str
    phone: str | None


@dataclass
class UpdateProfilePhotoIn:
    user_id: UUID
    profile_image_url: str | None


@dataclass
class ChangePasswordIn:
    user_id: UUID
    current_password: str
    new_password: str
    otp_code: str


@dataclass
class RequestChangePasswordOtpIn:
    user_id: UUID


@dataclass
class ValidateChangePasswordOtpIn:
    user_id: UUID
    otp_code: str


@dataclass
class AdminSetUserActiveIn:
    admin_user_id: UUID
    target_user_id: UUID
    is_active: bool


class AuthFlowService:
    def __init__(
        self,
        users: IUserAuthRepository,
        passwords: PasswordService,
        tokens: AccessTokenService,
        register_otp: RegisterOtpService,
        register_otp_notifier: RegisterOtpNotifier,
        admin_invite_secret: str | None,
    ) -> None:
        self._users = users
        self._passwords = passwords
        self._tokens = tokens
        self._register_otp = register_otp
        self._register_otp_notifier = register_otp_notifier
        self._admin_invite_secret = (admin_invite_secret or "").strip()

    def login(self, data: LoginIn) -> dict:
        user = self._users.find_by_email(data.email)
        if user is None or not user.is_active:
            raise InvalidCredentialsError("Invalid email or password")
        if not self._passwords.verify(data.password, user.password_hash):
            raise InvalidCredentialsError("Invalid email or password")
        return self._token_bundle(user)

    def request_register_otp(self, data: RequestRegisterOtpIn) -> dict:
        email = self._normalize_email(data.email)
        if self._users.find_by_email(email) is not None:
            raise RegistrationError("Email already registered")
        try:
            issued = self._register_otp.issue(email)
            self._register_otp_notifier.send_register_otp(
                email=email,
                otp_code=issued.code,
                expires_at=issued.expires_at,
            )
        except ValueError as e:
            raise RegistrationError(str(e)) from e
        return {"otpSent": True}

    def validate_register_otp(self, data: ValidateRegisterOtpIn) -> dict:
        email = self._normalize_email(data.email)
        code = self._normalize_otp_code(data.otp_code)
        return {"valid": self._register_otp.validate(email, code)}

    def register(self, data: RegisterIn) -> dict:
        email = self._normalize_email(data.email)
        role = data.role.strip().lower()
        if role not in {"customer", "admin"}:
            raise RegistrationError("Invalid role")
        if role != "admin":
            self._assert_otp_code_consumed(email=email, otp_code=data.otp_code)
        self._assert_admin_register_allowed(role, data.admin_invite_secret)
        role_names = ["admin"] if role == "admin" else ["customer"]

        password_hash = self._passwords.hash(data.password)
        try:
            user = self._users.create_with_roles(
                RegisterUserData(
                    name=data.name,
                    email=email,
                    phone=data.phone,
                    password_hash=password_hash,
                    role_names=role_names,
                )
            )
        except ValueError as e:
            raise RegistrationError(str(e)) from e
        return self._token_bundle(user)

    def user_from_token(self, token: str) -> AuthUserData:
        try:
            user_id = self._tokens.parse_user_id(token)
        except ValueError as e:
            raise UnauthorizedError("Invalid or expired token") from e
        user = self._users.find_by_id(user_id)
        if user is None or not user.is_active:
            raise UnauthorizedError("User not found or inactive")
        return user

    def update_profile(self, data: UpdateProfileIn) -> AuthUserData:
        if len(data.name.strip()) < 1:
            raise RegistrationError("Name is required")
        user = self._users.update_profile(
            data.user_id,
            name=data.name,
            phone=data.phone,
        )
        if user is None:
            raise UnauthorizedError("User not found or inactive")
        return user

    def update_profile_photo(self, data: UpdateProfilePhotoIn) -> AuthUserData:
        user = self._users.update_profile_photo(
            data.user_id,
            profile_image_url=data.profile_image_url,
        )
        if user is None:
            raise UnauthorizedError("User not found or inactive")
        return user

    def change_password(self, data: ChangePasswordIn) -> None:
        if len(data.new_password) < 8:
            raise RegistrationError("New password must be at least 8 characters")
        user = self._users.find_by_id(data.user_id)
        if user is None or not user.is_active:
            raise UnauthorizedError("User not found or inactive")
        otp_code = self._normalize_otp_code(data.otp_code)
        if not self._register_otp.consume_password_change(user.email, otp_code):
            raise RegistrationError("Invalid or expired OTP code")
        if not self._passwords.verify(data.current_password, user.password_hash):
            raise UnauthorizedError("Current password is incorrect")
        new_hash = self._passwords.hash(data.new_password)
        updated = self._users.update_password_hash(data.user_id, password_hash=new_hash)
        if updated is None:
            raise UnauthorizedError("User not found or inactive")

    def request_change_password_otp(self, data: RequestChangePasswordOtpIn) -> dict:
        user = self._users.find_by_id(data.user_id)
        if user is None or not user.is_active:
            raise UnauthorizedError("User not found or inactive")
        try:
            issued = self._register_otp.issue_password_change(user.email)
            self._register_otp_notifier.send_change_password_otp(
                email=user.email,
                otp_code=issued.code,
                expires_at=issued.expires_at,
            )
        except ValueError as e:
            raise RegistrationError(str(e)) from e
        return {"otpSent": True}

    def validate_change_password_otp(self, data: ValidateChangePasswordOtpIn) -> dict:
        user = self._users.find_by_id(data.user_id)
        if user is None or not user.is_active:
            raise UnauthorizedError("User not found or inactive")
        code = self._normalize_otp_code(data.otp_code)
        return {"valid": self._register_otp.validate_password_change(user.email, code)}

    def list_users_for_admin(self, *, admin_user_id: UUID) -> list[AdminUserListItem]:
        admin_user = self._users.find_by_id(admin_user_id)
        if admin_user is None or not admin_user.is_active:
            raise UnauthorizedError("User not found or inactive")
        if "admin" not in admin_user.roles:
            raise UnauthorizedError("Admin access required")
        return [user for user in self._users.list_users() if "admin" not in user.roles]

    def set_user_active_for_admin(self, data: AdminSetUserActiveIn) -> AuthUserData:
        admin_user = self._users.find_by_id(data.admin_user_id)
        if admin_user is None or not admin_user.is_active:
            raise UnauthorizedError("User not found or inactive")
        if "admin" not in admin_user.roles:
            raise UnauthorizedError("Admin access required")
        if admin_user.id == data.target_user_id and not data.is_active:
            raise RegistrationError("You cannot block your own admin account")
        target_user = self._users.find_by_id(data.target_user_id)
        if target_user is None:
            raise RegistrationError("Target user not found")
        if "admin" in target_user.roles:
            raise RegistrationError("Admin accounts cannot be blocked or unblocked from this screen")
        updated = self._users.set_active(data.target_user_id, is_active=data.is_active)
        if updated is None:
            raise RegistrationError("Target user not found")
        return updated

    @staticmethod
    def _normalize_email(email: str) -> str:
        return email.strip().lower()

    @staticmethod
    def _normalize_otp_code(otp_code: str) -> str:
        code = otp_code.strip()
        if not re.fullmatch(r"\d{6}", code):
            raise RegistrationError("OTP code must be a 6-digit number")
        return code

    def _assert_otp_code_consumed(self, *, email: str, otp_code: str | None) -> None:
        if otp_code is None:
            raise RegistrationError("OTP code is required")
        code = self._normalize_otp_code(otp_code)
        if not self._register_otp.consume(email, code):
            raise RegistrationError("Invalid or expired OTP code")

    def _assert_admin_register_allowed(self, role: str, invite_secret: str | None) -> None:
        if role != "admin":
            return
        if not self._admin_invite_secret:
            raise UnauthorizedError("Admin self-registration is disabled.")
        if (invite_secret or "").strip() != self._admin_invite_secret:
            raise UnauthorizedError("Invalid admin registration secret.")

    def _token_bundle(self, user: AuthUserData) -> dict:
        token = self._tokens.issue(user.id, user.roles)
        return {
            "accessToken": token,
            "tokenType": "bearer",
            "user": self._user_payload(user),
        }

    @staticmethod
    def _user_payload(user: AuthUserData) -> dict:
        return {
            "id": str(user.id),
            "email": user.email,
            "name": user.name,
            "phone": user.phone,
            "profileImageUrl": user.profile_image_url,
            "roles": user.roles,
        }
