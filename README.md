# LearnQuest

A guided self-learning web application built by the Future Makers Hub design team, migrated to a modular React + Vite architecture while preserving the original design system, interactions, and client-side persistence.

## Features

- **Landing page**: Overview of the 5-question level framework, interactive roadmap preview, roadmaps bento grid, progression showcase, and theme switcher.
- **Authentication (Prototype)**: Sign up, log in, password strength meter, forgot-password flow, and one-click Demo Account (`demo@learnquest.app`) backed by `localStorage` (`lq_users`, `lq_session`).
- **Guided Roadmaps**: Web Development, UI/UX Design, and AI & Machine Learning — 6 levels each, interactive SVG level map, milestone checklists (+20 XP), level unlock progression (+50 XP), curated resources, tools, and level projects.
- **Projects Directory**: Filter by roadmap, difficulty, status, and keyword search; inspect project briefs and save repository links.
- **Resources Library**: Filter 30+ curated resources by roadmap, resource type, saved bookmarks, and keyword search.
- **Daily & Weekly Challenges**: Deterministic daily and weekly challenges, XP breakdown table, and streak tracking.
- **Profile & Gamification**: Levels, XP progress, streaks, 10 unlockable badges, completed project portfolio, profile editor, and progress reset.
- **Dark & Light Theme**: System preference detection plus persistent manual override (`lq_theme`).

## Getting Started

### Prerequisites

- Node.js 18+ (tested on v22.22.3)
- npm 9+ (tested on 10.9.8)

### Installation

```bash
npm install
```

### Environment Configuration

Copy `.env.example` to `.env` if you want to customize environment variables:

```bash
cp .env.example .env
```

See [`.env.example`](.env.example) for available variables. Note that authentication and user progress currently run purely in-browser via `localStorage` (inherited from the original prototype).

### Development Server

```bash
npm run dev
```

### Production Build & Preview

```bash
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
  services/     # localStorage wrapper and prototype auth helpers
  styles/       # Modular CSS preserving original tokens, layout, and responsive rules
  utils/        # Date formatting, XP/level/streak calculations, progress helpers
  App.jsx       # React Router routes, legacy hash redirects, route guards
  main.jsx      # Application entry point
```

## Backup

The original single-file source (`LearnQuest V2.html`) is preserved in the repository root for reference.
