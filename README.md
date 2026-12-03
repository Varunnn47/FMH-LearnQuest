# LearnQuest

LearnQuest is a guided self-learning application with a React + Vite frontend and a FastAPI backend. User accounts, learning progress, projects, bookmarks, challenges, badges, XP, and streaks are persisted in PostgreSQL.

## Features

- Guided learning roadmaps with milestone progress, resources, and stage projects.
- Project and resource catalogs with search and filtering.
- Daily and weekly challenges, XP, levels, badges, and learning streaks.
- Account registration, login, demo login, rotating refresh tokens, and profile management.
- Responsive interface with persistent light/dark theme preference.

## Requirements

- Node.js 18+ and npm.
- Python 3.12+ for local backend development.
- PostgreSQL 16+, either installed locally or provided with Docker Compose.

## Run with Docker Compose

1. Copy `backend/.env.example` to `backend/.env` and set a unique `JWT_SECRET_KEY` (at least 32 characters). The example includes placeholders, not production credentials.
2. From the `backend` directory, start the database and API:

   ```powershell
   cd backend
   docker compose up --build
   ```

   The API container runs Alembic migrations and the catalog seed script before starting Uvicorn. PostgreSQL is exposed on port `5432`; the API is exposed on port `8000`.
3. In a separate terminal, configure and start the frontend:

   ```powershell
   Copy-Item .env.example .env
   npm install
   npm run dev
   ```

   The frontend uses `VITE_API_BASE_URL`, which defaults to `http://localhost:8000/api/v1`.

The API documentation is available at [http://localhost:8000/docs](http://localhost:8000/docs).

The initial migration is for an empty database. Before applying it to any database that may already contain LearnQuest tables or data, inspect the schema and migration state first; do not run it blindly or reset that database.

## Run services separately

Start PostgreSQL first and ensure its credentials match `DATABASE_URL` and `TEST_DATABASE_URL` in `backend/.env`. Then install and run the backend:

```powershell
cd backend
Copy-Item .env.example .env
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
alembic upgrade head
python -m scripts.seed
uvicorn app.main:app --reload
```

In the repository root, install and run the frontend:

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

If PowerShell reports that `.env` already exists, preserve it and verify its values rather than overwriting it.

## Tests and build

Frontend:

```powershell
npm test
npm run build
```

Backend tests use the isolated database configured by `TEST_DATABASE_URL`:

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest
```

Do not point the backend test suite at a production or data-retaining database; its fixtures recreate the test schema.

## Configuration and data

- Frontend configuration is in the root `.env.example`. Only public Vite settings belong in frontend environment variables.
- Backend configuration is in `backend/.env.example`. Replace the JWT secret and configure database credentials before use.
- Prototype accounts previously stored in browser `localStorage` are not imported. Theme preference remains browser-local; application data is stored by the backend.
- Password reset email delivery is not configured; the interface reports that no email was sent.
- Google authentication through Supabase is reserved for a future integration.

## Project structure

```text
backend/
  app/          # FastAPI API, services, repositories, schemas, SQLAlchemy models
  scripts/      # Catalog seed and database utilities
  tests/        # Backend tests
src/
  components/   # Shared UI components
  context/      # Authentication, theme, modal, and toast state
  hooks/        # API query helpers
  pages/        # Application screens
  services/     # Central API client and theme preference
```

The original single-file source (`LearnQuest V2.html`) is preserved for reference.
