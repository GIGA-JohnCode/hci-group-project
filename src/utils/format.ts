import { ActivityNotif } from "../types";
import { TODAY_STR, TOMORROW_STR } from "../constants";

export function formatDate(dateStr: string) {
  return new Date(dateStr + "T00:00:00").toLocaleDateString(
    "en-US",
    {
      weekday: "short",
      month: "short",
      day: "numeric",
    },
  );
}

export function formatNotifDateTime(n: ActivityNotif): string {
  const min = String(n.notifMin).padStart(2, "0");
  let dl: string;
  if (n.notifDate === TODAY_STR) dl = "Today";
  else if (n.notifDate === TOMORROW_STR) dl = "Tomorrow";
  else
    dl = new Date(n.notifDate + "T00:00:00").toLocaleDateString(
      "en-US",
      { month: "short", day: "numeric" },
    );
  return `${dl}, ${n.notifHour}:${min} ${n.notifAmPm.toUpperCase()}`;
}
