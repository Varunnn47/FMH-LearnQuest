# Supabase Google Authentication Integration Guide

LearnQuest is pre-architected to add Google OAuth through **Supabase Auth** without changing database schemas or breaking local email/password accounts.

## Architecture Principles

1. **Separate Identity Systems**: Supabase JWTs are validated exclusively at `POST /api/v1/auth/supabase/exchange` via `SupabaseAuthProvider` and are never accepted as LearnQuest API bearer tokens.
2. **No Duplicate Accounts**:
   - First lookup checks `external_auth_accounts` by `(provider, provider_subject)` where `provider_subject` is the verified `sub` claim from the Supabase JWT.
   - If not linked yet and `email_verified` is `true`, LearnQuest matches by normalized `users.email`, links the new `ExternalAuthAccount` row to the existing `User`, and avoids creating duplicate users.
   - If no existing user matches, a new `User` (with `password_hash = NULL`), `UserProfile`, `UserStreak`, and `ExternalAuthAccount` are provisioned atomically.
3. **Never Trust Frontend User IDs**: Only the cryptographically verified Supabase JWT signature, issuer (`${SUPABASE_URL}/auth/v1`), audience (`authenticated`), and expiration are trusted.

## Future Setup Steps

1. In Supabase Dashboard:
   - Enable **Google** under Authentication -> Providers.
   - Copy your Project URL (`https://<project-ref>.supabase.co`).
2. Configure `backend/.env`:
   ```env
   SUPABASE_URL=https://<project-ref>.supabase.co
   SUPABASE_JWT_AUDIENCE=authenticated
   SUPABASE_JWKS_URL=https://<project-ref>.supabase.co/auth/v1/.well-known/jwks.json
   ```
   *(Or set `SUPABASE_JWT_SECRET` if using legacy HS256 project signing keys instead of asymmetric JWKS.)*
3. Configure the React frontend with `@supabase/supabase-js` using only the public anon key (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) — never the service role key.
4. After `supabase.auth.signInWithOAuth({ provider: 'google' })` completes, send the resulting `session.access_token` to `POST /api/v1/auth/supabase/exchange` to receive LearnQuest's own `TokenPair` + `UserSummary` + `ProgressSnapshot`.
