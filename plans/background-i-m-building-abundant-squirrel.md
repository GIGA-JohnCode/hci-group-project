# ClassSync — Supabase Integration Plan

## Context
ClassSync currently runs entirely on in-memory mock data (INITIAL_COURSES, INITIAL_ACTIVITIES, INITIAL_RESOURCES in `src/data/index.ts`). The user has a Supabase project with tables already set up. The goal is to replace all mock data with live Supabase DB reads/writes, wire up real auth, and document the edge function specs that will be needed for notifications.

---

## Scope Assessment: YES, this is achievable

All needed capabilities are standard:
- Install `@supabase/supabase-js` in the project
- Create a typed Supabase client
- Replace local state seeders with async CRUD hooks
- Use Supabase Auth instead of the mock email/password check
- Document edge function contracts in a markdown file

---

## Assumed DB Schema (inferred from TypeScript types)

### `courses`
| column | type |
|---|---|
| id | uuid PK |
| code | text (unique) |
| name | text |
| instructor | text |
| created_at | timestamptz |

### `activities`
| column | type |
|---|---|
| id | uuid PK |
| title | text |
| type | text (enum: Class Test, Lab Task, Assignment, Quiz) |
| course_id | uuid FK → courses.id |
| course_code | text (denormalized for easy join-free access) |
| date | date |
| time | text |
| scope | text |
| description | text |
| created_at | timestamptz |

### `activity_notifs`
| column | type |
|---|---|
| id | uuid PK |
| activity_id | uuid FK → activities.id |
| status | text (scheduled / pushed / off) |
| notif_date | date |
| notif_hour | int2 |
| notif_min | int2 |
| notif_am_pm | text |

### `resources`
| column | type |
|---|---|
| id | uuid PK |
| name | text |
| type | text (pdf / link / image / doc) |
| category | text |
| added_by | uuid FK → auth.users |
| added_by_name | text (display name snapshot) |
| activity_id | uuid FK → activities.id (nullable) |
| course_code | text |
| size | text (nullable) |
| description | text (nullable) |
| url | text (nullable) |
| created_at | timestamptz |

### `profiles`
| column | type |
|---|---|
| id | uuid PK = auth.users.id |
| display_name | text |
| avatar_url | text (nullable) |
| role | text (student / admin) |

---

## Edge Functions to Document (for later Supabase config)

A companion file `docs/edge-functions-spec.md` will be written describing:

1. **`schedule-notification`** — Called when an activity notif status is set to `"scheduled"`. Receives `{ activity_id, notif_date, notif_hour, notif_min, notif_am_pm }`. Schedules a Supabase pg_cron or external push (OneSignal) for that datetime.
2. **`send-due-notifications`** — Cron-triggered (every 5 min). Queries activity_notifs where `status = 'scheduled'` and notif_date+time ≤ now. Sends push, updates status to `'pushed'`.
3. **`delete-cascade`** — Called before deleting a course; removes all activities, notifs, and resources for that course atomically (can be done with FK cascades instead).

---

## Implementation Plan

### Step 0 — Prerequisites
- Confirm Supabase URL + anon key are available (as env vars or via Make's `utils/supabase/info.tsx` once connected)
- npm install `@supabase/supabase-js`

### Step 1 — Supabase client (`src/lib/supabase.ts`)
- `createClient(url, anonKey)` with TypeScript DB types generated from schema
- Export typed `supabase` singleton

### Step 2 — Auth replacement (`src/app/App.tsx` login logic)
- Replace fake `handleLogin` email check with `supabase.auth.signInWithPassword()`
- Replace logout with `supabase.auth.signOut()`
- On mount, call `supabase.auth.getSession()` to restore session
- Subscribe to `onAuthStateChange` for real-time session sync
- Fetch `profiles` row after login to get `displayName` and `role`

### Step 3 — Data service layer (`src/services/`)
Create three thin service modules:

**`src/services/courses.ts`**
- `fetchCourses()` → `supabase.from('courses').select('*')`
- `createCourse(data)`
- `updateCourse(id, data)`
- `deleteCourse(id)` (cascade handled by DB)

**`src/services/activities.ts`**
- `fetchActivities()` → join with `activity_notifs`
- `createActivity(data)` — inserts activity + notif row in transaction
- `updateActivity(id, data)` — updates activity + notif
- `deleteActivity(id)`

**`src/services/resources.ts`**
- `fetchResources(courseCode?)` → filtered fetch
- `createResource(data)` — also handles file upload to Supabase Storage for pdf/image/doc
- `updateResource(id, data)`
- `deleteResource(id)`

### Step 4 — Replace mock data initialization in `App.tsx`
- Remove `INITIAL_COURSES`, `INITIAL_ACTIVITIES`, `INITIAL_RESOURCES` imports from `src/data/index.ts`
- Replace `useState([...INITIAL_COURSES])` etc. with async fetch on mount via `useEffect`
- Add loading states (already have UI patterns to follow)
- Wire all CRUD handlers to service calls instead of local state mutations

### Step 5 — File storage (resources with files)
- Use Supabase Storage bucket `classsync-resources`
- On resource upload: `supabase.storage.from('classsync-resources').upload(path, file)`
- Store returned URL in `resources.url`
- On delete: remove storage object too

### Step 6 — Edge function spec doc
- Write `docs/edge-functions-spec.md` with full request/response contracts so the user can configure these in Supabase later

---

## Critical Files to Modify

| File | Change |
|---|---|
| `src/app/App.tsx` | Auth flow, data fetching, CRUD handlers |
| `src/data/index.ts` | Remove mock data (keep type constants if needed) |
| `src/types/index.ts` | Add DB-aligned types if needed |
| `package.json` | Add `@supabase/supabase-js` |

### New Files
| File | Purpose |
|---|---|
| `src/lib/supabase.ts` | Typed Supabase client singleton |
| `src/services/courses.ts` | Course CRUD |
| `src/services/activities.ts` | Activity + notif CRUD |
| `src/services/resources.ts` | Resource CRUD + storage |
| `docs/edge-functions-spec.md` | Edge function contracts for future Supabase config |

---

## Verification
1. Login with a real Supabase Auth user → session persists on refresh
2. Create a course → appears in `courses` table in Supabase dashboard
3. Create an activity → row in `activities` + linked row in `activity_notifs`
4. Upload a resource file → visible in Supabase Storage bucket
5. Delete a course → cascades to activities and resources
6. Check `docs/edge-functions-spec.md` is readable and complete

---

## One Blocker to Resolve First

The Make-Supabase connection bridge files (`utils/supabase/info.tsx`, `supabase/functions/server/index.tsx`) are **not present yet**, which means the Supabase connection wasn't finalized through the Make UI. The user needs to complete that step — or we use a manual `.env` approach with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
