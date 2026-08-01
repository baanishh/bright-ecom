from __future__ import annotations

import bcrypt


def hash_password(plain: str) -> str:
    return bcrypt.hashpw(plain.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), password_hash.encode("utf-8"))
    except ValueError:
        return False


class BcryptPasswordService:
    def hash(self, plain: str) -> str:
        return hash_password(plain)

    def verify(self, plain: str, password_hash: str) -> bool:
        return verify_password(plain, password_hash)
