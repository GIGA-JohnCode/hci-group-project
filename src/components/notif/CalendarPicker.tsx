import { useState } from "react";
import { motion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { MONTHS, TODAY_STR } from "../../constants";
import { getCalendarDays } from "../../utils/calendar";

export function CalendarPicker({
  value,
  minDate,
  maxDate,
  deadlineDate,
  onChange,
  onClose,
}: {
  value: string;
  minDate: string;
  maxDate: string;
  deadlineDate: string;
  onChange: (d: string) => void;
  onClose: () => void;
}) {
  const init = value || minDate || TODAY_STR;
  const [vy, setVy] = useState(() =>
    parseInt(init.slice(0, 4)),
  );
  const [vm, setVm] = useState(() =>
    parseInt(init.slice(5, 7)),
  );
  const WD_LABELS = ["S", "M", "T", "W", "T", "F", "S"];
  const days = getCalendarDays(vy, vm);

  function ds(day: number) {
    return `${vy}-${String(vm).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }
  function prevMonth() {
    if (vm === 1) {
      setVm(12);
      setVy((y) => y - 1);
    } else setVm((m) => m - 1);
  }
  function nextMonth() {
    if (vm === 12) {
      setVm(1);
      setVy((y) => y + 1);
    } else setVm((m) => m + 1);
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-[80] bg-black/40"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.88, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.88, y: 16 }}
        transition={{
          type: "spring",
          damping: 26,
          stiffness: 320,
        }}
        className="fixed z-[81] left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[88%] max-w-xs bg-card rounded-2xl p-4 shadow-[0_16px_48px_rgba(0,0,0,0.28)] ring-1 ring-black/[0.05]"
      >
        {/* Month header */}
        <div className="flex items-center justify-between mb-3">
          <button
            onClick={prevMonth}
            className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center active:scale-90 transition-all"
          >
            <ChevronLeft
              size={15}
              className="text-foreground"
            />
          </button>
          <span className="text-sm font-extrabold">
            {MONTHS[vm - 1]} {vy}
          </span>
          <button
            onClick={nextMonth}
            className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center active:scale-90 transition-all"
          >
            <ChevronRight
              size={15}
              className="text-foreground"
            />
          </button>
        </div>

        {/* Weekday labels */}
        <div className="grid grid-cols-7 mb-1">
          {WD_LABELS.map((d, i) => (
            <div
              key={i}
              className="text-center text-[10px] font-bold text-muted-foreground py-1"
            >
              {d}
            </div>
          ))}
        </div>

        {/* Day grid */}
        <div className="grid grid-cols-7">
          {days.map((day, i) => {
            if (!day) return <div key={i} />;
            const d = ds(day);
            const disabled = d < minDate || d > maxDate;
            const sel = d === value;
            const isToday = d === TODAY_STR;
            const isDL = d === deadlineDate;
            return (
              <button
                key={i}
                onClick={() => {
                  if (!disabled) {
                    onChange(d);
                    onClose();
                  }
                }}
                disabled={disabled}
                className={`relative flex flex-col items-center justify-center h-9 rounded-xl transition-all active:scale-90 text-sm font-semibold mx-px ${
                  disabled
                    ? "text-muted-foreground/25 cursor-not-allowed"
                    : sel
                      ? "bg-primary text-primary-foreground shadow-[0_2px_8px_rgba(79,70,229,0.35)]"
                      : isToday
                        ? "ring-1 ring-inset ring-primary/50 text-primary"
                        : "text-foreground hover:bg-secondary"
                }`}
              >
                {day}
                {isDL && !disabled && (
                  <span
                    className={`absolute bottom-[3px] w-1.5 h-1.5 rounded-full ${sel ? "bg-white/70" : "bg-blue-500"}`}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex justify-between mt-3 pt-3 border-t border-border/50">
          <button
            onClick={onClose}
            className="text-sm font-semibold text-muted-foreground px-3 py-1.5 rounded-xl hover:bg-secondary transition-all active:scale-95"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              if (
                TODAY_STR >= minDate &&
                TODAY_STR <= maxDate
              ) {
                onChange(TODAY_STR);
              }
              onClose();
            }}
            className="text-sm font-semibold text-primary px-3 py-1.5 rounded-xl hover:bg-primary/10 transition-all active:scale-95"
          >
            Today
          </button>
        </div>
      </motion.div>
    </>
  );
}
