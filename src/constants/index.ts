import { ResourceCategory } from "../types";

// ─── Resource categories ────────────────────────────────────────────────────────

export const RESOURCE_CATEGORIES: ResourceCategory[] = [
  "Notes",
  "Book",
  "Slides",
  "Question Paper",
  "Reference",
  "Other",
];

// ─── Today / Tomorrow ───────────────────────────────────────────────────────────

function getTodayStr(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export const TODAY_STR = getTodayStr();
export const TODAY_MS = new Date(TODAY_STR + "T00:00:00").getTime();

export const TOMORROW_STR = (() => {
  const d = new Date(TODAY_MS + 86400000);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
})();

// ─── Constants / shared styles ──────────────────────────────────────────────────

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
export const WD = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export const CARD =
  "bg-card rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.04),0_4px_16px_rgba(0,0,0,0.05)]";
export const SHEET =
  "bg-card rounded-t-3xl md:rounded-2xl shadow-[0_-8px_40px_rgba(0,0,0,0.16)] md:shadow-[0_16px_48px_rgba(0,0,0,0.22)]";
// md: classes to reposition a bottom-sheet into a centered modal on desktop.
// Apply these alongside the SHEET constant on the sheet's outer motion.div.
// Uses margin-auto centering (no transform conflict with Framer Motion).
export const SHEET_MD =
  "md:inset-0 md:m-auto md:w-[90vw] md:max-w-lg md:h-fit md:max-h-[85vh]";
export const inputCls =
  "w-full bg-secondary rounded-xl px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/30 transition-shadow";

// ─── Drum constants ─────────────────────────────────────────────────────────────

export const D_H = 52; // px per item
export const D_VIS = 3; // visible items (prev, center, next)
export const HOURS_ARR = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "11",
  "12",
];
export const MINS_ARR = Array.from({ length: 60 }, (_, i) =>
  String(i).padStart(2, "0"),
);
export const AMPM_ARR = ["am", "pm"];
