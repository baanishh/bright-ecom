from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any
from uuid import UUID

import jwt

from bright_ecom.config import Settings


def create_access_token(
    *,
    settings: Settings,
    user_id: UUID,
    roles: list[str],
) -> str:
    now = datetime.now(timezone.utc)
    expire = now + timedelta(minutes=settings.jwt_expire_minutes)
    payload: dict[str, Any] = {
        "sub": str(user_id),
        "roles": roles,
        "iat": now,
        "exp": expire,
        "typ": "access",
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_access_token(*, settings: Settings, token: str) -> dict[str, Any]:
    return jwt.decode(
        token,
        settings.jwt_secret,
        algorithms=[settings.jwt_algorithm],
        options={"require": ["exp", "iat", "sub"]},
    )


class JwtAccessTokenService:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def issue(self, user_id: UUID, roles: list[str]) -> str:
        return create_access_token(settings=self._settings, user_id=user_id, roles=roles)

    def parse_user_id(self, token: str) -> UUID:
        try:
            payload = decode_access_token(settings=self._settings, token=token)
            return UUID(payload["sub"])
        except (jwt.PyJWTError, KeyError, ValueError, TypeError) as e:
            raise ValueError("Invalid token payload") from e
