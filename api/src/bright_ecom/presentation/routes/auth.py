from __future__ import annotations

from pathlib import Path
import uuid
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, File, Header, HTTPException, Response, UploadFile, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, EmailStr, Field

from bright_ecom.application.use_cases.auth import (
    AdminSetUserActiveIn,
    AuthFlowService,
    ChangePasswordIn,
    InvalidCredentialsError,
    LoginIn,
    RequestChangePasswordOtpIn,
    RequestRegisterOtpIn,
    UpdateProfileIn,
    UpdateProfilePhotoIn,
    ValidateChangePasswordOtpIn,
    ValidateRegisterOtpIn,
    RegisterIn,
    RegistrationError,
    UnauthorizedError,
)
from bright_ecom.config import Settings, get_settings
from bright_ecom.domain.repositories import AuthUserData
from bright_ecom.infrastructure.repositories.user_repository import SqlAlchemyUserAuthRepository
from bright_ecom.infrastructure.security.jwt_tokens import JwtAccessTokenService
from bright_ecom.infrastructure.security.passwords import BcryptPasswordService
from bright_ecom.presentation.deps import RegisterOtpNotifierDep, RegisterOtpServiceDep, SessionDep

router = APIRouter(prefix="/auth", tags=["auth"])
bearer_scheme = HTTPBearer(auto_error=False)


class LoginBody(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class RegisterBody(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    otp_code: str | None = Field(default=None, min_length=6, max_length=6, alias="otpCode")
    name: str = Field(min_length=1, max_length=255)
    phone: str | None = Field(default=None, max_length=50)
    role: Literal["customer", "admin"] = "customer"


class RequestRegisterOtpBody(BaseModel):
    email: EmailStr


class ValidateRegisterOtpBody(BaseModel):
    email: EmailStr
    otp_code: str = Field(min_length=6, max_length=6, alias="otpCode")


class UpdateProfileBody(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    phone: str | None = Field(default=None, max_length=50)


class UpdateProfilePhotoBody(BaseModel):
    profile_image_url: str | None = Field(default=None, alias="profileImageUrl", max_length=2000)


class ChangePasswordBody(BaseModel):
    current_password: str = Field(min_length=1, max_length=128, alias="currentPassword")
    new_password: str = Field(min_length=8, max_length=128, alias="newPassword")
    otp_code: str = Field(min_length=6, max_length=6, alias="otpCode")


class ChangePasswordOtpBody(BaseModel):
    otp_code: str = Field(min_length=6, max_length=6, alias="otpCode")


class AdminUserActiveBody(BaseModel):
    is_active: bool = Field(alias="isActive")


def _auth_flow(
    session: SessionDep,
    settings: Settings,
    register_otp: RegisterOtpServiceDep,
    register_otp_notifier: RegisterOtpNotifierDep,
) -> AuthFlowService:
    return AuthFlowService(
        users=SqlAlchemyUserAuthRepository(session),
        passwords=BcryptPasswordService(),
        tokens=JwtAccessTokenService(settings),
        register_otp=register_otp,
        register_otp_notifier=register_otp_notifier,
        admin_invite_secret=settings.admin_invite_secret,
    )


def _user_payload(user: AuthUserData) -> dict:
    return {
        "id": str(user.id),
        "email": user.email,
        "name": user.name,
        "phone": user.phone,
        "profileImageUrl": user.profile_image_url,
        "roles": user.roles,
    }


@router.post("/login")
def login(
    session: SessionDep,
    body: LoginBody,
    settings: Annotated[Settings, Depends(get_settings)],
    register_otp: RegisterOtpServiceDep,
    register_otp_notifier: RegisterOtpNotifierDep,
) -> dict:
    auth = _auth_flow(session, settings, register_otp, register_otp_notifier)
    try:
        return auth.login(LoginIn(email=body.email, password=body.password))
    except InvalidCredentialsError as e:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(e)) from e


@router.post("/register/request-otp")
def request_register_otp(
    session: SessionDep,
    body: RequestRegisterOtpBody,
    settings: Annotated[Settings, Depends(get_settings)],
    register_otp: RegisterOtpServiceDep,
    register_otp_notifier: RegisterOtpNotifierDep,
) -> dict:
    auth = _auth_flow(session, settings, register_otp, register_otp_notifier)
    try:
        return auth.request_register_otp(RequestRegisterOtpIn(email=body.email))
    except RegistrationError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e)) from e


