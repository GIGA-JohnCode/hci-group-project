import { Activity, ActivityNotif, ActivityType } from "../types";
import { TODAY_MS } from "../constants";

export function typeConfig(type: ActivityType) {
  const map = {
    "Class Test": { text: "text-red-500", dot: "bg-red-500" },
    "Lab Task": {
      text: "text-emerald-600",
      dot: "bg-emerald-600",
    },
    Assignment: {
      text: "text-indigo-500",
      dot: "bg-indigo-500",
    },
    Quiz: { text: "text-amber-600", dot: "bg-amber-600" },
  };
  return map[type];
}

function formatLocalDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function daysUntil(dateStr: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr + "T00:00:00");
  const diff = Math.round((target.getTime() - today.getTime()) / 86400000);
  if (diff < 0)
    return { label: "Past", color: "text-muted-foreground" };
  if (diff === 0)
    return { label: "Today", color: "text-red-600" };
  if (diff === 1)
    return { label: "Tomorrow", color: "text-amber-600" };
  if (diff <= 5)
    return { label: `${diff}d left`, color: "text-amber-600" };
  return { label: `${diff}d left`, color: "text-emerald-700" };
}

export function defaultNotif(
  actDate: string,
  actTime: string,
): ActivityNotif {
  const m = actTime.match(/(\d+):(\d+)\s*(AM|PM)/i);
  const h = m ? parseInt(m[1]) % 12 || 12 : 10;
  const min = m ? (Math.round(parseInt(m[2]) / 5) * 5) % 60 : 0;
  const ap = m ? (m[3].toLowerCase() as "am" | "pm") : "am";
  const d = new Date(actDate + "T00:00:00");
  d.setDate(d.getDate() - 1);
  return {
    status: "scheduled",
    notifDate: formatLocalDate(d),
    notifHour: h,
    notifMin: min,
    notifAmPm: ap,
  };
}

export function parseActivityDt(activity: Activity): Date {
  const m = activity.time.match(/(\d+):(\d+)\s*(AM|PM)/i);
  if (!m) return new Date(activity.date + "T23:59:59");
  let h = parseInt(m[1]);
  const min = parseInt(m[2]);
  const ap = m[3].toLowerCase();
  if (ap === "am" && h === 12) h = 0;
  if (ap === "pm" && h !== 12) h += 12;
  return new Date(
    `${activity.date}T${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}:00`,
  );
}
