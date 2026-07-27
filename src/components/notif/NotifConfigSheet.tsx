import { useState, useMemo } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import {
  X,
  CalendarDays,
  BellRing,
  BellOff,
} from "lucide-react";
import { Activity, ActivityNotif } from "../../types";
import {
  SHEET,
  SHEET_MD,
  TODAY_STR,
  TODAY_MS,
  TOMORROW_STR,
  HOURS_ARR,
  MINS_ARR,
  AMPM_ARR,
} from "../../constants";
import { parseActivityDt } from "../../utils/activity";
import { Backdrop } from "../ui/Backdrop";
import { Drum } from "./Drum";
import { CalendarPicker } from "./CalendarPicker";

/** Short weekday letters in JS day-index order (0=Sun … 6=Sat) */
const DAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"] as const;

export function NotifConfigSheet({
  activity,
  onClose,
  onSave,
}: {
  activity: Activity;
  onClose: () => void;
  onSave: (n: ActivityNotif) => void;
}) {
  const n = activity.notif;
  const [enabled, setEnabled] = useState(n.status !== "off");
  const [nDate, setNDate] = useState(n.notifDate);
  const [hourIdx, setHourIdx] = useState(
    Math.max(0, HOURS_ARR.indexOf(String(n.notifHour))),
  );
  // minIdx is a direct 0-59 index matching MINS_ARR
  const [minIdx, setMinIdx] = useState(
    Math.min(Math.max(0, n.notifMin), 59),
  );
  const [ampmIdx, setAmpmIdx] = useState(
    Math.max(0, AMPM_ARR.indexOf(n.notifAmPm)),
  );
  const [showCalendar, setShowCalendar] = useState(false);

  // Build 7 consecutive days starting from today using local time
  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      // Use TODAY_MS (already midnight local) + offset
      const d = new Date(TODAY_MS + i * 86400000);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      const dateStr = `${year}-${month}-${day}`;
      return {
        str: dateStr,
        // getDay() returns 0-6 (Sun-Sat) — map to letter correctly
        letter: DAY_LETTERS[d.getDay()],
        num: d.getDate(),
      };
    });
  }, []);

  function dateLabel(s: string) {
    if (s === TODAY_STR) return "Today";
    if (s === TOMORROW_STR) return "Tomorrow";
    // Parse as local date to avoid UTC offset shifting the day
    return new Date(s + "T00:00:00").toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  }

  /** Preview string shown below the drum — always reflects current drum state */
  function previewLabel() {
    const h = parseInt(HOURS_ARR[hourIdx]);
    const m = MINS_ARR[minIdx];
    const ap = AMPM_ARR[ampmIdx];
    return `${dateLabel(nDate)}, ${h}:${m} ${ap.toUpperCase()}`;
  }

  function handleHourChange(newIdx: number) {
    const old = hourIdx;
    setHourIdx(newIdx);
    // Auto-swap am/pm when wrapping across 12 → 1 or 1 → 12 boundary
    if (
      (old === 0 && newIdx === 11) ||
      (old === 11 && newIdx === 0)
    ) {
      setAmpmIdx((prev) => 1 - prev);
    }
  }

  function handleSave() {
    if (!enabled) {
      onSave({
        status: "off",
        notifDate: nDate,
        notifHour: parseInt(HOURS_ARR[hourIdx]),
        notifMin: minIdx,
        notifAmPm: AMPM_ARR[ampmIdx] as "am" | "pm",
      });
      return;
    }

    // Build notification datetime
    let h = parseInt(HOURS_ARR[hourIdx]);
    const ap = AMPM_ARR[ampmIdx];
    if (ap === "am" && h === 12) h = 0;
    if (ap === "pm" && h !== 12) h += 12;
    const notifDt = new Date(
      `${nDate}T${String(h).padStart(2, "0")}:${MINS_ARR[minIdx]}:00`,
    );
    const now = new Date();
    const deadlineDt = parseActivityDt(activity);

    if (notifDt <= now) {
      toast.error("Reminder must be set in the future.");
      return;
    }
    if (notifDt >= deadlineDt) {
      const dl =
        activity.time +
        " on " +
        new Date(activity.date + "T00:00:00").toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });
      toast.error(`Reminder must be before the deadline (${dl}).`);
      return;
    }
    onSave({
      status: "scheduled",
      notifDate: nDate,
      notifHour: parseInt(HOURS_ARR[hourIdx]),
      notifMin: minIdx,
      notifAmPm: AMPM_ARR[ampmIdx] as "am" | "pm",
    });
  }

  return (
    <>
      <Backdrop onClose={onClose} />
      <motion.div
        initial={{ y: "100%", opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0, transition: { duration: 0.2, ease: [0.4, 0, 1, 1] } }}
        transition={{
          type: "spring",
          damping: 28,
          stiffness: 280,
        }}
        className={`absolute bottom-0 left-0 right-0 z-[70] flex flex-col ${SHEET} ${SHEET_MD}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 pt-4 pb-2 shrink-0">
          <div className="min-w-0">
            <h2 className="font-extrabold text-base">Set Reminder</h2>
            <p className="text-xs text-muted-foreground truncate">
              {activity.title} · {activity.time}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-secondary active:scale-90 transition-all shrink-0 ml-2"
          >
            <X size={16} className="text-muted-foreground" />
          </button>
        </div>

        {/* Enable toggle */}
        <div className="px-4 py-2 shrink-0">
          <button
            onClick={() => setEnabled((v) => !v)}
            className="w-full flex items-center justify-between bg-secondary rounded-2xl px-4 py-3 active:scale-[0.98] transition-all"
          >
            <div className="flex items-center gap-2.5">
              {enabled ? (
                <BellRing size={17} className="text-emerald-600" />
              ) : (
                <BellOff size={17} className="text-muted-foreground" />
              )}
              <span className="text-sm font-semibold">Reminder</span>
            </div>
            <div
              className={`w-11 h-6 rounded-full p-0.5 transition-colors ${enabled ? "bg-primary" : "bg-black/15"}`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${enabled ? "translate-x-5" : ""}`}
              />
            </div>
          </button>
        </div>

        {/* Drum section */}
        <div
          className={`shrink-0 transition-opacity ${enabled ? "opacity-100" : "opacity-30 pointer-events-none"}`}
        >
          <div className="flex items-center px-6">
            <Drum
              items={HOURS_ARR}
              idx={hourIdx}
              onIdx={handleHourChange}
            />
            <span
              className="shrink-0 text-2xl font-black pb-px"
              style={{ color: "var(--foreground)", opacity: 0.3 }}
            >
              :
            </span>
            <Drum
              items={MINS_ARR}
              idx={minIdx}
              onIdx={setMinIdx}
            />
            <div className="shrink-0 w-2" />
            <Drum
              items={AMPM_ARR}
              idx={ampmIdx}
              onIdx={setAmpmIdx}
              circular={false}
            />
          </div>

          {/* Live preview — always in sync with drum state */}
          <p className="text-center text-xs text-muted-foreground pb-1 font-medium">
            {enabled ? previewLabel() : ""}
          </p>
        </div>

        {/* Date row */}
        <div
          className={`flex items-center justify-between px-4 pt-2 pb-1 shrink-0 transition-opacity ${enabled ? "opacity-100" : "opacity-30 pointer-events-none"}`}
        >
          <p className="text-sm font-bold text-foreground">
            {dateLabel(nDate)}
          </p>
          <button
            onClick={() => setShowCalendar(true)}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-secondary active:scale-90 transition-all"
          >
            <CalendarDays size={17} className="text-muted-foreground" />
          </button>
        </div>

        {/* Week strip — 7 days from today */}
        <div
          className={`flex px-3 pb-3 gap-1 shrink-0 transition-opacity ${enabled ? "opacity-100" : "opacity-30 pointer-events-none"}`}
        >
          {weekDays.map((d) => {
            const sel = d.str === nDate;
            const isDL = d.str === activity.date;
            return (
              <button
                key={d.str}
                onClick={() => setNDate(d.str)}
                className={`flex-1 flex flex-col items-center py-2 rounded-xl transition-all active:scale-95 ${
                  sel
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-secondary"
                }`}
              >
                <span className="text-[10px] font-bold">{d.letter}</span>
                <span className="text-sm font-extrabold">{d.num}</span>
                {/* Blue dot marks the activity deadline day */}
                <span
                  className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                    isDL
                      ? sel
                        ? "bg-white/70"
                        : "bg-blue-500"
                      : "invisible"
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Save */}
        <div className="px-4 pt-1 pb-6 shrink-0">
          <button
            onClick={handleSave}
            className="w-full bg-primary text-primary-foreground font-bold py-3.5 rounded-xl text-sm shadow-[0_4px_14px_rgba(79,70,229,0.35)] active:scale-[0.98] transition-all"
          >
            Save
          </button>
        </div>
      </motion.div>

      {/* Custom calendar popup */}
      <AnimatePresence>
        {showCalendar && (
          <CalendarPicker
            value={nDate}
            minDate={TODAY_STR}
            maxDate={activity.date}
            deadlineDate={activity.date}
            onChange={setNDate}
            onClose={() => setShowCalendar(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
