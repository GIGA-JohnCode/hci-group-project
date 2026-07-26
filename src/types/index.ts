// ─── Types ────────────────────────────────────────────────────────────────────

export type ActivityType =
  "Class Test" | "Lab Task" | "Assignment" | "Quiz";
export type Tab = "activities" | "calendar" | "resources";

export type NotifStatus = "scheduled" | "pushed" | "off";
export interface ActivityNotif {
  status: NotifStatus;
  notifDate: string; // YYYY-MM-DD the notification fires
  notifHour: number; // 1-12
  notifMin: number; // 0, 5, 10 … 55
  notifAmPm: "am" | "pm";
}

export type ResourceCategory =
  | "Notes"
  | "Book"
  | "Slides"
  | "Question Paper"
  | "Reference"
  | "Other";

export interface Activity {
  id: string;
  title: string;
  type: ActivityType;
  course: string;
  courseCode: string;
  date: string;
  time: string;
  scope: string;
  description: string;
  isPast?: boolean;
  notif: ActivityNotif;
  resourceCount?: number;
}

export interface Resource {
  id: string;
  name: string;
  type: "pdf" | "link" | "image" | "doc";
  category: ResourceCategory;
  addedBy: string;
  activityIds: string[];
  courseCode: string;
  size?: string;
  description?: string;
  url?: string;
}

export interface Course {
  id: string;
  code: string;
  name: string;
  instructor: string;
}
