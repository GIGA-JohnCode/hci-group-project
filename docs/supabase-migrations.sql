-- ClassSync: Schema migration for missing columns
-- Run these in the Supabase SQL Editor (Project → SQL Editor → New query)
-- Safe to run multiple times (uses IF NOT EXISTS / DO blocks)

-- ─── courses ──────────────────────────────────────────────────────────────────
ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS instructor TEXT;

-- ─── activities ───────────────────────────────────────────────────────────────
ALTER TABLE public.activities
  ADD COLUMN IF NOT EXISTS activity_date DATE,
  ADD COLUMN IF NOT EXISTS activity_time TEXT,
  ADD COLUMN IF NOT EXISTS scope TEXT;

-- ─── resources ────────────────────────────────────────────────────────────────
ALTER TABLE public.resources
  ADD COLUMN IF NOT EXISTS category TEXT,
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS url TEXT,
  ADD COLUMN IF NOT EXISTS size TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

-- ─── notificationNow ──────────────────────────────────────────────────────────
-- Ensure all notification config columns exist
ALTER TABLE public."notificationNow"
  ADD COLUMN IF NOT EXISTS activity_id UUID REFERENCES public.activities(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'off' CHECK (status IN ('scheduled', 'pushed', 'off')),
  ADD COLUMN IF NOT EXISTS notif_date DATE,
  ADD COLUMN IF NOT EXISTS notif_hour SMALLINT,
  ADD COLUMN IF NOT EXISTS notif_min SMALLINT,
  ADD COLUMN IF NOT EXISTS notif_am_pm TEXT CHECK (notif_am_pm IN ('am', 'pm'));

-- Unique constraint so each user has one notif config per activity
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'notificationNow_activity_user_unique'
  ) THEN
    ALTER TABLE public."notificationNow"
      ADD CONSTRAINT notificationNow_activity_user_unique UNIQUE (activity_id, user_id);
  END IF;
END $$;

-- ─── activity_resources junction ──────────────────────────────────────────────
-- Ensure unique pairing
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'activity_resources_unique'
  ) THEN
    ALTER TABLE public.activity_resources
      ADD CONSTRAINT activity_resources_unique UNIQUE (resource_id, activity_id);
  END IF;
END $$;

-- ─── profiles ─────────────────────────────────────────────────────────────────
-- Trigger to auto-create a profile row on new auth user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    CASE
      WHEN NEW.email LIKE 'admin%' THEN 'admin'
      ELSE 'student'
    END
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ─── Row Level Security (RLS) ─────────────────────────────────────────────────
-- Enable RLS on all tables
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."notificationNow" ENABLE ROW LEVEL SECURITY;

-- Courses: everyone authenticated can read; only admins can write
CREATE POLICY IF NOT EXISTS "courses_select" ON public.courses
  FOR SELECT TO authenticated USING (true);
CREATE POLICY IF NOT EXISTS "courses_insert" ON public.courses
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin');
CREATE POLICY IF NOT EXISTS "courses_update" ON public.courses
  FOR UPDATE TO authenticated
  USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin');
CREATE POLICY IF NOT EXISTS "courses_delete" ON public.courses
  FOR DELETE TO authenticated
  USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin');

-- Activities: everyone authenticated can read; only admins can write
CREATE POLICY IF NOT EXISTS "activities_select" ON public.activities
  FOR SELECT TO authenticated USING (true);
CREATE POLICY IF NOT EXISTS "activities_insert" ON public.activities
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin');
CREATE POLICY IF NOT EXISTS "activities_update" ON public.activities
  FOR UPDATE TO authenticated
  USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin');
CREATE POLICY IF NOT EXISTS "activities_delete" ON public.activities
  FOR DELETE TO authenticated
  USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin');

-- Resources: everyone authenticated can read; owner or admin can write
CREATE POLICY IF NOT EXISTS "resources_select" ON public.resources
  FOR SELECT TO authenticated USING (true);
CREATE POLICY IF NOT EXISTS "resources_insert" ON public.resources
  FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY IF NOT EXISTS "resources_update" ON public.resources
  FOR UPDATE TO authenticated
  USING (
    uploaded_by = auth.uid()::text
    OR (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
  );
CREATE POLICY IF NOT EXISTS "resources_delete" ON public.resources
  FOR DELETE TO authenticated
  USING (
    uploaded_by = auth.uid()::text
    OR (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
  );

-- Profiles: users can read all, only update their own
CREATE POLICY IF NOT EXISTS "profiles_select" ON public.profiles
  FOR SELECT TO authenticated USING (true);
CREATE POLICY IF NOT EXISTS "profiles_update" ON public.profiles
  FOR UPDATE TO authenticated USING (id = auth.uid());

-- notificationNow: users only see/manage their own notifications
CREATE POLICY IF NOT EXISTS "notif_select" ON public."notificationNow"
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY IF NOT EXISTS "notif_insert" ON public."notificationNow"
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY IF NOT EXISTS "notif_update" ON public."notificationNow"
  FOR UPDATE TO authenticated USING (user_id = auth.uid());

-- activity_resources: everyone authenticated can read
CREATE POLICY IF NOT EXISTS "activity_resources_select" ON public.activity_resources
  FOR SELECT TO authenticated USING (true);
CREATE POLICY IF NOT EXISTS "activity_resources_insert" ON public.activity_resources
  FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
