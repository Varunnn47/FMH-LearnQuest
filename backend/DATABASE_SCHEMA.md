# LearnQuest — PostgreSQL Database Schema

## Overview

The LearnQuest database uses **PostgreSQL** with UUID primary keys, timezone-aware timestamps (`TIMESTAMPTZ`), explicit foreign keys with intentional cascade rules, and strict uniqueness constraints to preserve gamification and learning-progress integrity.

Global learning content (`roadmaps`, `roadmap_stages`, `roadmap_milestones`, `learning_resources`, `projects`, `challenges`, `upcoming_roadmaps`, `badges`) is strictly separated from per-learner activity and progress tables.

---

## Entity Relationship Diagram

```mermaid
erDiagram
    users ||--|| user_profiles : has
    users ||--|| user_streaks : has
    users ||--o{ refresh_tokens : owns
    users ||--o{ external_auth_accounts : links
    users ||--o{ user_roadmap_enrollments : enrolls
    users ||--o{ user_milestone_progress : completes
    users ||--o{ user_stage_clears : clears
    users ||--o{ user_project_progress : tracks
    users ||--o{ user_saved_resources : bookmarks
    users ||--o{ user_challenge_completions : finishes
    users ||--o{ roadmap_votes : casts
    users ||--o{ user_badges : earns
    users ||--o{ user_activity_days : logs
    users ||--o{ xp_transactions : records
    users ||--o{ activity_logs : generates

    roadmaps ||--o{ roadmap_stages : contains
    roadmap_stages ||--o{ roadmap_milestones : defines
    roadmap_stages ||--o{ learning_resources : links
    roadmap_stages ||--|| projects : caps
    roadmaps ||--o{ challenges : optional_track
    upcoming_roadmaps ||--o{ roadmap_votes : receives
    badges ||--o{ user_badges : awarded_to
```

---

## Table Specifications

### 1. Authentication & Identity

#### `users`
- `id` `UUID PK`
- `email` `VARCHAR(255) UNIQUE NOT NULL` (normalized lowercase)
- `password_hash` `VARCHAR(255) NULL` (Argon2id hash; nullable for future external-only accounts)
- `is_active` `BOOLEAN NOT NULL DEFAULT true`
- `is_demo` `BOOLEAN NOT NULL DEFAULT false`
- `role` `VARCHAR(32) NOT NULL DEFAULT 'learner'` (`learner` | `admin`)
- `joined_at` `TIMESTAMPTZ NOT NULL DEFAULT now()`
- `created_at` `TIMESTAMPTZ NOT NULL DEFAULT now()`
- `updated_at` `TIMESTAMPTZ NOT NULL DEFAULT now()`

#### `user_profiles`
- `user_id` `UUID PK FK -> users.id (ON DELETE CASCADE)`
- `name` `VARCHAR(120) NOT NULL`
- `bio` `VARCHAR(160) NOT NULL DEFAULT ''`
- `starting_roadmap_slug` `VARCHAR(64) NOT NULL FK -> roadmaps.slug (ON UPDATE CASCADE)`
- `github_url` `VARCHAR(512) NOT NULL DEFAULT ''`
- `last_roadmap_slug` `VARCHAR(64) NULL FK -> roadmaps.slug (ON DELETE SET NULL)`
- `created_at` `TIMESTAMPTZ NOT NULL DEFAULT now()`
- `updated_at` `TIMESTAMPTZ NOT NULL DEFAULT now()`

#### `refresh_tokens`
- `id` `UUID PK`
- `user_id` `UUID NOT NULL FK -> users.id (ON DELETE CASCADE)` (indexed)
- `token_hash` `VARCHAR(128) UNIQUE NOT NULL` (SHA-256 hex digest of raw refresh token)
- `family_id` `UUID NOT NULL` (indexed; enables rotation & reuse detection)
- `expires_at` `TIMESTAMPTZ NOT NULL`
- `revoked_at` `TIMESTAMPTZ NULL`
- `replaced_by_id` `UUID NULL FK -> refresh_tokens.id (ON DELETE SET NULL)`
- `created_at` `TIMESTAMPTZ NOT NULL DEFAULT now()`

