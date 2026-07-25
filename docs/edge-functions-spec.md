# ClassSync — Supabase Edge Functions Spec

These functions don't exist yet. Deploy them from the Supabase dashboard (Edge Functions → Create) or via `supabase functions deploy`. The app works without them, but push notifications require them.

---

## 1. `send-due-notifications`

**Purpose**: Cron job that fires scheduled push notifications when their time arrives.

**Trigger**: pg_cron every 5 minutes (configure in Supabase → Database → Extensions → pg_cron)

```sql
SELECT cron.schedule(
  'send-due-notifications',
  '*/5 * * * *',
  $$SELECT net.http_post(
    url := 'https://<project-id>.supabase.co/functions/v1/send-due-notifications',
    headers := '{"Authorization": "Bearer <service_role_key>"}'::jsonb
  )$$
);
```

**Logic**:
1. Query `notificationNow` rows where `status = 'scheduled'` and the scheduled datetime ≤ now
2. For each row, fetch the linked activity title + user's OneSignal player ID from profiles
3. POST to OneSignal `/notifications` API with the activity title as body
4. Update the `notificationNow` row to `status = 'pushed'`

**Request**: `POST /functions/v1/send-due-notifications`
- Headers: `Authorization: Bearer <service_role_key>`
- Body: (empty)

**Response**:
```json
{ "sent": 3, "errors": [] }
```

**Env vars needed**:
- `ONESIGNAL_APP_ID`
- `ONESIGNAL_API_KEY`

---

## 2. `schedule-notification`

**Purpose**: Called immediately when a user configures a notification for an activity. Validates the datetime is in the future.

**Trigger**: Called from the app when the user saves a notification config in NotifConfigSheet.

**Request**: `POST /functions/v1/schedule-notification`
```json
{
  "activityId": "uuid",
  "userId": "uuid",
  "notifDate": "2026-08-03",
  "notifHour": 10,
  "notifMin": 30,
  "notifAmPm": "am"
}
```

**Logic**:
1. Validate that the composed datetime is in the future
2. Upsert into `notificationNow` with `status = 'scheduled'`
3. Return `{ ok: true }` or an error if datetime is in the past

**Response**:
```json
{ "ok": true, "scheduledFor": "2026-08-03T10:30:00+06:00" }
```

---

## 3. `notify-new-activity`

**Purpose**: When an admin creates a new activity, broadcast a push notification to all enrolled users.

**Trigger**: Called from the app after a successful activity creation.

**Request**: `POST /functions/v1/notify-new-activity`
```json
{
  "activityId": "uuid",
  "title": "Mid-term Class Test",
  "courseCode": "CSE 3101",
  "date": "2026-08-28"
}
```

**Logic**:
1. Fetch all user IDs from `profiles` where role = 'student'
2. Create `notificationNow` rows for each student with `status = 'scheduled'` and a default notif time (24h before the activity)
3. Send a OneSignal broadcast notification: "New activity added: {title} on {date}"

**Response**:
```json
{ "notified": 42 }
```

---

## 4. `delete-cascade` (optional — prefer DB-level cascades)

**Purpose**: Atomically delete a course and all its activities, resources, and notifications.

**Note**: This can be handled with FK `ON DELETE CASCADE` constraints in PostgreSQL instead. Set `course_id` FK on `activities` and `resources` to cascade, and `activity_id` on `notificationNow` to cascade. Then deleting a course automatically cleans up everything.

**Preferred alternative** — Run in Supabase SQL Editor:
```sql
ALTER TABLE public.activities
  DROP CONSTRAINT IF EXISTS activities_course_id_fkey,
  ADD CONSTRAINT activities_course_id_fkey
    FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE CASCADE;

ALTER TABLE public.resources
  DROP CONSTRAINT IF EXISTS resources_course_id_fkey,
  ADD CONSTRAINT resources_course_id_fkey
    FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE CASCADE;
```

---

## OneSignal Integration Notes

- Users need to be registered as OneSignal players. Store the `onesignal_player_id` in the `profiles` table (add this column).
- The web SDK initializes on app load: call `OneSignal.init({ appId: ONESIGNAL_APP_ID })`.
- On login, call `OneSignal.setExternalUserId(userId)` to link the Supabase user to the OneSignal player.
- For mobile (Capacitor), the native OneSignal SDK handles registration automatically.
