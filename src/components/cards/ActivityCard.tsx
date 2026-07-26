import React, { useState, useMemo } from "react";
import {
  CalendarDays,
  BookOpen,
  Clock,
  BellRing,
  BellOff,
} from "lucide-react";
import { Activity } from "../../types";
import { CARD } from "../../constants";
import { typeConfig, daysUntil } from "../../utils/activity";
import { formatDate } from "../../utils/format";
import { useLongPress } from "../../hooks/useLongPress";
import { SelectDot } from "../ui/SelectDot";
import { CardMenuBtn } from "../ui/CardMenuBtn";

/**
 * Compute the actual bell icon state based on the stored drum values and
 * current time — avoids stale "scheduled" state when the reminder has fired.
 *
 * Returns:
 *  - "scheduled" → green animated bell (reminder is in the future)
 *  - "pushed"    → no icon (reminder has fired)
 *  - "off"       → grey crossed bell
 */
function notifDisplayState(
  notif: Activity["notif"],
): "scheduled" | "pushed" | "off" {
  if (notif.status === "off") return "off";
  // Recompute the reminder datetime from stored drum values to handle stale
  // in-memory status (e.g. when notification fires while app is open).
  const h24 =
    notif.notifAmPm === "am"
      ? notif.notifHour === 12 ? 0 : notif.notifHour
      : notif.notifHour === 12 ? 12 : notif.notifHour + 12;
  const [y, mo, d] = notif.notifDate.split("-").map(Number);
  const remindDt = new Date(y, mo - 1, d, h24, notif.notifMin, 0, 0);
  return remindDt > new Date() ? "scheduled" : "pushed";
}

export function ActivityCard({
  activity,
  onTap,
  onResources,
  showMenu,
  onMenu,
  selectMode,
  selected,
  onEnterSelectMode,
  onToggleSelect,
}: {
  activity: Activity;
  onTap: (a: Activity) => void;
  onResources?: (a: Activity) => void;
  showMenu?: boolean;
  onMenu?: (a: Activity, rect: DOMRect) => void;
  selectMode?: boolean;
  selected?: boolean;
  onEnterSelectMode?: (id: string) => void;
  onToggleSelect?: (id: string) => void;
}) {
  const tc = typeConfig(activity.type);
  const du = daysUntil(activity.date);
  const bellState = useMemo(() => notifDisplayState(activity.notif), [activity.notif]);
  const [cardPressed, setCardPressed] = useState(false);
  const lp = useLongPress(() => {
    if (onEnterSelectMode) onEnterSelectMode(activity.id);
  });

  function handleClick() {
    if (lp.fired.current) {
      lp.fired.current = false;
      return;
    }
    if (selectMode) {
      onToggleSelect?.(activity.id);
    } else {
      onTap(activity);
    }
  }

  function handlePointerDown(e: React.PointerEvent) {
    if ((e.target as HTMLElement).closest("button")) {
      setCardPressed(false);
      return;
    }
    setCardPressed(true);
    lp.onPointerDown();
  }
  function handlePointerUp() {
    setCardPressed(false);
    lp.onPointerUp();
  }
  function handlePointerLeave() {
    setCardPressed(false);
    lp.onPointerLeave();
  }
  function handlePointerCancel() {
    setCardPressed(false);
    lp.onPointerCancel();
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerCancel}
      onContextMenu={(e) => e.preventDefault()}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") handleClick();
      }}
      className={`w-full text-left px-4 pt-3.5 pb-3 transition-all select-none cursor-pointer ${CARD} ${
        selected ? "ring-2 ring-primary bg-primary/5" : ""
      } ${cardPressed ? "scale-[0.98]" : ""}`}
    >
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="flex items-center gap-1.5 min-w-0">
          {selectMode && <SelectDot selected={!!selected} />}
          <span
            className={`text-[13px] font-medium uppercase ${tc.text}`}
          >
            {activity.type}
          </span>
          {/* Bell icon next to type — clearly about the reminder, not the countdown */}
          {bellState === "scheduled" && (
            <BellRing
              size={12}
              className="text-emerald-600 animate-pulse shrink-0"
              aria-label="Notification scheduled"
            />
          )}
          {bellState === "off" && (
            <BellOff
              size={12}
              className="text-muted-foreground/50 shrink-0"
              aria-label="Notifications off"
            />
          )}
          {/* bellState === "pushed" → render nothing */}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <span className="text-[13px] font-medium text-muted-foreground">
            {du.label}
          </span>
          {/* Always reserve the 3-dot slot to keep top-row height stable */}
          <div className="w-8 h-8 shrink-0">
            {!selectMode && showMenu && onMenu && (
              <CardMenuBtn
                onClick={(e) => {
                  e.stopPropagation();
                  onMenu(
                    activity,
                    (
                      e.currentTarget as HTMLElement
                    ).getBoundingClientRect(),
                  );
                }}
              />
            )}
          </div>
        </div>
      </div>
      <p className="font-bold text-[15px] text-foreground mb-1 leading-snug">
        {activity.title}
      </p>
      <p className="text-[13px] font-medium text-muted-foreground mb-1">
        {activity.courseCode} · {activity.course}
      </p>
      {/* Always reserve the bottom row height via the w-10 h-10 slot */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-5 min-w-0 text-[13px] font-medium text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <CalendarDays size={13} />
            {formatDate(activity.date)}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock size={13} />
            {activity.time}
          </span>
        </div>
        <div className="w-10 h-10 shrink-0 flex items-center justify-center">
          {!selectMode && onResources && (
            <div className="relative">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onResources(activity);
                }}
                onPointerDown={(e) => e.stopPropagation()}
                aria-label="View resources"
                className="w-10 h-10 grid place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_2px_8px_rgba(79,70,229,0.35)] active:scale-90 transition-all"
              >
                <BookOpen size={17} />
              </button>
              {/* Resource count badge — only rendered when count > 0 */}
              {(activity.resourceCount ?? 0) > 0 && (
                <span
                  className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-[3px] rounded-full bg-slate-800 text-slate-100 text-[10px] font-bold leading-none flex items-center justify-center shadow-sm pointer-events-none"
                  aria-label={`${activity.resourceCount} resources`}
                >
                  {(activity.resourceCount ?? 0) > 99 ? "99+" : activity.resourceCount}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
