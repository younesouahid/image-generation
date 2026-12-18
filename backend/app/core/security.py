import hashlib
import secrets
import uuid

from datetime import datetime, timedelta, timezone

import jwt

from pwdlib import PasswordHash

from app.core.config import get_settings


settings = get_settings()

ALGORITHM = "HS256"
ISSUER = "qwen-creative-studio"
AUDIENCE = "qwen-studio-api"

password_hasher = PasswordHash.recommended()

# Used to reduce timing differences for unknown accounts
DUMMY_PASSWORD_HASH = password_hasher.hash(
    secrets.token_urlsafe(32)
)


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(
    plain_password: str,
    hashed_password: str
) -> bool:

    return password_hasher.verify(
        plain_password,
        hashed_password
    )


def create_access_token(user_id: uuid.UUID) -> str:

    now = datetime.now(timezone.utc)

    payload = {
        "sub": str(user_id),
        "type": "access",
        "iat": now,
        "exp": now + timedelta(
            minutes=settings.access_token_expire_minutes
        ),
        "iss": ISSUER,
        "aud": AUDIENCE,
        "jti": str(uuid.uuid4())
    }

    return jwt.encode(
        payload,
        settings.jwt_secret_key,
        algorithm=ALGORITHM
    )


def decode_access_token(token: str) -> uuid.UUID:

    payload = jwt.decode(
        token,
        settings.jwt_secret_key,
        algorithms=[ALGORITHM],
        issuer=ISSUER,
        audience=AUDIENCE,
        options={
            "require": [
                "sub", "type", "iat", "exp",
                "iss", "aud", "jti"
            ]
        }
    )

    if payload["type"] != "access":
        raise jwt.InvalidTokenError("Invalid token type")

    try:
        return uuid.UUID(payload["sub"])

    except (ValueError, TypeError):
        raise jwt.InvalidTokenError("Invalid subject")


def create_refresh_token() -> str:
    return secrets.token_urlsafe(48)


def hash_refresh_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()