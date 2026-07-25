# Task: Login & Authentication Setup

**Date:** 2026-07-24

## What Changed

- Replaced placeholder `App.tsx` with a full Supabase-backed authentication flow.
- Added a login screen with email/password fields and a "Sign In" button.
- On successful login, the app reads the user's `profiles` row from Supabase to load `displayName`, `profilePicUrl`, and `role`.
- The `role` field drives the `isAdmin` flag used throughout the app to gate admin-only UI (create/edit/delete activities, courses, resources).
- On session restore (`getSession()`), the same profile fetch happens automatically so the user stays logged in across refreshes.

## Why

The app previously had no authentication — the UI was fully open with hardcoded in-memory data. Supabase Auth was chosen because the project already uses Supabase for its database, so no additional service is needed.

## Notable Decisions

- Role is fetched from a separate `profiles` table (not from JWT claims) to keep role management straightforward — an admin can update any user's role via SQL without needing to touch auth metadata.
- The `profiles` table has a trigger (`handle_new_user`) that auto-creates a profile row on signup, defaulting `role = 'admin'` for emails starting with `admin` and `role = 'student'` otherwise.
- Users created manually in the Supabase Auth UI do **not** trigger the signup trigger automatically — their role must be set via the SQL editor (see: `task-admin-elevation.md`).
