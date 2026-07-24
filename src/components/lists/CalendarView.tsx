import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
import { Activity } from "../../types";
import { MONTHS, WD, TODAY_STR } from "../../constants";
import { getCalendarDays } from "../../utils/calendar";
import { formatDate } from "../../utils/format";
import { ActivityCard } from "../cards/ActivityCard";

export function CalendarView({
  year,
  month,
  activityDates,
  activities,
  onPrev,
  onNext,
  onPickMonth,
  selDate,
  setSelDate,
  onSelectActivity,
  onResources,
  onMenu,
  actSelectMode,
  selectedActIds,
  onEnterActSelectMode,
  onToggleActSelect,
  isAdmin,
}: {
  year: number;
  month: number;
  activityDates: Set<string>;
  activities: Activity[];
  onPrev: () => void;
  onNext: () => void;
  onPickMonth: (year: number, month: number) => void;
  selDate: string | null;
  setSelDate: (d: string | null) => void;
  onSelectActivity: (a: Activity) => void;
  onResources: (a: Activity) => void;
  onMenu: (a: Activity, rect: DOMRect) => void;
  actSelectMode: boolean;
  selectedActIds: Set<string>;
  onEnterActSelectMode: (id: string) => void;
  onToggleActSelect: (id: string) => void;
  isAdmin: boolean;
}) {
  const days = getCalendarDays(year, month);
  const [showPicker, setShowPicker] = useState(false);
  const [pickerYear, setPickerYear] = useState(year);

  function ds(day: number) {
    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  const selActivities = selDate
    ? activities.filter((a) => a.date === selDate)
    : [];

  return (
    <div className="h-full flex flex-col">
      {/* Activities section — top, scrollable */}
      <div className="flex-1 overflow-y-auto">
        {selDate ? (
          selActivities.length > 0 ? (
            <div className="px-4 pt-4 pb-2 space-y-3">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                {formatDate(selDate)}
              </p>
              {selActivities.map((a) => (
                <ActivityCard
                  key={a.id}
                  activity={a}
                  onTap={onSelectActivity}
                  onResources={onResources}
                  showMenu={true}
                  onMenu={onMenu}
                  selectMode={actSelectMode}
                  selected={selectedActIds.has(a.id)}
                  onEnterSelectMode={
                    isAdmin ? onEnterActSelectMode : undefined
                  }
                  onToggleSelect={onToggleActSelect}
                />
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <p className="text-sm text-muted-foreground">
                No activities on {formatDate(selDate)}
              </p>
            </div>
          )
        ) : (
          <div className="flex items-center justify-center h-full">
            <p className="text-sm text-muted-foreground">
              Tap a date to see activities
            </p>
          </div>
        )}
      </div>

      {/* Calendar — pinned to bottom */}
      <div className="shrink-0 bg-card shadow-[0_-4px_20px_rgba(0,0,0,0.06)] px-4 pt-4 pb-3 relative">
        {/* Month/Year quick picker — opens upward */}
        <AnimatePresence>
          {showPicker && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowPicker(false)}
              />
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.98 }}
                transition={{ duration: 0.14 }}
                className="absolute bottom-full left-4 right-4 mb-2 z-50 bg-card rounded-2xl p-4 shadow-[0_8px_40px_rgba(0,0,0,0.18)] ring-1 ring-black/5"
              >
                <div className="flex items-center justify-between mb-3">
                  <button
                    onClick={() => setPickerYear((y) => y - 1)}
                    className="w-8 h-8 flex items-center justify-center rounded-full bg-secondary active:scale-90 transition-all"
                  >
                    <ChevronLeft
                      size={16}
                      className="text-muted-foreground"
                    />
                  </button>
                  <span className="font-extrabold text-base">
                    {pickerYear}
                  </span>
                  <button
                    onClick={() => setPickerYear((y) => y + 1)}
                    className="w-8 h-8 flex items-center justify-center rounded-full bg-secondary active:scale-90 transition-all"
                  >
                    <ChevronRight
                      size={16}
                      className="text-muted-foreground"
                    />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {MONTHS.map((m, i) => {
                    const isCurrent =
                      pickerYear === year && i + 1 === month;
                    return (
                      <button
                        key={m}
                        onClick={() => {
                          onPickMonth(pickerYear, i + 1);
                          setShowPicker(false);
                        }}
                        className={`py-2.5 rounded-xl text-sm font-bold transition-all active:scale-95 ${
                          isCurrent
                            ? "bg-primary text-white shadow-[0_2px_8px_rgba(79,70,229,0.4)]"
                            : "bg-secondary text-foreground hover:bg-primary/10"
                        }`}
                      >
                        {m.slice(0, 3)}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        <div className="flex items-center justify-between mb-4">
          <button
            onClick={onPrev}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-secondary active:scale-95 transition-all"
          >
            <ChevronLeft
              size={18}
              className="text-muted-foreground"
            />
          </button>
          <button
            onClick={() => {
              setPickerYear(year);
              setShowPicker((p) => !p);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-secondary active:scale-95 transition-all"
          >
            <h2 className="font-extrabold text-base">
              {MONTHS[month - 1]} {year}
            </h2>
            <ChevronDown
              size={16}
              className={`text-muted-foreground transition-transform ${showPicker ? "rotate-180" : ""}`}
            />
          </button>
          <button
            onClick={onNext}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-secondary active:scale-95 transition-all"
          >
            <ChevronRight
              size={18}
              className="text-muted-foreground"
            />
          </button>
        </div>

        <div className="grid grid-cols-7 mb-1">
          {WD.map((d) => (
            <div
              key={d}
              className="text-center text-[10px] font-bold text-muted-foreground py-1"
            >
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-y-1">
          {days.map((day, i) => {
            if (!day) return <div key={i} />;
            const d = ds(day);
            const hasAct = activityDates.has(d);
            const isToday = d === TODAY_STR;
            const isSel = d === selDate;
            return (
              <button
                key={i}
                onClick={() => setSelDate(isSel ? null : d)}
                className={`relative flex items-center justify-center h-10 rounded-xl transition-all active:scale-95 text-sm font-semibold ${
                  isSel
                    ? "bg-primary text-white shadow-[0_2px_8px_rgba(79,70,229,0.4)]"
                    : hasAct
                      ? "bg-primary/10 text-primary font-extrabold"
                      : isToday
                        ? "ring-1 ring-inset ring-primary/40 text-primary"
                        : "text-foreground hover:bg-secondary"
                }`}
              >
                {day}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