#### `external_auth_accounts`
- `id` `UUID PK`
- `user_id` `UUID NOT NULL FK -> users.id (ON DELETE CASCADE)` (indexed)
- `provider` `VARCHAR(64) NOT NULL` (e.g., `supabase_google`)
- `provider_subject` `VARCHAR(255) NOT NULL` (Supabase `sub` claim)
- `provider_email` `VARCHAR(255) NULL`
- `email_verified` `BOOLEAN NOT NULL DEFAULT false`
- `created_at` `TIMESTAMPTZ NOT NULL DEFAULT now()`
- `updated_at` `TIMESTAMPTZ NOT NULL DEFAULT now()`
- Constraints: `UNIQUE(provider, provider_subject)`, `UNIQUE(user_id, provider)`

---

### 2. Global Learning Catalog (Read-Only for Learners)

#### `roadmaps`
- `id` `UUID PK`
- `slug` `VARCHAR(64) UNIQUE NOT NULL` (`web`, `uiux`, `ai`)
- `name` `VARCHAR(120) NOT NULL`
- `short_name` `VARCHAR(64) NOT NULL`
- `tagline` `VARCHAR(255) NOT NULL`
- `description` `TEXT NOT NULL`
- `display_order` `INTEGER NOT NULL DEFAULT 0`
- `is_published` `BOOLEAN NOT NULL DEFAULT true`
- `created_at` / `updated_at` `TIMESTAMPTZ NOT NULL`

#### `roadmap_stages`
- `id` `UUID PK`
- `roadmap_id` `UUID NOT NULL FK -> roadmaps.id (ON DELETE CASCADE)`
- `stage_order` `INTEGER NOT NULL` (`0..5`)
- `title` `VARCHAR(160) NOT NULL`
- `focus` `VARCHAR(255) NOT NULL`
- `tools` `JSONB NOT NULL DEFAULT '[]'`
- `next_text` `TEXT NOT NULL`
- `created_at` / `updated_at` `TIMESTAMPTZ NOT NULL`
- Constraint: `UNIQUE(roadmap_id, stage_order)`

#### `roadmap_milestones`
- `id` `UUID PK`
- `stage_id` `UUID NOT NULL FK -> roadmap_stages.id (ON DELETE CASCADE)`
- `milestone_order` `INTEGER NOT NULL` (`0..2`)
- `key` `VARCHAR(96) UNIQUE NOT NULL` (e.g., `web-0-0`)
- `title` `TEXT NOT NULL`
- `xp_reward` `INTEGER NOT NULL DEFAULT 20`
- `created_at` / `updated_at` `TIMESTAMPTZ NOT NULL`
- Constraint: `UNIQUE(stage_id, milestone_order)`

#### `learning_resources`
- `id` `UUID PK`
- `slug` `VARCHAR(96) UNIQUE NOT NULL` (e.g., `web-0-0`)
- `roadmap_id` `UUID NOT NULL FK -> roadmaps.id (ON DELETE CASCADE)`
- `stage_id` `UUID NOT NULL FK -> roadmap_stages.id (ON DELETE CASCADE)`
- `stage_order` `INTEGER NOT NULL`
- `resource_order` `INTEGER NOT NULL`
- `title` `VARCHAR(255) NOT NULL`
- `url` `VARCHAR(1024) NOT NULL`
- `resource_type` `VARCHAR(40) NOT NULL` (`Docs`, `Tutorial`, `Course`, `Video`, `Interactive`, `Book`)
- `created_at` / `updated_at` `TIMESTAMPTZ NOT NULL`
- Constraint: `UNIQUE(stage_id, resource_order)`
- Index: `(roadmap_id, resource_type)`

#### `projects`
- `id` `UUID PK`
- `slug` `VARCHAR(96) UNIQUE NOT NULL` (e.g., `web-0`)
- `roadmap_id` `UUID NOT NULL FK -> roadmaps.id (ON DELETE CASCADE)`
- `stage_id` `UUID UNIQUE NOT NULL FK -> roadmap_stages.id (ON DELETE CASCADE)`
- `stage_order` `INTEGER NOT NULL`
- `title` `VARCHAR(200) NOT NULL`
- `description` `TEXT` `NOT NULL`
- `difficulty` `VARCHAR(32) NOT NULL` (`Beginner`, `Intermediate`, `Advanced`)
- `skills` `JSONB NOT NULL DEFAULT '[]'`
- `expected_outcome` `TEXT NOT NULL`
- `extensions` `JSONB NOT NULL DEFAULT '[]'`
- `xp_reward` `INTEGER NOT NULL` (`80`, `120`, `180`)
- `created_at` / `updated_at` `TIMESTAMPTZ NOT NULL`
- Index: `(roadmap_id, difficulty)`

