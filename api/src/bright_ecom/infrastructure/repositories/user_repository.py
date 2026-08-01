from __future__ import annotations

import uuid
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.orm import Session

from bright_ecom.domain.repositories import AdminUserListItem, AuthUserData, RegisterUserData
from bright_ecom.infrastructure.models import RoleModel, UserModel, UserRoleModel


@dataclass(frozen=True)
class UserWithRoles:
    user: UserModel
    roles: list[str]


def _to_auth_user_data(row: UserWithRoles) -> AuthUserData:
    user = row.user
    return AuthUserData(
        id=user.id,
        email=user.email,
        name=user.name,
        phone=user.phone,
        profile_image_url=user.profile_image_url,
        password_hash=user.password_hash,
        is_active=user.is_active,
        roles=row.roles,
    )


def get_user_by_email(session: Session, email: str) -> UserWithRoles | None:
    email_norm = email.strip().lower()
    stmt = select(UserModel).where(UserModel.email == email_norm)
    user = session.scalar(stmt)
    if user is None:
        return None
    roles = _role_names_for_user(session, user.id)
    return UserWithRoles(user=user, roles=roles)


def get_user_by_id(session: Session, user_id: uuid.UUID) -> UserWithRoles | None:
    user = session.get(UserModel, user_id)
    if user is None:
        return None
    roles = _role_names_for_user(session, user.id)
    return UserWithRoles(user=user, roles=roles)


def _role_names_for_user(session: Session, user_id: uuid.UUID) -> list[str]:
    stmt = (
        select(RoleModel.name)
        .join(UserRoleModel, UserRoleModel.role_id == RoleModel.id)
        .where(UserRoleModel.user_id == user_id)
        .order_by(RoleModel.name)
    )
    return list(session.scalars(stmt).all())


def _resolve_role_ids(session: Session, names: list[str]) -> dict[str, int]:
    stmt = select(RoleModel).where(RoleModel.name.in_(names))
    rows = session.scalars(stmt).all()
    by_name = {r.name: r.id for r in rows}
    missing = [n for n in names if n not in by_name]
    if missing:
        raise ValueError(f"Unknown roles: {', '.join(missing)}")
    return by_name


def create_user_with_roles(
    session: Session,
    *,
    name: str,
    email: str,
    phone: str | None,
    password_hash: str,
    role_names: list[str],
) -> UserWithRoles:
    email_norm = email.strip().lower()
    role_names_norm = sorted({r.strip().lower() for r in role_names if r.strip()})
    if not role_names_norm:
        raise ValueError("At least one role is required")

    user = UserModel(
        id=uuid.uuid4(),
        name=name.strip(),
        email=email_norm,
        phone=phone.strip() if phone else None,
        password_hash=password_hash,
        is_active=True,
    )
    session.add(user)
    session.flush()

    role_ids = _resolve_role_ids(session, role_names_norm)
    for rname in role_names_norm:
        session.add(UserRoleModel(user_id=user.id, role_id=role_ids[rname]))

    session.flush()
    return UserWithRoles(user=user, roles=role_names_norm)


class SqlAlchemyUserAuthRepository:
    def __init__(self, session: Session) -> None:
        self._session = session

    def find_by_email(self, email: str) -> AuthUserData | None:
        row = get_user_by_email(self._session, email)
        if row is None:
            return None
        return _to_auth_user_data(row)

    def find_by_id(self, user_id: uuid.UUID) -> AuthUserData | None:
        row = get_user_by_id(self._session, user_id)
        if row is None:
            return None
        return _to_auth_user_data(row)

    def create_with_roles(self, data: RegisterUserData) -> AuthUserData:
        row = create_user_with_roles(
            self._session,
            name=data.name,
            email=data.email,
            phone=data.phone,
            password_hash=data.password_hash,
            role_names=data.role_names,
        )
        return _to_auth_user_data(row)

    def update_profile(self, user_id: uuid.UUID, *, name: str, phone: str | None) -> AuthUserData | None:
        user = self._session.get(UserModel, user_id)
        if user is None:
            return None
        user.name = name.strip()
        user.phone = phone.strip() if phone else None
        self._session.flush()
        row = get_user_by_id(self._session, user_id)
        return _to_auth_user_data(row) if row else None

    def update_profile_photo(self, user_id: uuid.UUID, *, profile_image_url: str | None) -> AuthUserData | None:
        user = self._session.get(UserModel, user_id)
        if user is None:
            return None
        user.profile_image_url = profile_image_url.strip() if profile_image_url else None
        self._session.flush()
        row = get_user_by_id(self._session, user_id)
        return _to_auth_user_data(row) if row else None

    def update_password_hash(self, user_id: uuid.UUID, *, password_hash: str) -> AuthUserData | None:
        user = self._session.get(UserModel, user_id)
        if user is None:
            return None
        user.password_hash = password_hash
        self._session.flush()
        row = get_user_by_id(self._session, user_id)
        return _to_auth_user_data(row) if row else None

    def list_users(self) -> list[AdminUserListItem]:
        rows = self._session.scalars(select(UserModel).order_by(UserModel.created_at.desc())).all()
        items: list[AdminUserListItem] = []
        for user in rows:
            items.append(
                AdminUserListItem(
                    id=user.id,
                    email=user.email,
                    name=user.name,
                    phone=user.phone,
                    profile_image_url=user.profile_image_url,
                    is_active=user.is_active,
                    roles=_role_names_for_user(self._session, user.id),
                )
            )
        return items

    def set_active(self, user_id: uuid.UUID, *, is_active: bool) -> AuthUserData | None:
        user = self._session.get(UserModel, user_id)
        if user is None:
            return None
        user.is_active = is_active
        self._session.flush()
        row = get_user_by_id(self._session, user_id)
        return _to_auth_user_data(row) if row else None