@router.post("/register/validate-otp")
def validate_register_otp(
    session: SessionDep,
    body: ValidateRegisterOtpBody,
    settings: Annotated[Settings, Depends(get_settings)],
    register_otp: RegisterOtpServiceDep,
    register_otp_notifier: RegisterOtpNotifierDep,
) -> dict:
    auth = _auth_flow(session, settings, register_otp, register_otp_notifier)
    try:
        return auth.validate_register_otp(
            ValidateRegisterOtpIn(
                email=body.email,
                otp_code=body.otp_code,
            )
        )
    except RegistrationError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e)) from e


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(
    session: SessionDep,
    body: RegisterBody,
    response: Response,
    settings: Annotated[Settings, Depends(get_settings)],
    register_otp: RegisterOtpServiceDep,
    register_otp_notifier: RegisterOtpNotifierDep,
    x_admin_invite_secret: Annotated[str | None, Header(alias="X-Admin-Invite-Secret")] = None,
) -> dict:
    auth = _auth_flow(session, settings, register_otp, register_otp_notifier)
    if body.role != "admin" and body.otp_code is None:
        try:
            auth.request_register_otp(RequestRegisterOtpIn(email=body.email))
            response.status_code = status.HTTP_202_ACCEPTED
            return {
                "otpSent": True,
                "requiresOtp": True,
                "message": "OTP sent to your email. Please submit otpCode to complete registration.",
            }
        except RegistrationError as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e)) from e

    try:
        return auth.register(
            RegisterIn(
                email=body.email,
                password=body.password,
                otp_code=body.otp_code,
                name=body.name,
                phone=body.phone,
                role=body.role,
                admin_invite_secret=x_admin_invite_secret,
            )
        )
    except UnauthorizedError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e)) from e
    except RegistrationError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e)) from e


def get_current_user(
    session: SessionDep,
    settings: Annotated[Settings, Depends(get_settings)],
    register_otp: RegisterOtpServiceDep,
    register_otp_notifier: RegisterOtpNotifierDep,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
) -> AuthUserData:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    auth = _auth_flow(session, settings, register_otp, register_otp_notifier)
    try:
        return auth.user_from_token(credentials.credentials)
    except UnauthorizedError as e:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(e)) from e


CurrentUser = Annotated[AuthUserData, Depends(get_current_user)]


@router.get("/me")
def me(current: CurrentUser) -> dict:
    return {"user": _user_payload(current)}


def _assert_admin(current: AuthUserData) -> None:
    if "admin" not in current.roles:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")


@router.get("/admin/users")
def admin_list_users(
    session: SessionDep,
    current: CurrentUser,
    settings: Annotated[Settings, Depends(get_settings)],
    register_otp: RegisterOtpServiceDep,
    register_otp_notifier: RegisterOtpNotifierDep,
) -> dict:
    _assert_admin(current)
    auth = _auth_flow(session, settings, register_otp, register_otp_notifier)
    users = auth.list_users_for_admin(admin_user_id=current.id)
    return {
        "users": [
            {
                "id": str(u.id),
                "email": u.email,
                "name": u.name,
                "phone": u.phone,
                "profileImageUrl": u.profile_image_url,
                "isActive": u.is_active,
                "roles": u.roles,
            }
            for u in users
        ]
    }


@router.patch("/admin/users/{user_id}/active")
def admin_set_user_active(
    user_id: uuid.UUID,
    body: AdminUserActiveBody,
    session: SessionDep,
    current: CurrentUser,
    settings: Annotated[Settings, Depends(get_settings)],
    register_otp: RegisterOtpServiceDep,
    register_otp_notifier: RegisterOtpNotifierDep,
) -> dict:
    _assert_admin(current)
    auth = _auth_flow(session, settings, register_otp, register_otp_notifier)
    try:
        updated = auth.set_user_active_for_admin(
            AdminSetUserActiveIn(
                admin_user_id=current.id,
                target_user_id=user_id,
                is_active=body.is_active,
            )
        )
        return {"user": _user_payload(updated)}
    except UnauthorizedError as e:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(e)) from e
    except RegistrationError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e)) from e


@router.patch("/me")
def update_me(
    session: SessionDep,
    body: UpdateProfileBody,
    current: CurrentUser,
    settings: Annotated[Settings, Depends(get_settings)],
    register_otp: RegisterOtpServiceDep,
    register_otp_notifier: RegisterOtpNotifierDep,
) -> dict:
    auth = _auth_flow(session, settings, register_otp, register_otp_notifier)
    try:
        updated = auth.update_profile(
            UpdateProfileIn(
                user_id=current.id,
                name=body.name,
                phone=body.phone,
            )
        )
        return {"user": _user_payload(updated)}
    except UnauthorizedError as e:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(e)) from e
    except RegistrationError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e)) from e


