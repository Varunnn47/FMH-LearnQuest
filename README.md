# LearnQuest

A guided self-learning web application built by the Future Makers Hub design team, featuring a React + Vite frontend integrated with Supabase Auth/Database and an optional Python FastAPI + Alembic backend in `backend/`.

## Features

- **Landing page**: Overview of the 5-question level framework, interactive roadmap preview, roadmaps bento grid, progression showcase, and theme switcher.
- **Authentication**: Supabase Auth (sign up, log in, password reset request, and log out) with persistent profiles and progress.
- **Guided Roadmaps**: Web Development, UI/UX Design, and AI & Machine Learning — 6 levels each, interactive SVG level map, milestone checklists (+20 XP), level unlock progression (+50 XP), curated resources, tools, and level projects.
- **Projects Directory**: Filter by roadmap, difficulty, status, and keyword search; inspect project briefs and save repository links.
- **Resources Library**: Filter curated resources by roadmap, resource type, saved bookmarks, and keyword search.
- **Daily & Weekly Challenges**: Deterministic daily and weekly challenges, XP breakdown table, and streak tracking.
- **Profile & Gamification**: Levels, XP progress, streaks, 10 unlockable badges, completed project portfolio, profile editor, and progress reset.
- **Dark & Light Theme**: System preference detection plus persistent manual override (`lq_theme`).

## Getting Started (Frontend + Supabase)

### Prerequisites

- Node.js 22+
- npm 10+
- A Supabase project with `profiles` and `user_progress` tables

### Installation

```bash
npm install
```

### Environment Configuration

Copy `.env.example` to `.env` and fill in your Supabase project details:

```bash
cp .env.example .env
```

```env
VITE_APP_NAME=LearnQuest
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

### Supabase Schema Expectations (Frontend)

- **`profiles` table**: `id` (UUID, PK referencing `auth.users`), `full_name`, `interest`, `bio`, `github_url`, `created_at` (with RLS allowing authenticated users to select/update their own row, plus a signup trigger creating the row from `raw_user_meta_data`).
- **`user_progress` table**: `user_id` (UUID, PK/unique referencing `auth.users`), `progress` (`jsonb`), `updated_at` (`timestamptz`) (with RLS allowing authenticated users to select/insert/update their own row).

### Development Server, Tests & Build

```bash
npm run dev
npm test
npm run build
npm run preview
```

## Backend (`backend/` — FastAPI + Alembic + Supabase Postgres)

`backend/` contains the Python FastAPI + SQLAlchemy + Alembic service configured to connect directly to Supabase's hosted PostgreSQL (`DATABASE_URL` in `backend/.env`):

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

See [backend/DATABASE_SCHEMA.md](backend/DATABASE_SCHEMA.md) and [backend/app/integrations/supabase/README.md](backend/app/integrations/supabase/README.md) for schema and Supabase JWT exchange details.

## Project Structure

```text
src/
  components/   # Shared UI primitives (Icons, ModalHost, RoadmapMap, RoadmapCard, etc.)
  constants/    # Roadmaps, projects, resources, challenges, XP rules, badges, nav
  context/      # ThemeContext, ToastContext, ModalContext, AuthContext
  layouts/      # AppShell (sidebar, topbar, bottom mobile nav) and AuthLayout
  pages/        # Landing, Auth, Dashboard, Explore, Roadmap, Projects, Resources, Challenges, Profile, NotFound
  services/     # supabaseClient, authService helpers, localStorage wrapper
  styles/       # Modular CSS preserving original tokens, layout, and responsive rules
  test/         # Vitest + React Testing Library integration suite
  utils/        # Date formatting, XP/level/streak calculations, progress helpers
  App.jsx       # React Router routes, legacy hash redirects, route guards
  main.jsx      # Application entry point
backend/
  app/          # FastAPI routers, services, repositories, SQLAlchemy models, Alembic migrations
  scripts/      # Seed scripts
  tests/        # Pytest suite
```

## Backup

The original single-file source (`LearnQuest V2.html`) is preserved in the repository root for reference.
