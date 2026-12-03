# LearnQuest Full-Stack QA Report

**Audit date:** 2026-12-03  
**Environment:** Windows, locally installed PostgreSQL 19, React/Vite frontend, FastAPI backend  
**Docker:** Not used

## Executive summary

The application starts against the configured local PostgreSQL database, and its schema matches the SQLAlchemy models. After seeding the previously empty development database, the real frontend and API worked together in a browser for demo sign-in, dashboard loading, Explore, Projects, Resources, Challenges, and Profile.

The existing test suite exposed a validation-error handler bug that returned HTTP 500 and could expose submitted request values. That is fixed. The Explore roadmap cards also used local progress/count calculations rather than the API response; those now use server values. Backend test database protection was strengthened to reject matching database targets even when credentials differ.

**Remaining blockers/limitations:** the checked-in password-reset endpoint does not send reset email; the local `TEST_DATABASE_URL` configuration cannot connect as currently configured; and logout revokes refresh tokens but not already-issued access JWTs.

## Environment and database

- The Windows PostgreSQL service was running. The backend connected directly to `localhost:5432`; no container or Docker-based database was used.
- The configured development database was `learnquest_db`. Its Alembic revision was `0001_initial_schema` (head), and `alembic check` reported **“No new upgrade operations detected.”**
- The database initially had the schema but no catalog or user rows. To make the local app usable and permit live API checks, I ran the existing idempotent `python -m scripts.seed` command. It completed successfully. Current counts: 3 roadmaps, 18 stages, 54 milestones, 18 projects, 58 resources, 15 challenges, 4 upcoming roadmaps, 10 badges, and 1 demo user.
- The configured test database was not usable: its `learnquest_test` database was absent, and the configured `learnquest` role/password could not authenticate. I did not edit the local `backend/.env` or expose credentials. The backend suite was instead run against a uniquely named temporary database created on this same local PostgreSQL instance and dropped after the run.
- Tests use destructive schema recreation on the configured test database. The test fixture now compares host, port, and database name—not full URL text—before allowing that operation.

## Verified functionality

### PostgreSQL, models, and migrations

- Live PostgreSQL connectivity and `/api/v1/health` were verified; health returned `{"status":"ok","database":"connected"}`.
- Alembic current revision and model/schema consistency were verified against the development database.
- Reviewed all SQLAlchemy model files, relationships, constraints, repository operations, and the initial migration. Backend database-backed tests exercised ORM relationships, uniqueness/foreign-key behavior, user progress persistence, and cleanup. No migration drift or model-configuration failure was observed.

### API and authorization

Reviewed route implementations under `backend/app/api/v1/endpoints/`:

- Authentication: registration, login, demo login, refresh, logout, forgot-password placeholder, current-user hydration, and Supabase token exchange.
- Users: private profile read/update, reset-progress, and public profile.
- Roadmaps: list/detail, upcoming list/vote, enrollment/visit, milestone toggle, and the intentionally unsupported admin creation route.
- Projects and resources: list/detail/filter and progress/bookmark updates.
- Challenges: active challenge overview and completion.
- Dashboard, badge list, XP history, and health.

The live API returned successful responses for health, roadmap list/detail, upcoming roadmaps, demo sign-in, `/auth/me`, dashboard, profile, projects list/detail, resources list/detail, challenges, badges, and XP history. Backend tests covered authorization failures, refresh rotation/reuse, logout, protected routes, progress mutations, and database constraints.

### Authentication and sessions

- Passwords use Argon2id. Access JWTs validate signature, issuer, audience, type, and expiration. Refresh tokens are stored as hashes and rotated.
- Demo sign-in and protected dashboard/profile loading were exercised in the browser against the real API. API logout returned 204 and the refresh token was confirmed revoked in PostgreSQL.
- An access JWT already issued before logout remained usable until its expiration. The configured access-token lifetime is 15 minutes; this is a residual revocation limitation, not a failed refresh-token revocation.

### Frontend integration, CORS, and loading/error states

- The frontend base URL is configured through `VITE_API_BASE_URL`; the local setting targets `http://localhost:8000/api/v1`. The backend CORS allowlist includes the local Vite origins.
- A real preflight from `http://localhost:5173` succeeded and returned the matching allow-origin header.
- In the browser, demo sign-in loaded the dashboard and real server data. Explore displayed the API’s roadmap progress and vote counts. Projects, Resources, Challenges, and Profile all loaded without a lingering loading state or alert.
- Frontend tests exercise login, route protection, session refresh, and core interactions using a test-only mock API. The real-browser check confirmed learner pages settled without a loading state or alert; it complements the mocked tests.

### Learning and gamification

- Backend tests verified roadmap enrollment, sequential milestone unlocking, progress persistence, XP awards/reversals, project status/repository updates, resource bookmarks, challenge completion/idempotency, badge awards, streaks, levels, profile updates, and reset-progress.
- The live browser displayed the seeded demo’s dashboard/profile data, including XP, streak, roadmap progress, badges, and completed project details.
- Progress mutations were tested against the temporary PostgreSQL test database to avoid altering demo progress in the development database.

## Bugs found and fixes applied

