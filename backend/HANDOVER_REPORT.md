# LearnQuest Backend Handover Report

**Audit date:** 2026-12-03  
**Scope:** Existing backend, React frontend, configuration, migrations, tests, and local verification.

## Executive summary

LearnQuest contains a substantial FastAPI backend organized into API, service, repository, schema, model, and integration layers. The frontend now uses the backend for authentication, learning data, and progress mutations while preserving the existing React screens. A non-destructive initial Alembic revision now creates the 24 declared tables and their indexes. PostgreSQL and Docker were unavailable for runtime verification, so backend integration tests, container startup, and browser-to-live-API behavior still need verification.

## Architecture and implemented files

- **Application:** `app/main.py` creates the FastAPI app, configures CORS/security headers, exception handlers, and `/api/v1` routing.
- **Configuration/security:** `app/core/config.py`, `dependencies.py`, `exceptions.py`, `logging.py`, and `security.py` provide environment settings, dependency injection, structured errors, auth throttling, Argon2id password hashing, JWT access tokens, and refresh-token hashing/rotation.
- **Persistence:** `app/database/base.py` and `session.py` define SQLAlchemy 2 async metadata/session handling. `app/database/migrations/env.py` loads model metadata for Alembic.
- **Models:** `app/models/user.py`, `catalog.py`, `progress.py`, and `gamification.py` define the 24 ORM tables described below.
- **Data access:** `app/repositories/user_repo.py`, `catalog_repo.py`, and `progress_repo.py`.
- **Business logic:** `app/services/auth_service.py`, `learning_service.py`, `gamification_service.py`, and `user_service.py`.
- **API:** `app/api/v1/router.py` includes endpoint modules for auth, dashboard, roadmaps, projects, resources, challenges, users, gamification, and health.
- **Contracts/utilities:** `app/schemas/`, `app/utils/`, `app/integrations/supabase/provider.py`, and `scripts/seed.py` / `seed_data.py`.
- **Deployment/docs/tests:** `requirements.txt`, `Dockerfile`, `docker-compose.yml`, `alembic.ini`, `DATABASE_SCHEMA.md`, `FRONTEND_ANALYSIS.md`, and `tests/`.
- The React/Vite app is under `src/`, with screen components, contexts, constants, localStorage services, and a single Vitest suite.

## Feature status

