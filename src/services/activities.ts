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
}

interface DBDueNotif {
  id: string;
  user_id: string;
  remind_at: string;
  status: string;
}

// ─── Notification helpers ─────────────────────────────────────────────────────

function isoToNotif(isoTime: string, actDate: string): ActivityNotif {
  const d = new Date(isoTime);
  const now = new Date();
  const status: ActivityNotif["status"] = d > now ? "scheduled" : "pushed";
  const notifDate = d.toISOString().split("T")[0];
  const h = d.getHours();
  const amPm: "am" | "pm" = h < 12 ? "am" : "pm";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  const min = Math.round(d.getMinutes() / 5) * 5;
  return { status, notifDate, notifHour: hour12, notifMin: min, notifAmPm: amPm };
}

function notifToIso(notif: ActivityNotif): string | null {
  if (notif.status === "off" || !notif.notifDate) return null;
  const h24 =
    notif.notifAmPm === "am"
      ? notif.notifHour === 12 ? 0 : notif.notifHour
      : notif.notifHour === 12 ? 12 : notif.notifHour + 12;
  return `${notif.notifDate}T${String(h24).padStart(2, "0")}:${String(notif.notifMin).padStart(2, "0")}:00`;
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
    ? isoToNotif(myNotif.remind_at, date)
    : { ...defaultNotif(date, row.activity_time ?? ""), status: "off" as const };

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
  };
}

// ─── CRUD ─────────────────────────────────────────────────────────────────────

const SELECT = `
  id, title, type, course_id, description, activity_date, activity_time, scope, created_at, updated_at,
  courses(course_code, course_name),
  due_notifications(id, user_id, remind_at, status)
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
  if (remindAt) {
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

    await supabase.from("due_notifications").upsert(dueRows, {
      onConflict: "activity_id,user_id",
    });
  }

  // 2. Broadcast immediate OneSignal push notification to all users except creator
  const appId =
    import.meta.env.VITE_ONESIGNAL_APP_ID ||
    "21aa1004-4174-417b-b1c5-c570243d9970";
  const restKey =
    import.meta.env.VITE_ONESIGNAL_REST_API_KEY ||
    "REDACTED";
  try {
    await fetch("https://onesignal.com/api/v1/notifications", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${restKey}`,
      },
      body: JSON.stringify({
        app_id: appId,
        included_segments: ["All"],
        // Exclude the creator so they don't get notified about their own activity
        excluded_external_user_ids: [userId],
        headings: { en: `New ${payload.type}: ${payload.title}` },
        contents: {
          en: `${payload.courseId ? `${payload.type} · ` : ""}Due ${payload.date}${payload.time ? " at " + payload.time : ""}`,
        },
        data: { activity_id: row.id },
      }),
    });
  } catch (err) {
    console.error("[OneSignal] Broadcast error:", err);
  }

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

  // Re-arm notification if it wasn't explicitly off
  if (prevNotif.status !== "off") {
    const reArmed: ActivityNotif = { ...prevNotif, status: "scheduled" };
    const remindAt = notifToIso(reArmed);
    if (remindAt) {
      await supabase.from("due_notifications").upsert(
        { activity_id: id, user_id: userId, remind_at: remindAt, status: "scheduled" },
        { onConflict: "activity_id,user_id" },
      );
    }
  }

  const { data, error: fetchErr } = await supabase
    .from("activities")
    .select(SELECT)
    .eq("id", id)
    .single();
  if (fetchErr) throw fetchErr;
  return dbToActivity(data as DBActivity, userId);
}

export async function deleteActivity(id: string): Promise<void> {
  const { error } = await supabase.from("activities").delete().eq("id", id);
  if (error) throw error;
}

export async function deleteActivitiesById(ids: string[]): Promise<void> {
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
