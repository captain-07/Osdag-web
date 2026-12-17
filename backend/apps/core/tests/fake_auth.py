"""A configurable AuthProvider for tests.

Tests select it with ``override_settings(AUTH_PROVIDER=...FakeAuthProvider)``;
the provider factory instantiates it, and class-level state records tokens and
calls. Reset it in ``setUp`` (or use ``fake_auth_provider`` from ``auth_utils``).
"""

import time

from apps.core.auth.errors import AuthError, ExpiredTokenError, InvalidTokenError
from apps.core.auth.identity import AuthIdentity
from apps.core.auth.provider import AuthProvider


class FakeAuthProvider(AuthProvider):
    tokens: dict[str, AuthIdentity] = {}
    errors: dict[str, AuthError] = {}
    verify_calls: list[tuple[str, bool]] = []
    deleted_subjects: list[str] = []
    delete_error: AuthError | None = None

    @classmethod
    def reset(cls) -> None:
        cls.tokens = {}
        cls.errors = {}
        cls.verify_calls = []
        cls.deleted_subjects = []
        cls.delete_error = None

    @classmethod
    def add_token(
        cls,
        token: str,
        *,
        subject: str,
        email: str | None = None,
        email_verified: bool = False,
        expires_in: int | None = 3600,
        expires_at: int | None = None,
    ) -> AuthIdentity:
        if expires_at is None and expires_in is not None:
            expires_at = int(time.time()) + expires_in
        identity = AuthIdentity(
            subject=subject,
            email=email,
            email_verified=email_verified,
            expires_at=expires_at,
        )
        cls.tokens[token] = identity
        return identity

    @classmethod
    def add_error(cls, token: str, error: AuthError) -> None:
        cls.errors[token] = error

    def verify_token(self, token: str, *, check_revoked: bool = False) -> AuthIdentity:
        type(self).verify_calls.append((token, check_revoked))

        if token in type(self).errors:
            raise type(self).errors[token]

        identity = type(self).tokens.get(token)
        if identity is None:
            raise InvalidTokenError("Unknown test token")
        if identity.is_expired():
            raise ExpiredTokenError("Test token has expired")
        return identity

    def delete_user(self, subject: str) -> None:
        if self.delete_error is not None:
            raise self.delete_error
        type(self).deleted_subjects.append(subject)