| Area | Status | Evidence / qualification |
|---|---|---|
| Backend architecture and dependency boundaries | **COMPLETE** | Layered API/service/repository/schema/model structure is implemented. |
| Account registration and duplicate handling | **COMPLETE — NEEDS DATABASE VERIFICATION** | Email normalization, Argon2id hashing, pre-checks, and duplicate-race conflict translation are implemented. The race behavior has unit coverage; live PostgreSQL behavior remains unverified. |
| Login and access-token validation | **COMPLETE — NEEDS VERIFICATION** | JWT issuer/audience/type/expiry validation and active-user lookup are implemented; API/database execution was blocked by PostgreSQL being unavailable. |
| Refresh rotation, revocation, and reuse detection | **COMPLETE — NEEDS VERIFICATION** | Opaque refresh values are SHA-256 hashed in storage, rotated by family, and revoked on reuse. |
| Logout and protected-route authorization | **COMPLETE — NEEDS VERIFICATION** | Current-user dependencies protect private endpoints; public profiles omit email/activity logs. |
| Password reset | **PARTIALLY COMPLETE** | `/auth/forgot-password` returns a uniform placeholder message; it does not create reset tokens or send email. The UI now explicitly says no email was sent. |
| Supabase identity preparation | **PARTIALLY COMPLETE** | Provider verification, linking table, and exchange endpoint exist; live Supabase credentials/provider behavior are not configured or verified. |
| Catalog and learning APIs | **COMPLETE — NEEDS VERIFICATION** | Roadmaps, roadmap details, enrollment/visit, milestone toggles, projects, resources, challenges, voting, and dashboard logic are implemented. |
| Profile and progress APIs | **COMPLETE — NEEDS VERIFICATION** | Profile read/update, public profile, reset progress, badge list, and XP history are implemented. Reset now retains XP ledger history and records a negative adjustment transaction. |
| Server-side XP, levels, streaks, and badge rules | **COMPLETE — NEEDS VERIFICATION** | XP values are server-owned; mutations lock streak rows, write transaction records, update activity, and evaluate badge rules. |
| Database models and constraints | **COMPLETE — NEEDS VERIFICATION** | UUID keys, foreign keys, cascades, uniqueness constraints, timestamp columns, and select indexes exist across the 24 models/tables. |
| Alembic schema migrations | **PARTIALLY COMPLETE — NEEDS VERIFICATION** | `0001_initial_schema.py` adds all 24 model tables and 26 indexes. `alembic upgrade head --sql` rendered successfully; an online migration against PostgreSQL is still unverified. Downgrade intentionally refuses to drop the baseline schema. |
| Catalog/demo seed | **COMPLETE — NEEDS VERIFICATION** | Idempotent catalog/demo seeding is implemented; it requires a working migrated database. |
| React API integration | **PARTIALLY COMPLETE — NEEDS VERIFICATION** | Central API client and response adapters are in place. Auth, dashboard, explore, roadmap, projects, resources, challenges, profile, and related mutations now use API endpoints. API behavior was exercised with a test mock, not a live backend. |
| API loading/error/session-refresh UX | **PARTIALLY COMPLETE — NEEDS VERIFICATION** | Loading/error states, configurable base URL, access-token memory storage, session refresh token storage, refresh single-flight, request deduplication, and session-expiry handling are implemented. |
| Docker/development startup | **NEEDS VERIFICATION** | Compose and Dockerfile are configured. The new migration was verified offline, but Docker is unavailable in this environment and PostgreSQL connectivity was refused. |
| Backend tests | **NEEDS VERIFICATION** | 16 tests now exist, including isolated XP-ledger reset and duplicate-registration race tests. The four isolated tests pass; the 12 database-backed tests errored in fixture setup because PostgreSQL refused the connection. |
| Frontend tests/build | **COMPLETE — NEEDS LIVE API VERIFICATION** | All 7 Vitest tests pass against the API mock; `npm run build` succeeds. |
| Runtime/toolchain compatibility | **NEEDS VERIFICATION** | `requirements.txt` uses compatible dependency ranges and the backend virtual environment reports Python 3.15.0; the Docker image is Python 3.12. A Python 3.12 local backend run was not available. |

## Database tables and relationships

The initial migration is intended for a new, empty schema. Any existing database must be inspected and matched to the migration state before running it; do not apply it blindly or reset an existing database. Its downgrade explicitly refuses to drop the baseline schema.

There are 24 declared ORM tables:

- **Identity:** `users`, `user_profiles`, `refresh_tokens`, `external_auth_accounts`.
- **Global catalog:** `roadmaps`, `roadmap_stages`, `roadmap_milestones`, `learning_resources`, `projects`, `challenges`, `upcoming_roadmaps`, `badges`.
- **User-specific progress:** `user_roadmap_enrollments`, `user_milestone_progress`, `user_stage_clears`, `user_project_progress`, `user_saved_resources`, `user_challenge_completions`, `roadmap_votes`.
- **Gamification/activity:** `user_streaks`, `user_activity_days`, `xp_transactions`, `user_badges`, `activity_logs`.

The global catalog is separated from per-user progress. ORM constraints include uniqueness for user/content associations, stage/milestone ordering, refresh-token hashes, and external identities. `UserStreak.total_xp` has a nonnegative check. Test fixtures use a separate `TEST_DATABASE_URL` and refuse to run if it equals `DATABASE_URL`, but tests were not able to connect. The fixture drops/recreates schema and truncates user rows on that test database; do not point it at production or a database containing data to retain.

## Existing API endpoints

All paths below are under `/api/v1`:

