# LearnQuest

A guided self-learning web application built by the Future Makers Hub design team, migrated to a modular React + Vite architecture with Supabase authentication and user progress persistence.

## Features

- **Landing page**: Overview of the 5-question level framework, interactive roadmap preview, roadmaps bento grid, progression showcase, and theme switcher.
- **Authentication & Demo Mode**: Supabase Auth (sign up, log in, log out) plus an instant in-memory Demo Account (`demo@learnquest.app`) with sample progress (demo progress is not persisted to Supabase).
- **Guided Roadmaps**: Web Development, UI/UX Design, and AI & Machine Learning — 6 levels each, interactive SVG level map, milestone checklists (+20 XP), level unlock progression (+50 XP), curated resources, tools, and level projects.
- **Projects Directory**: Filter by roadmap, difficulty, status, and keyword search; inspect project briefs and save repository links.
- **Resources Library**: Filter curated resources by roadmap, resource type, saved bookmarks, and keyword search.
- **Daily & Weekly Challenges**: Deterministic daily and weekly challenges, XP breakdown table, and streak tracking.
- **Profile & Gamification**: Levels, XP progress, streaks, 10 unlockable badges, completed project portfolio, profile editor, and progress reset.
- **Dark & Light Theme**: System preference detection plus persistent manual override (`lq_theme`).

## Getting Started

### Prerequisites

- Node.js 22+
- npm 10+
- A Supabase project (optional if you only want to explore Demo Mode)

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

### Supabase Schema Expectations

The frontend expects:
- **`profiles` table**: `id` (UUID, PK referencing `auth.users`), `full_name`, `interest`, `bio`, `github_url`, `created_at` (with RLS allowing authenticated users to select/update their own row, plus a signup trigger creating the row from `raw_user_meta_data`).
- **`user_progress` table**: `user_id` (UUID, PK/unique referencing `auth.users`), `progress` (`jsonb`), `updated_at` (`timestamptz`) (with RLS allowing authenticated users to select/insert/update their own row).

### Development Server

```bash
npm run dev
```

### Tests & Production Build

```bash
npm test
npm run build
npm run preview
```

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
```

## Backup

The original single-file source (`LearnQuest V2.html`) is preserved in the repository root for reference.
