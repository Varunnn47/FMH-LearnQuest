# LearnQuest — Frontend Reverse-Engineering & Integration Analysis

> **Implementation status:** The inventory and recommendations below preserve the pre-integration frontend audit as a record of the original prototype. Since that audit, auth and learner-facing screens have been connected to the FastAPI API, a centralized API client and schema adapters have been added, and frontend coverage now uses mocked API responses. The detailed current state and verification limits are in [HANDOVER_REPORT.md](./HANDOVER_REPORT.md); consult it rather than treating the historical localStorage descriptions or proposed integration steps below as current.

## 1. Complete List of Frontend Features

LearnQuest is a React 19 + Vite + React Router v7 single-page application designed around a guided, gamified self-learning workflow across three active learning tracks (**Web Development**, **UI/UX Design**, **AI and Machine Learning**).

### Public & Marketing Features
- **Landing Page (`/`, `/home`)** ([LandingPage.jsx](file:///c:/Users/Adithya%20S%20Poojary/Documents/Developer/Projects/FMH-LearnQuest/src/pages/LandingPage.jsx)):
  - Sticky navigation bar with section smooth-scrolling (`#how`, `#roadmaps`, `#progress`), theme toggle, and auth-aware CTAs (`Open dashboard` vs `Log in` / `Get started`).
  - Hero section with an interactive-looking static preview of the Web Development Level 3 roadmap (`RoadmapMap`), floating badge/streak cards, and primary CTAs.
  - "Every level answers five questions" breakdown (`FIVE` framework).
  - "Three roadmaps to start" bento grid (`RoadmapCard` with `MiniRoute` progress indicators when logged in) and "Coming next" cards (`COMING`).
  - "Progress you can see" gamification preview (level progress bar, 7-day streak strip, sample badges).
  - Bottom CTA card with a one-click **"Try the demo"** button (`loginDemo`).
- **Theme System** ([ThemeContext.jsx](file:///c:/Users/Adithya%20S%20Poojary/Documents/Developer/Projects/FMH-LearnQuest/src/context/ThemeContext.jsx)):
  - Light/dark theme switcher persisted in `localStorage` (`lq_theme`), falling back to `prefers-color-scheme: dark`.
- **Legacy Redirects & 404** ([App.jsx](file:///c:/Users/Adithya%20S%20Poojary/Documents/Developer/Projects/FMH-LearnQuest/src/App.jsx), [NotFoundPage.jsx](file:///c:/Users/Adithya%20S%20Poojary/Documents/Developer/Projects/FMH-LearnQuest/src/pages/NotFoundPage.jsx)):
  - Hash redirects (`#home`, `#roadmap-<id>`, `#login`, etc.) and legacy path redirects (`/roadmap-<id>` → `/roadmap/<id>`).
  - 404 page with context-aware return link (`/dashboard` when authenticated, `/` when guest).

### Authentication Features
- **Login (`/login`)** ([AuthPage.jsx](file:///c:/Users/Adithya%20S%20Poojary/Documents/Developer/Projects/FMH-LearnQuest/src/pages/AuthPage.jsx)):
  - Email + password validation, password visibility toggle, redirect-back (`redirectNext` / `location.state.from`), auth notice banner (`"Log in to continue."`), and one-click **"Try the demo account"** button.
- **Sign Up (`/signup`)**:
  - Full name (min 2 chars), email regex validation, password (min 8 chars) with 5-tier strength meter, starting roadmap selector (`web`, `uiux`, `ai`).
- **Forgot Password (`/forgot`)**:
  - Email validation and confirmation state (`Check your inbox`). Currently notes it is a prototype without email delivery.
- **Logout Confirmation Modal** ([ModalHost.jsx](file:///c:/Users/Adithya%20S%20Poojary/Documents/Developer/Projects/FMH-LearnQuest/src/components/ModalHost.jsx)):
  - Accessible modal with focus trap and Escape handling; redirects to `/` on confirmation.

### Authenticated Application Shell & Pages
- **AppShell** ([AppShell.jsx](file:///c:/Users/Adithya%20S%20Poojary/Documents/Developer/Projects/FMH-LearnQuest/src/layouts/AppShell.jsx)):
  - Persistent sidebar navigation (desktop), topbar with live Level + XP progress bar chip (`LVL = 250 XP/level`), active streak chip, theme switcher, account dropdown menu, and bottom mobile navigation bar.
- **Dashboard (`/dashboard`)** ([DashboardPage.jsx](file:///c:/Users/Adithya%20S%20Poojary/Documents/Developer/Projects/FMH-LearnQuest/src/pages/DashboardPage.jsx)):
  - Personalized greeting, "Continue where you left off" hero card (pointing to the next uncompleted milestone in `lastRm` or `interest`, or completion state if 100%).
  - "Your roadmaps" overview list with per-roadmap completion percentage.
  - "Projects in progress" list with quick modal inspection (`openModal({ type: 'project', id })`).
  - Current Level + XP progress card (`TITLES` from Newcomer to Trailblazer).
  - 7-day activity streak strip (`days` map + `streak` calculation).
  - "Today's challenge" card with one-click completion (+30 XP).
  - Earned Badges summary (up to 4 most recently unlocked).
  - Recent Activity feed (up to 5 most recent events).
- **Explore (`/explore`)** ([ExplorePage.jsx](file:///c:/Users/Adithya%20S%20Poojary/Documents/Developer/Projects/FMH-LearnQuest/src/pages/ExplorePage.jsx)):
  - Active roadmap cards with level progress and entry links.
  - "Coming next" upcoming roadmaps (`android`, `security`, `data`, `cloud`) with toggleable user votes (`Vote for this` / `Voted`).
- **Roadmap Detail (`/roadmap/:id`)** ([RoadmapPage.jsx](file:///c:/Users/Adithya%20S%20Poojary/Documents/Developer/Projects/FMH-LearnQuest/src/pages/RoadmapPage.jsx)):
  - Automatically marks roadmap as visited (`lastRm`, `started[rid] = 1`).
  - Interactive SVG winding path (`RoadmapMap.jsx`) displaying 6 levels with `done`, `cur`, and `lock` states.
  - Sequential stage locking: Level `i > 0` unlocks only when all milestones of Level `i - 1` are completed.
  - Five-question stage detail panel:
    1. *What should I learn?* — Milestone checkboxes (+20 XP each; completing all milestones in a stage awards +50 XP stage clear bonus; unchecking reverses XP and stage clear).
    2. *Where can I learn it?* — Curated external links with resource type pills (`Docs`, `Tutorial`, `Course`, `Video`, `Interactive`, `Book`) and bookmark toggles.
    3. *What should I explore?* — Tool chips for that level.
    4. *What's next?* — Guidance text and "Go to Level N+1" button when unlocked.
    5. *What should I build?* — Stage project card with status (`todo`, `progress`, `done`), inline `ProjectActions`, and "View details" modal trigger.
- **Projects Directory (`/projects`)** ([ProjectsPage.jsx](file:///c:/Users/Adithya%20S%20Poojary/Documents/Developer/Projects/FMH-LearnQuest/src/pages/ProjectsPage.jsx)):
  - Filterable by roadmap (`rid`), difficulty (`Beginner`, `Intermediate`, `Advanced`), user status (`todo`, `progress`, `done`), and keyword search (`q` matching title, description, skills) synced to URL query parameters.
  - Project Detail Modal (`ModalHost.jsx`): displays level, difficulty, status, description, expected outcome (`out`), skills, recommended tools (inherited from stage), additional challenges (`ext`), status transition actions (`Start project`, `Mark complete +XP`, `Stop`, `Reopen`), and optional `https://` repository URL submission when status is `progress` or `done`.
- **Resources Library (`/resources`)** ([ResourcesPage.jsx](file:///c:/Users/Adithya%20S%20Poojary/Documents/Developer/Projects/FMH-LearnQuest/src/pages/ResourcesPage.jsx)):
  - Filterable by roadmap (`rid`), resource type (`ty`), `Saved only` (`saved=1`), and keyword search (`q`) synced to URL query parameters.
  - Bookmark toggling on each resource.
- **Challenges (`/challenges`)** ([ChallengesPage.jsx](file:///c:/Users/Adithya%20S%20Poojary/Documents/Developer/Projects/FMH-LearnQuest/src/pages/ChallengesPage.jsx)):
  - Deterministic Daily Challenge (+30 XP, rotated by `dayOfYear % DAILY.length`, keyed `d-YYYY-MM-DD`).
  - Deterministic Weekly Challenge (+120 XP, rotated by ISO week number `% WEEKLY.length`, keyed `w-YYYY-Www`).
  - "How XP works" reference table and "Your record" summary (current streak, best streak, daily/weekly counts).
- **Profile (`/profile`)** ([ProfilePage.jsx](file:///c:/Users/Adithya%20S%20Poojary/Documents/Developer/Projects/FMH-LearnQuest/src/pages/ProfilePage.jsx)):
  - Identity header (avatar initials, name, email, bio, joined date, starting roadmap badge, GitHub link, optional `Demo account` pill).
  - 5-stat strip: Level + Title, Total XP, Day streak, Milestones completed, Projects done.
  - All 10 badges grid (unlocked vs locked).
  - Completed projects portfolio list with external repository links or quick modal trigger to add a repo link.
  - Profile Edit Modal (`name`, `bio` max 160 chars, `interest`, `gh` starting with `https://`).
  - Danger zone: Reset progress modal (clears XP, milestones, projects, badges, streaks, saved resources, challenges, votes, activity log).

---

## 2. Existing Data Entities

### Global / Catalog Entities
1. **Roadmap (`ROADMAPS`)**: `web`, `uiux`, `ai`
2. **Roadmap Stage (`stages`)**: 6 ordered levels per roadmap (18 total)
3. **Stage Milestone (`m`)**: 3 checklist items per stage (54 total)
4. **Stage Tools (`tools`)**: 4 recommended tool names per stage (72 total)
5. **Learning Resource (`RESOURCES`)**: External links tied to a roadmap & stage (59 total across all stages)
6. **Project (`PROJECTS`)**: 1 capstone project per stage (18 total)
7. **Challenge (`DAILY`, `WEEKLY`)**: 10 daily challenges and 5 weekly challenges
8. **Upcoming Roadmap (`COMING`)**: 4 planned roadmaps (`android`, `security`, `data`, `cloud`)
9. **Badge Definition (`BADGES`)**: 10 achievement definitions with deterministic unlock rules
10. **XP & Level Rules (`XP`, `PXP`, `LVL`, `TITLES`)**: Global scoring configuration

### User & Activity Entities
11. **User Account**: Credentials, email, account flags (`is_demo`)
12. **User Profile**: Display name, bio, starting roadmap (`interest`), GitHub URL (`gh`), joined timestamp
13. **User Roadmap Enrollment / Visit**: `started[rid]`, `lastRm`
14. **User Milestone Progress**: `done['<rid>-<stage>-<ms>']`
15. **User Stage Clear**: `cleared['<rid>-<stage>']`
16. **User Project Progress**: `proj['<rid>-<stage>'] = { s: 'progress'|'done', repo: string }`
17. **User Saved Resource**: `saved['<rid>-<stage>-<idx>']`
18. **User Challenge Completion**: `ch['d-YYYY-MM-DD']`, `ch['w-YYYY-Www']`
19. **User Roadmap Vote**: `votes['<upcoming_id>']`
20. **User Badge Unlock**: `badges['<badge_id>'] = timestamp`
21. **User Streak & Activity Days**: `streak`, `best`, `lastDay`, `days['YYYY-MM-DD']`
22. **XP & Activity Log**: `xp` total + `log` (`[{ t, m }]`, capped at 20 displayed items)

---

## 3. Data Fields & Relationships

| Entity | Key Fields (Frontend) | Relationships |
|---|---|---|
| **User** | `email` (unique key), `pw` (FNV-1a hash), `demo` (0/1), `joined` (epoch ms) | 1:1 Profile, 1:1 Streak, 1:N Progress/XP/Badges/Tokens/ExternalAuth |
| **User Profile** | `name`, `bio` (max 160), `interest` (roadmap slug), `gh` (`https://...`) | Belongs to `User`; `interest` references `Roadmap.slug` |
| **Roadmap** | `id` (slug: `web`, `uiux`, `ai`), `name`, `short`, `tag`, `desc` | 1:N `Stage` (ordered 0..5) |
| **Stage** | `t` (title), `focus`, `tools[]`, `next` | Belongs to `Roadmap`; 1:N `Milestone`, 1:N `Resource`, 1:1 `Project` |
| **Milestone** | Text description, position `j` (0..2), key `${rid}-${i}-${j}` | Belongs to `Stage` |
| **Resource** | `id` (`${rid}-${i}-${j}`), `rid`, `lv`, `t` (title), `u` (url), `ty` (`Docs`\|`Tutorial`\|`Course`\|`Video`\|`Interactive`\|`Book`) | Belongs to `Stage` & `Roadmap` |
| **Project** | `id` (`${rid}-${i}`), `rid`, `lv`, `t` (title), `d` (desc), `diff` (`Beginner`\|`Intermediate`\|`Advanced`), `skills[]`, `out`, `ext[]` | Belongs to `Stage` & `Roadmap` |
| **Challenge** | `title`, `description`, `roadmap_id` (nullable for weekly), `type` (`daily`\|`weekly`), `xp` (30 or 120) | Optionally references `Roadmap` |
| **Upcoming Roadmap** | `id` (`android`, `security`, `data`, `cloud`), `title`, `desc` | 1:N `RoadmapVote` |
| **User Progress** | `xp`, `lastRm`, `done{}`, `cleared{}`, `proj{}`, `saved{}`, `ch{}`, `started{}`, `votes{}`, `badges{}`, `days{}`, `streak`, `best`, `lastDay`, `log[]` | Normalized across user progress tables + XP ledger |

---

## 4. Interactive Operations Requiring Backend Support

1. **Authentication & Session Management**:
   - `POST /api/v1/auth/register` — Create user, hash password (Argon2), initialize profile & streak, return tokens + user summary.
   - `POST /api/v1/auth/login` — Verify credentials, issue JWT access + rotating refresh token.
   - `POST /api/v1/auth/demo` — Authenticate or provision/reset-safe demo session for `demo@learnquest.app`.
   - `POST /api/v1/auth/refresh` — Rotate refresh token and issue new access token.
   - `POST /api/v1/auth/logout` — Revoke active refresh token.
   - `POST /api/v1/auth/forgot-password` — Accept email and return uniform 202 response (non-enumerating, ready for email provider hook).
   - `GET /api/v1/auth/me` — Hydrate current user + profile + progress state.
2. **User Profile & Progress Reset**:
   - `PATCH /api/v1/users/me/profile` — Update `name`, `bio`, `interest`, `gh` with server validation.
   - `POST /api/v1/users/me/reset-progress` — Atomically reset user learning progress, XP ledger, badges, streaks, and activity logs.
3. **Roadmap Visit & Milestone Toggling**:
   - `POST /api/v1/roadmaps/{slug}/visit` — Record enrollment/visit and update `lastRm`.
   - `POST /api/v1/roadmaps/{slug}/stages/{stage_order}/milestones/{milestone_order}/toggle` — Enforce sequential stage unlock on server, toggle completion, atomically award/deduct milestone XP (+20/-20) and stage-clear XP (+50/-50), update streak & activity log, evaluate badges.
4. **Project Lifecycle & Repository Link**:
   - `PATCH /api/v1/projects/{slug}/progress` — Transition status (`todo`, `progress`, `done`) and/or update `repo_url` (`https://...`); server enforces project XP rules (`Beginner: 80`, `Intermediate: 120`, `Advanced: 180`), streak, activity log, and badges.
5. **Resource Bookmarks**:
   - `POST /api/v1/resources/{slug}/bookmark` — Toggle saved state, evaluate `bookworm` badge (`>= 5` saved resources).
6. **Challenges**:
   - `POST /api/v1/challenges/{period_key}/complete` — Verify period key matches active daily (`d-YYYY-MM-DD`) or weekly (`w-YYYY-Www`) challenge, prevent duplicate completion, award 30 or 120 XP, update streak/log/badges.
7. **Upcoming Roadmap Voting**:
   - `POST /api/v1/roadmaps/upcoming/{slug}/vote` — Toggle user vote for an upcoming roadmap.
8. **Data Aggregation**:
   - `GET /api/v1/dashboard` — Consolidated dashboard payload (profile, level info, streak + 7-day strip, roadmaps progress, ongoing projects, daily challenge status, earned badges, recent activity).
   - `GET /api/v1/users/me/profile` — Full profile summary, stats, all badges with earned timestamps, completed projects.

---

## 5. Existing Authentication Flow

- Defined in [AuthContext.jsx](file:///c:/Users/Adithya%20S%20Poojary/Documents/Developer/Projects/FMH-LearnQuest/src/context/AuthContext.jsx), [authService.js](file:///c:/Users/Adithya%20S%20Poojary/Documents/Developer/Projects/FMH-LearnQuest/src/services/authService.js), and [App.jsx](file:///c:/Users/Adithya%20S%20Poojary/Documents/Developer/Projects/FMH-LearnQuest/src/App.jsx):
  - Passwords are hashed client-side using a non-cryptographic 32-bit FNV-1a hash (`hashPassword`) and stored in `localStorage['lq_users']` keyed by lowercased email.
  - Current session is stored as raw email string in `localStorage['lq_session']`.
  - `ProtectedRoute` checks `isAuthenticated`: if false (and not mid-logout), sets `redirectNext` and `authNotice = 'Log in to continue.'`, then redirects to `/login`.
  - `GuestRoute` redirects authenticated users from `/login`, `/signup`, `/forgot` to `location.state?.from || redirectNext || '/dashboard'`.
  - `AuthPage` performs synchronous validation, checks `emailExists(em)` on signup, uses a 450ms artificial `setTimeout`, and calls `login` / `signup` / `loginDemo`.

---

## 6. Current `localStorage` Dependencies

| Key | Current Contents | Backend Migration Strategy |
|---|---|---|
| `lq_users` | Map of all registered users, password hashes, profiles, and full progress JSON | **Remove from localStorage** — move completely to PostgreSQL (`users`, `user_profiles`, progress & gamification tables). |
| `lq_session` | Plaintext active user email | **Replace** — store short-lived JWT access token in memory (or sessionStorage/state) and refresh token cleanly via `lq_refresh_token` / secure auth client session strategy (with `/auth/me` hydration on boot). |
| `lq_theme` | `'dark'` or `'light'` | **Keep client-side** in `localStorage` (UI theme preference). |

---

## 7. Hardcoded / Mock Data to Move to Backend

All domain catalog and gamification rules currently in `src/constants/` must be stored in PostgreSQL and seeded on startup/migration:
- `ROADMAPS` (3 roadmaps, 18 stages, 54 milestones, 72 tools)
- `PROJECTS` (18 projects with difficulty, skills, outcomes, extensions)
- `RESOURCES` (59 external learning links with types)
- `COMING` (4 upcoming roadmaps)
- `DAILY` (10 daily challenges) and `WEEKLY` (5 weekly challenges)
- `BADGES` (10 badge definitions)
- `XP`, `PXP`, `LVL`, `TITLES` (gamification constants enforced server-side)
- Demo user (`demo@learnquest.app` / `demo1234`) seeded cleanly in PostgreSQL with realistic sample progress (`demoProgress()`).

---

## 8. Required API Endpoints (`/api/v1`)

- **Auth**: `POST /auth/register`, `POST /auth/login`, `POST /auth/demo`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/forgot-password`, `GET /auth/me`, `POST /auth/supabase/exchange` (extensible hook for future Supabase Google OAuth).
- **Users / Profile**: `GET /users/me/profile`, `PATCH /users/me/profile`, `GET /users/me/progress`, `POST /users/me/reset-progress`, `GET /users/{user_id}/public-profile`.
- **Dashboard**: `GET /dashboard`.
- **Roadmaps**: `GET /roadmaps`, `GET /roadmaps/upcoming`, `POST /roadmaps/upcoming/{slug}/vote`, `GET /roadmaps/{slug}`, `POST /roadmaps/{slug}/visit`, `POST /roadmaps/{slug}/stages/{stage_order}/milestones/{milestone_order}/toggle`.
- **Projects**: `GET /projects` (with `rid`, `diff`, `status`, `q`, `page`, `page_size`, `sort`), `GET /projects/{slug}`, `PATCH /projects/{slug}/progress`.
- **Resources**: `GET /resources` (with `rid`, `ty`, `saved`, `q`, `page`, `page_size`, `sort`), `GET /resources/{slug}`, `POST /resources/{slug}/bookmark`.
- **Challenges**: `GET /challenges`, `POST /challenges/complete` (or `POST /challenges/{period_key}/complete`).
- **Gamification**: `GET /gamification/badges`, `GET /gamification/xp-history`.
- **Health**: `GET /health`.

---

## 9. Suggested Database Tables (Validated Against Frontend)

Only tables directly justified by LearnQuest's domain and security requirements are included:
- **Auth & Identity**: `users`, `user_profiles`, `refresh_tokens`, `external_auth_accounts`
- **Learning Catalog**: `roadmaps`, `roadmap_stages`, `roadmap_milestones`, `learning_resources`, `projects`, `upcoming_roadmaps`, `challenges`
- **User Learning Activity**: `user_roadmap_enrollments`, `user_milestone_progress`, `user_stage_clears`, `user_project_progress`, `user_saved_resources`, `user_challenge_completions`, `roadmap_votes`
- **Gamification**: `xp_transactions`, `badges`, `user_badges`, `user_streaks`, `user_activity_days`, `activity_logs`

*(Excluded: `notifications` and `user_preferences` tables — the frontend has ephemeral client-side toast notifications only and only a local theme toggle; adding unused notification/preference tables would be speculative bloat.)*

---

## 10. Frontend-to-Backend Integration Requirements

1. Create a centralized `src/services/apiClient.js` reading `import.meta.env.VITE_API_BASE_URL` (defaulting cleanly or configurable via `.env`).
2. Add a session hydration loading state (`authLoading`) in `AuthContext` so `ProtectedRoute` waits for `/auth/me` or token refresh on page reload rather than immediately redirecting to `/login`.
3. Implement automatic 401 token refresh with single-flight promise deduplication (preventing parallel duplicate `/auth/refresh` calls) and clean logout fallback if refresh fails.
4. Maintain an adapter/mapping layer in `AuthContext` so all existing UI components (`DashboardPage`, `ExplorePage`, `RoadmapPage`, `ProjectsPage`, `ResourcesPage`, `ChallengesPage`, `ProfilePage`, `ModalHost`, `AppShell`, `RoadmapCard`) continue reading the exact `user` and `progress` structures without breaking layout, animations, or responsiveness.
5. Keep client-side optimistic UX responsiveness while reconciling with authoritative server state returned by mutation endpoints (including newly unlocked badge notifications).
6. Ensure `AuthPage` handles asynchronous API calls (`login`, `signup`, `loginDemo`, `forgot`) and surfaces server-side field errors (e.g., `409` duplicate email on signup without requiring an unauthenticated email-enumeration endpoint).

---

## 11. Potential Architectural Problems & Mitigations

1. **Client-Side XP Manipulation**: Currently `xp` is computed and persisted in `localStorage`. **Mitigation**: All XP mutations run inside database transactions on the backend using an append-only `xp_transactions` ledger and server-side XP constants; frontend never submits XP values.
2. **Duplicate XP / Race Conditions**: Double-clicking milestone checkboxes, challenge completion buttons, or project completion buttons could award XP twice. **Mitigation**: Database unique constraints (`(user_id, milestone_id)`, `(user_id, period_key)`, `(user_id, badge_id)`) + transactional row locks (`SELECT ... FOR UPDATE` on `user_streaks` / `users` or ledger uniqueness keys) guarantee idempotency and single-award integrity.
3. **Milestone Un-checking & Stage Clear Integrity**: Unchecking a milestone in a cleared stage must atomically revoke the stage clear (`-50 XP`) and milestone (`-20 XP`). **Mitigation**: Backend computes and executes milestone + stage-clear transitions in one transaction; `xp_transactions` records negative reversal entries with `XP >= 0` floor.
4. **Timezone Drift for Streaks & Daily Challenges**: Frontend uses browser local date (`today()`, `weekKey()`). **Mitigation**: Accept an optional IANA timezone header/parameter (`X-Timezone`, validated with `zoneinfo`, defaulting to `UTC`) so streak boundaries and daily/weekly challenge periods match the learner's local calendar day accurately while remaining deterministic and tamper-resistant on the server.
5. **Email Enumeration on Signup/Forgot**: `AuthPage` previously called `emailExists(em)` synchronously before submitting. **Mitigation**: Remove pre-submit enumeration; handle `409 Conflict` cleanly on `POST /auth/register`, and return a uniform message on `POST /auth/forgot-password`.
6. **Demo Account Concurrency**: If multiple visitors click "Try the demo" against a shared `demo@learnquest.app` account, state changes could collide. **Mitigation**: Provide a seeded `demo@learnquest.app` account for local single-user/evaluation use (matching existing tests/UX) while documenting per-session ephemeral demo sandboxing as a straightforward future extension.
7. **Sequential Stage Unlock Enforcement**: Frontend checks `stageUnlocked(p, rid, i)`. **Mitigation**: Backend strictly enforces that Stage `i > 0` cannot have milestones toggled unless all milestones in Stage `i - 1` are completed (`403` / `400`).

---

## 12. Features That Remain Frontend-Only

- **Theme switching (`ThemeContext` & `lq_theme`)**: Purely visual preference with system media-query fallback.
- **Toast UI queue (`ToastContext`)**: Ephemeral UI feedback animations.
- **Modal focus trapping & keyboard shortcuts (`ModalContext`, `ModalHost`)**: Accessibility and UI presentation.
- **Static marketing & UI configuration**: `FIVE`, `JOURNEY`, `NAV`, `BICON`, `BADGE_DEMO`, SVG `Icons`/`Logo`/`Illustration`, `RoadmapMap` Bézier coordinate layout.
- **URL query parameter sync** (`useSearchParams` on `ProjectsPage` and `ResourcesPage`).
- **Client-side password strength meter** (`getPasswordStrength` in `AuthPage.jsx` — purely assistive UI; server still enforces minimum length/policy).
