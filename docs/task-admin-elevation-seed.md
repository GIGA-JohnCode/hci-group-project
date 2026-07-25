# Task: Admin Elevation & Database Seeding

**Date:** 2026-07-24

## What Changed

### 1. Admin Elevation (manual SQL step)

The `profiles` table stores each user's `role` (`"admin"` | `"student"`). To promote an existing user to admin, run this in the Supabase SQL Editor:

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'your-email@example.com';
```

If the user has no `profiles` row yet (happens when they were created via Supabase Auth UI without a signup trigger), insert one first:

```sql
INSERT INTO public.profiles (id, email, full_name, role)
SELECT id, email, split_part(email, '@', 1), 'admin'
FROM auth.users
WHERE email = 'your-email@example.com'
ON CONFLICT (id) DO UPDATE SET role = 'admin';
```

After updating, sign out and back in — the role is read fresh on every login.

### 2. Seed Service (`src/services/seed.ts`)

New service that inserts 4 sample courses and 5 sample activities into the live Supabase database. Activities are linked to courses by UUID (not by code string), so the seed function inserts courses first, gets their IDs back, then maps before inserting activities.

### 3. "Seed Database" Button in Profile Sheet

Added an admin-only **Seed Database** button to the Profile sheet (the bottom drawer opened via the Profile tab). It:
- Shows only when `isAdmin === true`
- Calls `seedDatabase(userId)` with a loading toast
- Reloads courses and activities from the database after seeding
- Closes the profile sheet on success

## Why

- The app launched with an empty database — there was no way to test the UI without manually entering data one item at a time.
- A one-tap seed operation lets you verify all admin flows (edit, delete, select, filter, activity resources) immediately after setup.

## Notable Decisions

- Seeding goes directly through the existing `CourseService`/Supabase client rather than a separate migration script, so it respects RLS policies and the same insert paths as normal user actions.
- No duplicate-guard is built in — running seed twice creates duplicate courses. This is intentional: it's a dev-only tool, and deduplication logic would complicate the code unnecessarily.