@router.patch("/me/photo")
def update_me_photo(
    session: SessionDep,
    body: UpdateProfilePhotoBody,
    current: CurrentUser,
    settings: Annotated[Settings, Depends(get_settings)],
    register_otp: RegisterOtpServiceDep,
    register_otp_notifier: RegisterOtpNotifierDep,
) -> dict:
    auth = _auth_flow(session, settings, register_otp, register_otp_notifier)
    try:
        updated = auth.update_profile_photo(
            UpdateProfilePhotoIn(
                user_id=current.id,
                profile_image_url=body.profile_image_url,
            )
        )
        return {"user": _user_payload(updated)}
    except UnauthorizedError as e:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(e)) from e


@router.post("/me/photo/upload")
def upload_me_photo(
    session: SessionDep,
    current: CurrentUser,
    image: Annotated[UploadFile, File(...)],
    settings: Annotated[Settings, Depends(get_settings)],
    register_otp: RegisterOtpServiceDep,
    register_otp_notifier: RegisterOtpNotifierDep,
) -> dict:
    if not image.content_type or not image.content_type.startswith("image/"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only image uploads are allowed")

    data = image.file.read()
    if not data:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Empty file")
    if len(data) > 5 * 1024 * 1024:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Image must be <= 5MB")

    ext = Path(image.filename or "").suffix.lower()
    if ext not in {".jpg", ".jpeg", ".png", ".webp"}:
        ext = ".jpg"

    repo_root = Path(__file__).resolve().parents[5]
    public_dir = repo_root / "web" / "public" / "uploads" / "profiles"
    public_dir.mkdir(parents=True, exist_ok=True)

    filename = f"{current.id}-{uuid.uuid4().hex}{ext}"
    full_path = public_dir / filename
    full_path.write_bytes(data)
    public_url = f"/uploads/profiles/{filename}"

    auth = _auth_flow(session, settings, register_otp, register_otp_notifier)
    try:
        updated = auth.update_profile_photo(
            UpdateProfilePhotoIn(
                user_id=current.id,
                profile_image_url=public_url,
            )
        )
        return {"user": _user_payload(updated)}
    except UnauthorizedError as e:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(e)) from e


@router.post("/change-password")
def change_password(
    session: SessionDep,
    body: ChangePasswordBody,
    current: CurrentUser,
    settings: Annotated[Settings, Depends(get_settings)],
    register_otp: RegisterOtpServiceDep,
    register_otp_notifier: RegisterOtpNotifierDep,
) -> dict:
    auth = _auth_flow(session, settings, register_otp, register_otp_notifier)
    try:
        auth.change_password(
            ChangePasswordIn(
                user_id=current.id,
                current_password=body.current_password,
                new_password=body.new_password,
                otp_code=body.otp_code,
            )
        )
        return {"updated": True}
    except UnauthorizedError as e:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(e)) from e
    except RegistrationError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e)) from e


@router.post("/change-password/request-otp")
def request_change_password_otp(
    session: SessionDep,
    current: CurrentUser,
    settings: Annotated[Settings, Depends(get_settings)],
    register_otp: RegisterOtpServiceDep,
    register_otp_notifier: RegisterOtpNotifierDep,
) -> dict:
    auth = _auth_flow(session, settings, register_otp, register_otp_notifier)
    try:
        return auth.request_change_password_otp(RequestChangePasswordOtpIn(user_id=current.id))
    except UnauthorizedError as e:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(e)) from e
    except RegistrationError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e)) from e


@router.post("/change-password/validate-otp")
def validate_change_password_otp(
    session: SessionDep,
    body: ChangePasswordOtpBody,
    current: CurrentUser,
    settings: Annotated[Settings, Depends(get_settings)],
    register_otp: RegisterOtpServiceDep,
    register_otp_notifier: RegisterOtpNotifierDep,
) -> dict:
    auth = _auth_flow(session, settings, register_otp, register_otp_notifier)
    try:
        return auth.validate_change_password_otp(
            ValidateChangePasswordOtpIn(
                user_id=current.id,
                otp_code=body.otp_code,
            )
        )
    except UnauthorizedError as e:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(e)) from e
    except RegistrationError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e)) from e