#### `challenges`
- `id` `UUID PK`
- `slug` `VARCHAR(96) UNIQUE NOT NULL`
- `challenge_type` `VARCHAR(16) NOT NULL` (`daily` | `weekly`)
- `rotation_index` `INTEGER NOT NULL`
- `title` `VARCHAR(200) NOT NULL`
- `description` `TEXT NOT NULL`
- `roadmap_slug` `VARCHAR(64) NULL FK -> roadmaps.slug (ON DELETE SET NULL)`
- `xp_reward` `INTEGER NOT NULL` (`30` | `120`)
- `created_at` / `updated_at` `TIMESTAMPTZ NOT NULL`
- Constraint: `UNIQUE(challenge_type, rotation_index)`

#### `upcoming_roadmaps`
- `id` `UUID PK`
- `slug` `VARCHAR(64) UNIQUE NOT NULL` (`android`, `security`, `data`, `cloud`)
- `title` `VARCHAR(160) NOT NULL`
- `description` `TEXT NOT NULL`
- `display_order` `INTEGER NOT NULL DEFAULT 0`
- `created_at` / `updated_at` `TIMESTAMPTZ NOT NULL`

---

### 3. User Learning Activity

- **`user_roadmap_enrollments`**: `(id PK, user_id FK, roadmap_id FK, started_at, last_visited_at)`, `UNIQUE(user_id, roadmap_id)`
- **`user_milestone_progress`**: `(id PK, user_id FK, milestone_id FK, completed_at)`, `UNIQUE(user_id, milestone_id)`
- **`user_stage_clears`**: `(id PK, user_id FK, stage_id FK, cleared_at)`, `UNIQUE(user_id, stage_id)`
- **`user_project_progress`**: `(id PK, user_id FK, project_id FK, status, repo_url, completed_at, created_at, updated_at)`, `UNIQUE(user_id, project_id)`
- **`user_saved_resources`**: `(id PK, user_id FK, resource_id FK, saved_at)`, `UNIQUE(user_id, resource_id)`
- **`user_challenge_completions`**: `(id PK, user_id FK, challenge_id FK, period_key, completed_at)`, `UNIQUE(user_id, period_key)`
- **`roadmap_votes`**: `(id PK, user_id FK, upcoming_roadmap_id FK, created_at)`, `UNIQUE(user_id, upcoming_roadmap_id)`

---

### 4. Gamification & Audit Ledger

- **`badges`**: `(id PK, slug UNIQUE, title, description, icon, display_order)`
- **`user_badges`**: `(id PK, user_id FK, badge_id FK, earned_at)`, `UNIQUE(user_id, badge_id)`
- **`user_streaks`**: `(user_id PK/FK, current_streak, best_streak, last_activity_date DATE, total_xp INTEGER CHECK (total_xp >= 0), updated_at)`
- **`user_activity_days`**: `(id PK, user_id FK, activity_date DATE, created_at)`, `UNIQUE(user_id, activity_date)`
- **`xp_transactions`**: `(id PK, user_id FK, amount INTEGER, reason, reference_type, reference_id, created_at)` — immutable ledger of every XP credit/reversal.
- **`activity_logs`**: `(id PK, user_id FK, message, activity_type, created_at)` — indexed `(user_id, created_at DESC)` for dashboard feed.

---

## Gamification & Timezone Strategy

1. **Level Formula**: `level = floor(total_xp / 250) + 1`; titles map across `['Newcomer', 'Explorer', 'Tinkerer', 'Builder', 'Maker', 'Architect', 'Pathfinder', 'Trailblazer']` clamped at index `7`.
2. **Server-Side XP Authority**: Endpoints never accept XP values from clients. Every mutation executes inside a database transaction locking `user_streaks` (`FOR UPDATE`), appending to `xp_transactions`, and updating `total_xp = GREATEST(0, total_xp + delta)`.
3. **Timezone Strategy for Streaks & Daily/Weekly Challenges**:
   - The backend accepts an optional `X-Timezone` header (IANA timezone string, e.g., `Asia/Kolkata`, validated via Python `zoneinfo.ZoneInfo`, defaulting to `UTC`).
   - Current calendar day (`YYYY-MM-DD`) and ISO week (`YYYY-Www`) are evaluated on the server in the validated timezone.
   - Streak increments only when `last_activity_date == yesterday`; resets to `1` if older; remains unchanged if `last_activity_date == today`.