- **Health:** `GET /health`.
- **Authentication:** `POST /auth/register`, `/auth/login`, `/auth/demo`, `/auth/refresh`, `/auth/logout`, `/auth/forgot-password`, `/auth/supabase/exchange`; `GET /auth/me`.
- **Users:** `GET /users/me/profile`, `PATCH /users/me/profile`, `POST /users/me/reset-progress`, `GET /users/{user_id}/public-profile`.
- **Dashboard:** `GET /dashboard`.
- **Roadmaps:** `GET /roadmaps`, `/roadmaps/upcoming`, `/roadmaps/{slug}`; `POST /roadmaps`, `/roadmaps/upcoming/{slug}/vote`, `/roadmaps/{slug}/visit`, and `/roadmaps/{slug}/stages/{stage_order}/milestones/{milestone_order}/toggle`. Roadmap creation is intentionally an admin-only `501` placeholder because global curriculum is seed/migration managed.
- **Projects:** `GET /projects`, `/projects/{slug}`; `PATCH /projects/{slug}/progress`.
- **Resources:** `GET /resources`, `/resources/{slug}`; `POST /resources/{slug}/bookmark`.
- **Challenges:** `GET /challenges`; `POST /challenges/complete`.
- **Gamification:** `GET /gamification/badges`, `/gamification/xp-history`.

## Frontend integration status

`src/services/apiClient.js` centralizes API calls, error decoding, access/refresh token handling, request deduplication, and refresh. `AuthContext` performs async login, signup, demo login, logout, session hydration, and progress mutations. The learner-facing pages query backend endpoints and map snake_case response contracts to the existing component data model. Theme preference (`lq_theme`) remains UI-only in local storage; legacy prototype account keys are removed on startup and are not imported. Root `.env.example` configures `VITE_API_BASE_URL`. Marketing landing-page content remains static by design; authentication and learner screens retrieve catalog records from the API.

## Configuration and security observations

- Backend dependencies include FastAPI, SQLAlchemy async, asyncpg, Alembic, Pydantic v2/settings, PyJWT, Argon2, pytest, and HTTPX.
- `backend/.env.example` contains placeholders rather than live credentials. A local `backend/.env` exists and was not read or reproduced in this report.
- CORS has an explicit local-origin allowlist and credentials support. JWT keys have a development fallback; production settings reject known placeholders, but deployment must still provide a strong secret.
- Auth rate limiting uses in-process memory, so it is not shared across workers/replicas and its key buckets are not periodically evicted.
- The generic exception handler returns exception text outside production; production hides it. Keep production mode set correctly.
- Concurrent duplicate signup now rolls back, confirms whether the email was claimed, and returns a conflict without masking unrelated integrity failures.
- Progress reset keeps prior XP transactions and records an explicit negative adjustment for the reset amount; broader ledger behavior still needs database-backed verification.

## Verification run

- `npm test -- --run`: **passed**, 10 tests across two files, including API request coordination, updated password-reset messaging, and API-backed page flows against the test mock.
- `npm run build`: **passed**.
- `backend/.venv/Scripts/python.exe -m pytest tests/test_progress_repo_reset.py tests/test_auth_registration_race.py -q`: **passed**, 4 isolated tests.
- `backend/.venv/Scripts/alembic.exe heads`: **passed**, `0001_initial_schema` is the current head.
- `backend/.venv/Scripts/alembic.exe upgrade head --sql`: **passed**, rendered 25 `CREATE TABLE` statements (24 application tables plus `alembic_version`) and 26 indexes.
- `create_app().openapi()`: **passed**, generated the API schema with 29 paths.
- The 12 existing database-backed tests, online migrations, seed execution, API startup/docs, and browser-to-live-API behavior remain **unverified** because Docker is unavailable and PostgreSQL refused the configured connection.

## Recommended implementation sequence

1. Start Docker/PostgreSQL and verify `alembic upgrade head`, catalog seeding, health, and `/docs` against an empty development database; confirm the test DB is separate before running fixtures.
2. Run the 12 database-backed backend tests and verify duplicate-registration race handling against PostgreSQL.
3. Exercise login/refresh/logout and the main learner flows against the running API; verify real response contracts and server-side progress persistence.
4. Add focused API-client tests for concurrent refresh, expired sessions, and mutation deduplication.
5. Evaluate replacing process-local auth throttling for multi-worker deployments.
6. Configure password reset email delivery before describing the flow as functional; keep the current UI copy explicit until then.
