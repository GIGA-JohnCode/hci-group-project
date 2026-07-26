import { supabase } from "../lib/supabase";
import { Activity, ActivityNotif } from "../types";

const TYPE_TO_DB: Record<string, string> = {
  "Class Test": "class_test",
  "Lab Task": "lab_task",
  "Assignment": "assignment",
  "Quiz": "quiz",
  "Notice": "notice",
};
const TYPE_FROM_DB: Record<string, string> = Object.fromEntries(
  Object.entries(TYPE_TO_DB).map(([k, v]) => [v, k])
);
import { defaultNotif } from "../utils/activity";

// ─── DB row types ─────────────────────────────────────────────────────────────

interface DBActivity {
  id: string;
  title: string;
  type: string;
  course_id: string;
  description: string | null;
  activity_date: string | null;
  activity_time: string | null;
  scope: string | null;
  created_at: string;
  updated_at: string;
  courses?: { course_code: string; course_name: string } | null;
  due_notifications?: DBDueNotif[];
  // Supabase COUNT subquery returns an array of { count: string }
  activity_resources?: { count: string }[];
}

interface DBDueNotif {
  id: string;
  user_id: string;
  remind_at: string;
  status: string;
}

// ─── Notification helpers ─────────────────────────────────────────────────────

/**
 * Converts a UTC ISO timestamp from Supabase into a local ActivityNotif.
 * Uses Date local getters so the displayed time matches the device timezone.
 */
function isoToNotif(isoTime: string): ActivityNotif {
  const d = new Date(isoTime);
  const now = new Date();
  const status: ActivityNotif["status"] = d > now ? "scheduled" : "pushed";
  // Build date string from LOCAL components (avoids UTC midnight edge case)
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const notifDate = `${year}-${month}-${day}`;
  const h = d.getHours(); // local hour
  const amPm: "am" | "pm" = h < 12 ? "am" : "pm";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  const min = d.getMinutes(); // preserve exact minutes
  return { status, notifDate, notifHour: hour12, notifMin: min, notifAmPm: amPm };
}

/**
 * Converts a local ActivityNotif into a UTC ISO string for storage in Supabase timestamptz.
 * Constructs a local Date then calls toISOString() to get the correct UTC offset.
 */
function notifToIso(notif: ActivityNotif): string | null {
  if (notif.status === "off" || !notif.notifDate) return null;
  const h24 =
    notif.notifAmPm === "am"
      ? notif.notifHour === 12 ? 0 : notif.notifHour
      : notif.notifHour === 12 ? 12 : notif.notifHour + 12;
  const [y, mo, d] = notif.notifDate.split("-").map(Number);
  // Construct as a local Date so toISOString() produces the correct UTC offset
  const localDt = new Date(y, mo - 1, d, h24, notif.notifMin, 0, 0);
  return localDt.toISOString();
}

// ─── OneSignal push helper ────────────────────────────────────────────────────

const OS_APP_ID =
  import.meta.env.VITE_ONESIGNAL_APP_ID ||
  "21aa1004-4174-417b-b1c5-c570243d9970";
const OS_REST_KEY =
  import.meta.env.VITE_ONESIGNAL_REST_API_KEY ||
  "REDACTED";

/**
 * Send an immediate push notification to all users EXCEPT the given userId.
 * Uses include_external_user_ids (instead of segments) so the excluded user
 * never receives the notification even if they are on the same device.
 */