1. **Validation failures returned 500 in development.** Pydantic error details included non-JSON-serializable values, causing the handler itself to fail. The old payload also included raw input fields, risking disclosure of submitted values. The handler now returns 422 with sanitized location/message/type details only. A regression assertion confirms invalid repository input is not echoed.
2. **Explore roadmap cards could disagree with the backend.** The page omitted `progress_pct` and counts from the API mapping, and the card recomputed progress from local roadmap constants. It now uses the API progress and counts, while preserving the static landing-page fallback.
3. **Project/level counts were conflated on roadmap cards.** The card now displays the API stage count for levels and project count for projects.
4. **Test database protection compared URL strings only.** Equivalent development and test database URLs with different credentials could bypass the fixture’s guard before destructive schema recreation. The guard now compares database host, port, and name; focused tests cover same-target/different-credentials and a separate test database.
5. **The forgot-password test expected the submitted email in the response**, contradicting the non-enumerating placeholder implementation. The test now verifies identical responses for known and unknown addresses. The feature remains intentionally incomplete; see below.

## Failed tests and final validation

An initial backend run produced **2 failures / 14 passes**:

- Invalid repository URL returned 500 instead of 422 — fixed as described above.
- Forgot-password test expected the email address to be echoed — corrected to match the endpoint’s non-enumerating contract.

Final validation:

| Check | Result |
|---|---|
| `npm test` | **11 passed** across 2 test files |
| `npm run build` | **Passed** |
| Backend pytest against isolated local PostgreSQL database | **18 passed** |
| `alembic current` | **Passed**, `0001_initial_schema` |
| `alembic check` | **Passed**, no schema drift |
| Live PostgreSQL health and API smoke checks | **Passed** |
| Browser checks against local frontend/API | **Passed** for dashboard and learner pages |
| CORS preflight | **Passed** for the configured local origin |

Pytest emitted a fixture-loop-scope deprecation warning, and Starlette warned that `HTTP_422_UNPROCESSABLE_ENTITY` is deprecated. Neither caused test failures.

## Security observations

- **Logout does not revoke existing access JWTs.** The refresh-token family is revoked, but a bearer access token already issued before logout remains accepted until its 15-minute expiry. Consider a `jti` denylist/revocation mechanism if immediate access-token invalidation is required.
- **Auth rate limiting is process-local and in-memory.** It is useful for a single development worker but does not provide shared limits across multiple workers or instances. A shared limiter would be needed for scaled production.
- **The refresh token is held in `sessionStorage`.** This limits persistence across browser sessions but remains readable by same-origin JavaScript in an XSS scenario. HttpOnly secure cookies would reduce that exposure, with corresponding CSRF/CORS design changes.
- **The backend has a development JWT-secret fallback.** The active local key was non-default, and production configuration rejects the known placeholder. Production deployment must still provide a strong secret and keep it out of source control.
- The demo account is shared and seeded with sample progress; it should not be used for private/user data.

## Missing or intentionally incomplete functionality

- **Password reset is not implemented.** `POST /auth/forgot-password` returns HTTP 202 but does not create reset tokens or send email. The UI explicitly says no email was sent. Completing this requires reset-token persistence/migration, expiry and single-use validation, email delivery, and a reset-password UI/API flow.
- **Global roadmap creation returns HTTP 501 intentionally.** Curriculum is managed through seed data/versioned migrations, not an admin API.
- **Supabase exchange is backend-only and depends on server configuration.** No frontend OAuth sign-in flow was found.
- The local backend test URL remains misconfigured. It must reference an existing isolated test database and a role/password that can connect. Do not point it at `learnquest_db` or another database containing data to retain.

## Exact files requiring follow-up

### Configuration required for direct backend test runs

- `backend/.env` — correct `TEST_DATABASE_URL` to use an existing dedicated test database and valid local PostgreSQL credentials. This local file was intentionally left unchanged. The suite passed using an isolated temporary database override.

### Feature work, if these capabilities are required

- Password reset: `backend/app/services/auth_service.py`, `backend/app/api/v1/endpoints/auth.py`, `backend/app/schemas/auth.py`, user/auth models and a new Alembic migration, plus `src/pages/AuthPage.jsx`.
- Immediate access-token revocation: `backend/app/core/security.py`, `backend/app/core/dependencies.py`, auth service/repository code, and a persistence model/migration.
- Shared/distributed auth rate limiting: `backend/app/core/security.py` and `backend/app/core/dependencies.py`, with a shared backing store and deployment configuration.
- Supabase frontend flow: `src/pages/AuthPage.jsx`, `src/context/AuthContext.jsx`, and `src/services/apiClient.js`, coordinated with the existing backend exchange endpoint and provider configuration.

## Files changed during this audit

- `backend/app/core/exceptions.py`
- `backend/tests/conftest.py`
- `backend/tests/test_auth.py`
- `backend/tests/test_learning_and_gamification.py`
- `backend/tests/test_test_database_safety.py` (new)
- `src/components/RoadmapCard.jsx`
- `src/pages/ExplorePage.jsx`
- `src/test/learnquest.test.jsx`

The frontend mock API in `src/test/mockApi.js` is test-only. Static roadmap/marketing content remains in `src/constants/roadmaps.js` and is used by the public landing page and compatibility fallbacks; authenticated Explore and learning pages load catalog/progress from the backend.
