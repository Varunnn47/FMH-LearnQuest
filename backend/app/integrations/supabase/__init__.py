"""Supabase authentication provider integration module."""

from app.integrations.supabase.provider import (
    ExternalAuthProvider,
    ExternalIdentity,
    SupabaseAuthProvider,
)

__all__ = [
    "ExternalAuthProvider",
    "ExternalIdentity",
    "SupabaseAuthProvider",
]
