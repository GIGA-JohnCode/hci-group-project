/**
 * Supabase Edge Function: send-notifications
 *
 * Reads all due_notifications where remind_at <= now and status = 'scheduled',
 * sends a push via OneSignal REST API targeting the user's external ID
 * (= Supabase user UUID), then marks them as 'pushed'.
 *
 * Deploy:
 *   supabase functions deploy send-notifications
 *
 * Set secrets:
 *   supabase secrets set ONESIGNAL_APP_ID=<your-app-id>
 *   supabase secrets set ONESIGNAL_REST_API_KEY=<your-rest-api-key>
 *
 * Schedule with pg_cron (run in Supabase SQL editor):
 *   select cron.schedule(
 *     'send-notifications',
 *     '* * * * *',   -- every minute
 *     $$
 *       select net.http_post(
 *         url := 'https://<project-ref>.supabase.co/functions/v1/send-notifications',
 *         headers := '{"Authorization":"Bearer <service-role-key>","Content-Type":"application/json"}'::jsonb,
 *         body := '{}'::jsonb
 *       );
 *     $$
 *   );
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ONESIGNAL_APP_ID = Deno.env.get("ONESIGNAL_APP_ID")!;
const ONESIGNAL_REST_API_KEY = Deno.env.get("ONESIGNAL_REST_API_KEY")!;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

interface DueRow {
  id: string;
  activity_id: string;
  user_id: string;
  activities: {
    title: string;
    type: string;
    activity_date: string;
    activity_time: string | null;
    courses: { course_code: string; course_name: string } | null;
  } | null;
}

async function sendOneSignalNotification(
  userIds: string[],
  heading: string,
  body: string,
  data?: Record<string, string>,
): Promise<void> {
  const res = await fetch("https://onesignal.com/api/v1/notifications", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${ONESIGNAL_REST_API_KEY}`,
    },
    body: JSON.stringify({
      app_id: ONESIGNAL_APP_ID,
      include_external_user_ids: userIds,
      headings: { en: heading },
      contents: { en: body },
      ...(data ? { data } : {}),
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`OneSignal error ${res.status}: ${text}`);
  }
}

function typeLabel(dbType: string): string {
  const map: Record<string, string> = {
    class_test: "Class Test",
    lab_task: "Lab Task",
    assignment: "Assignment",
    quiz: "Quiz",
  };
  return map[dbType] ?? dbType;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const now = new Date().toISOString();

  // Fetch all due, undelivered notifications
  const { data: rows, error } = await supabase
    .from("due_notifications")
    .select(`
      id,
      activity_id,
      user_id,
      activities (
        title, type, activity_date, activity_time,
        courses ( course_code, course_name )
      )
    `)
    .eq("status", "scheduled")
    .lte("remind_at", now);

  if (error) {
    console.error("[send-notifications] fetch error:", error);
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }

  if (!rows || rows.length === 0) {
    return new Response(JSON.stringify({ sent: 0 }), { status: 200 });
  }

  const sent: string[] = [];
  const failed: string[] = [];

  for (const row of rows as DueRow[]) {
    const act = row.activities;
    if (!act) continue;

    const courseCode = act.courses?.course_code ?? "";
    const heading = `${typeLabel(act.type)} Reminder`;
    const body = `${act.title}${courseCode ? ` · ${courseCode}` : ""}${act.activity_time ? ` at ${act.activity_time}` : ""}`;

    try {
      await sendOneSignalNotification(
        [row.user_id],
        heading,
        body,
        { activity_id: row.activity_id },
      );
      sent.push(row.id);
    } catch (err) {
      console.error(`[send-notifications] failed for row ${row.id}:`, err);
      failed.push(row.id);
    }
  }

  // Mark successfully sent ones as 'pushed'
  if (sent.length > 0) {
    await supabase
      .from("due_notifications")
      .update({ status: "pushed" })
      .in("id", sent);
  }

  return new Response(
    JSON.stringify({ sent: sent.length, failed: failed.length }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
});