async function onesignalBroadcast(opts: {
  heading: string;
  content: string;
  excludeUserId?: string;
  data?: Record<string, string>;
}) {
  try {
    // Fetch all user IDs from profiles
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id");

    const allIds: string[] = (profiles ?? []).map((p) => p.id);

    // Exclude the actor so they don't receive their own notification
    const targetIds = opts.excludeUserId
      ? allIds.filter((id) => id !== opts.excludeUserId)
      : allIds;

    if (targetIds.length === 0) return;

    const body: Record<string, unknown> = {
      app_id: OS_APP_ID,
      include_external_user_ids: targetIds,
      channel_for_external_user_ids: "push",
      headings: { en: opts.heading },
      contents: { en: opts.content },
    };
    if (opts.data) {
      body.data = opts.data;
    }
    await fetch("https://onesignal.com/api/v1/notifications", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${OS_REST_KEY}`,
      },
      body: JSON.stringify(body),
    });
  } catch (err) {
    console.error("[OneSignal] Broadcast error:", err);
  }
}

// ─── Mapper ───────────────────────────────────────────────────────────────────

export function dbToActivity(row: DBActivity, userId?: string): Activity {
  const date = row.activity_date ?? row.created_at.split("T")[0];
  const timeStr = row.activity_time ?? "";
  const m = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
  let dueDt: Date;
  if (m) {
    let h = parseInt(m[1]);
    const min = parseInt(m[2]);
    const ap = m[3].toLowerCase();
    if (ap === "am" && h === 12) h = 0;
    if (ap === "pm" && h !== 12) h += 12;
    dueDt = new Date(`${date}T${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}:00`);
  } else {
    dueDt = new Date(date + "T23:59:59");
  }
  const isPast = dueDt.getTime() < Date.now();

  const myNotif = userId
    ? row.due_notifications?.find((n) => n.user_id === userId)
    : row.due_notifications?.[0];

  const notif = myNotif
    ? isoToNotif(myNotif.remind_at)
    : { ...defaultNotif(date, row.activity_time ?? ""), status: "off" as const };

  // Resource count from Supabase COUNT subquery
  const resourceCount: number =
    row.activity_resources?.[0]?.count != null
      ? parseInt(String(row.activity_resources[0].count), 10)
      : 0;

  return {
    id: row.id,
    title: row.title,
    type: (TYPE_FROM_DB[row.type] ?? row.type) as Activity["type"],
    course: row.courses?.course_name ?? "",
    courseCode: row.courses?.course_code ?? "",
    date,
    time: row.activity_time ?? "",
    scope: row.scope ?? "",
    description: row.description ?? "",
    isPast,
    notif,
    resourceCount,
  };
}

// ─── CRUD ─────────────────────────────────────────────────────────────────────

const SELECT = `
  id, title, type, course_id, description, activity_date, activity_time, scope, created_at, updated_at,
  courses(course_code, course_name),
  due_notifications(id, user_id, remind_at, status),
  activity_resources(count)
`;

export async function fetchActivities(userId?: string): Promise<Activity[]> {
  const { data, error } = await supabase
    .from("activities")
    .select(SELECT)
    .order("activity_date", { ascending: true, nullsFirst: false });
  if (error) throw error;
  return (data as DBActivity[]).map((r) => dbToActivity(r, userId));
}

export async function createActivity(
  payload: {
    title: string;
    type: string;
    courseId: string;
    date: string;
    time: string;
    scope: string;
    description: string;
  },
  userId: string,
): Promise<Activity> {
  const { data, error } = await supabase
    .from("activities")
    .insert({
      title: payload.title,
      type: TYPE_TO_DB[payload.type] ?? payload.type,
      course_id: payload.courseId,
      description: payload.description || null,
      activity_date: payload.date || null,
      activity_time: payload.time || null,
      scope: payload.scope || null,
      created_by: userId,
    })
    .select(SELECT)
    .single();
  if (error) throw error;

  const row = data as DBActivity;

  // 1. Schedule 24h pre-deadline reminders in `due_notifications` for ALL users
  const notif = defaultNotif(payload.date, payload.time);
  const remindAt = notifToIso(notif);
  if (remindAt && new Date(remindAt) > new Date()) {
    // Only schedule if the 24h reminder is still in the future
    const { data: userProfiles } = await supabase.from("profiles").select("id");
    const targetUserIds = userProfiles && userProfiles.length > 0
      ? userProfiles.map((u) => u.id)
      : [userId];

    const dueRows = targetUserIds.map((uId) => ({
      activity_id: row.id,
      user_id: uId,
      remind_at: remindAt,
      status: "scheduled",
    }));

    const { error: insertErr } = await supabase.from("due_notifications").insert(dueRows);
    if (insertErr) console.error("[createActivity] due_notifications insert error:", insertErr);
  }

  // 2. Broadcast immediate push notification to all users except creator
  const courseLabel = row.courses?.course_code ?? "";
  await onesignalBroadcast({
    heading: `New ${payload.type}: ${payload.title}`,
    content: `${courseLabel ? courseLabel + " · " : ""}Due ${payload.date}${payload.time ? " at " + payload.time : ""}`,
    excludeUserId: userId,
    data: { activity_id: row.id },
  });

  const { data: full, error: fullErr } = await supabase
    .from("activities")
    .select(SELECT)
    .eq("id", row.id)
    .single();
  if (fullErr) throw fullErr;
  return dbToActivity(full as DBActivity, userId);
}

export async function updateActivity(
  id: string,
  payload: {
    title: string;
    type: string;
    courseId: string;
    date: string;
    time: string;
    scope: string;
    description: string;
  },
  userId: string,
  prevNotif: ActivityNotif,
): Promise<Activity> {
  const { error } = await supabase
    .from("activities")
    .update({
      title: payload.title,
      type: TYPE_TO_DB[payload.type] ?? payload.type,
      course_id: payload.courseId,
      description: payload.description || null,
      activity_date: payload.date || null,
      activity_time: payload.time || null,
      scope: payload.scope || null,
    })
    .eq("id", id);
  if (error) throw error;

  // Re-schedule 24h pre-deadline for ALL users whose notification was not off.
  // This recalculates based on the NEW date/time.
  const newDefaultNotif = defaultNotif(payload.date, payload.time);
  const newRemindAt = notifToIso(newDefaultNotif);
  if (newRemindAt && new Date(newRemindAt) > new Date()) {
    // Only reschedule if the reminder is still in the future
    const { data: existingNotifs } = await supabase
      .from("due_notifications")
      .select("user_id, status")
      .eq("activity_id", id);

    const { data: userProfiles } = await supabase.from("profiles").select("id");
    const allUserIds = userProfiles?.map((u) => u.id) ?? [userId];

    // Build a set of users who have explicitly turned OFF notifications
    const optedOut = new Set(
      (existingNotifs ?? [])
        .filter((n) => n.status === "off")
        .map((n) => n.user_id)
    );

    // Update reminders for users who have not opted out
    const updateRows = allUserIds
      .filter((uId) => !optedOut.has(uId))
      .map((uId) => ({
        activity_id: id,
        user_id: uId,
        remind_at: newRemindAt,
        status: "scheduled",
      }));

    if (updateRows.length > 0) {
      await supabase
        .from("due_notifications")
        .upsert(updateRows, { onConflict: "activity_id,user_id" });
    }
  }

  // Broadcast push notification about the update to all except the editor
  await onesignalBroadcast({
    heading: `Activity Updated: ${payload.title}`,
    content: `${payload.type} · Now due ${payload.date}${payload.time ? " at " + payload.time : ""}`,
    excludeUserId: userId,
    data: { activity_id: id },
  });

  const { data, error: fetchErr } = await supabase
    .from("activities")
    .select(SELECT)
    .eq("id", id)
    .single();
  if (fetchErr) throw fetchErr;
  return dbToActivity(data as DBActivity, userId);
}

export async function deleteActivity(id: string, userId?: string, activityTitle?: string, activityType?: string): Promise<void> {
  // Broadcast cancellation push BEFORE deleting (so we still have data to describe it)
  if (activityTitle) {
    await onesignalBroadcast({
      heading: `Activity Cancelled: ${activityTitle}`,
      content: `${activityType ?? "Activity"} has been removed`,
      excludeUserId: userId,
      data: { activity_id: id },
    });
  }

  // Clean up associated notifications
  await supabase.from("due_notifications").delete().eq("activity_id", id);

  const { error } = await supabase.from("activities").delete().eq("id", id);
  if (error) throw error;
}

export async function deleteActivitiesById(ids: string[], userId?: string, activities?: { id: string; title: string; type: string }[]): Promise<void> {
  // Broadcast for each deleted activity
  if (activities && activities.length > 0) {
    for (const act of activities) {
      await onesignalBroadcast({
        heading: `Activity Cancelled: ${act.title}`,
        content: `${act.type} has been removed`,
        excludeUserId: userId,
        data: { activity_id: act.id },
      });
    }
  }

  // Clean up associated notifications
  await supabase.from("due_notifications").delete().in("activity_id", ids);

  const { error } = await supabase.from("activities").delete().in("id", ids);
  if (error) throw error;
}

export async function updateNotif(
  activityId: string,
  userId: string,
  notif: ActivityNotif,
): Promise<void> {
  if (notif.status === "off") {
    // Delete the due_notification row to turn it off
    await supabase
      .from("due_notifications")
      .delete()
      .eq("activity_id", activityId)
      .eq("user_id", userId);
    return;
  }
  const remindAt = notifToIso(notif);
  if (!remindAt) return;
  const { error } = await supabase.from("due_notifications").upsert(
    { activity_id: activityId, user_id: userId, remind_at: remindAt, status: notif.status },
    { onConflict: "activity_id,user_id" },
  );
  if (error) throw error;
}

/** Reusable export — lets other code convert a local ActivityNotif to UTC ISO */
export { notifToIso };
