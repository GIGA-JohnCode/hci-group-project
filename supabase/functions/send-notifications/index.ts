/**
 * Supabase Edge Function: send-notifications
 *
 * 1. Reads due_notifications where remind_at <= now → sends scheduled reminders
 * 2. Reads notification_now where status = 'pending' → sends immediate pushes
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
 *     '* * * * *',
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
      channel_for_external_user_ids: "push",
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
  let totalSent = 0;
  let totalFailed = 0;

  // ── Part 1: Process due_notifications (scheduled reminders) ───────────────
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

  const { data: dueRows, error: dueErr } = await supabase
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

  if (dueErr) {
    console.error("[send-notifications] due_notifications fetch error:", dueErr);
  }

  const dueSent: string[] = [];
  const dueFailed: string[] = [];

  for (const row of (dueRows ?? []) as DueRow[]) {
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
      dueSent.push(row.id);
    } catch (err) {
      console.error(`[send-notifications] due_notification failed for ${row.id}:`, err);
      dueFailed.push(row.id);
    }
  }

  if (dueSent.length > 0) {
    await supabase
      .from("due_notifications")
      .update({ status: "pushed" })
      .in("id", dueSent);
  }

  totalSent += dueSent.length;
  totalFailed += dueFailed.length;

  // ── Part 2: Process notification_now (immediate pushes) ───────────────────
  interface NowRow {
    id: string;
    target_user: string | null;
    title: string;
    body: string | null;
    data: Record<string, string> | null;
    category: string;
    status: string;
  }

  const { data: nowRows, error: nowErr } = await supabase
    .from("notification_now")
    .select("id, target_user, title, body, data, category, status")
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .limit(50);

  if (nowErr) {
    console.error("[send-notifications] notification_now fetch error:", nowErr);
  }

  const nowSent: string[] = [];

  for (const row of (nowRows ?? []) as NowRow[]) {
    try {
      if (row.target_user) {
        // Targeted push to specific user
        await sendOneSignalNotification(
          [row.target_user],
          row.title,
          row.body ?? "",
          row.data ?? undefined,
        );
      } else {
        // Broadcast to all users
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id");
        const allIds = (profiles ?? []).map((p) => p.id);
        if (allIds.length > 0) {
          await sendOneSignalNotification(
            allIds,
            row.title,
            row.body ?? "",
            row.data ?? undefined,
          );
        }
      }
      nowSent.push(row.id);
    } catch (err) {
      console.error(`[send-notifications] notification_now failed for ${row.id}:`, err);
      totalFailed++;
    }
  }

  if (nowSent.length > 0) {
    await supabase
      .from("notification_now")
      .update({ status: "sent", sent_at: now })
      .in("id", nowSent);
  }

  totalSent += nowSent.length;

  return new Response(
    JSON.stringify({ sent: totalSent, failed: totalFailed }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
});
