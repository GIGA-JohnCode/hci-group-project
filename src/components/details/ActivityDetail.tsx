import { useState } from "react";
import { AnimatePresence } from "motion/react";
import {
  CalendarDays,
  ChevronRight,
  BookOpen,
  Pencil,
  Trash2,
  Clock,
  Bell,
  BellRing,
  BellOff,
} from "lucide-react";
import { Activity, Resource } from "../../types";
import { CARD } from "../../constants";
import { typeConfig, daysUntil } from "../../utils/activity";
import { formatDate, formatNotifDateTime } from "../../utils/format";
import { ConfirmDialog } from "../ui/ConfirmDialog";

export function ActivityDetail({
  activity,
  resources,
  isAdmin,
  onShowResources,
  onDelete,
  onModify,
  onConfigureNotif,
}: {
  activity: Activity;
  resources: Resource[];
  isAdmin: boolean;
  onShowResources: () => void;
  onDelete: () => void;
  onModify: () => void;
  onConfigureNotif: () => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const tc = typeConfig(activity.type);
  const du = daysUntil(activity.date);
  const combined = [activity.scope, activity.description]
    .filter(Boolean)
    .join("\n\n");

  return (
    <div className="px-4 py-4 space-y-4">
      <AnimatePresence>
        {confirmDelete && (
          <ConfirmDialog
            title="Delete activity?"
            message={`"${activity.title}" will be permanently removed.`}
            confirmLabel="Delete"
            onCancel={() => setConfirmDelete(false)}
            onConfirm={onDelete}
          />
        )}
      </AnimatePresence>

      <div className="flex items-center justify-between">
        <span
          className={`text-[10px] font-bold uppercase tracking-wider ${tc.text}`}
        >
          {activity.type}
        </span>
        <span className={`text-sm font-bold ${du.color}`}>
          {du.label}
        </span>
      </div>

      <div>
        <h2 className="text-2xl font-extrabold leading-tight mb-1">
          {activity.title}
        </h2>
        <p className="text-sm text-muted-foreground">
          {activity.courseCode} · {activity.course}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="flex items-center gap-1.5 bg-secondary rounded-full px-3 py-1.5">
          <CalendarDays
            size={12}
            className="text-muted-foreground"
          />
          <span className="text-xs font-semibold">
            {formatDate(activity.date)}
          </span>
        </div>
        <div className="flex items-center gap-1.5 bg-secondary rounded-full px-3 py-1.5">
          <Clock size={12} className="text-muted-foreground" />
          <span className="text-xs font-semibold">
            {activity.time}
          </span>
        </div>
      </div>

      <div className={`${CARD} p-4`}>
        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-2">
          Description
        </p>
        <p className="text-sm leading-relaxed text-foreground whitespace-pre-line">
          {combined}
        </p>
      </div>

      {/* Notification status */}
      <button
        onClick={onConfigureNotif}
        className={`${CARD} w-full flex items-center justify-between px-4 py-3.5 active:scale-[0.98] transition-all`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              activity.notif.status === "scheduled"
                ? "bg-emerald-50"
                : activity.notif.status === "off"
                  ? "bg-secondary"
                  : "bg-secondary"
            }`}
          >
            {activity.notif.status === "scheduled" ? (
              <BellRing
                size={17}
                className="text-emerald-600"
              />
            ) : activity.notif.status === "off" ? (
              <BellOff
                size={17}
                className="text-muted-foreground"
              />
            ) : (
              <Bell
                size={17}
                className="text-muted-foreground"
              />
            )}
          </div>
          <div className="text-left">
            <p className="text-sm font-semibold">
              Notification
            </p>
            <p className="text-xs text-muted-foreground">
              {activity.notif.status === "scheduled"
                ? formatNotifDateTime(activity.notif)
                : activity.notif.status === "off"
                  ? "Turned off"
                  : "Already sent"}
            </p>
          </div>
        </div>
        <ChevronRight
          size={15}
          className="text-muted-foreground shrink-0"
        />
      </button>

      <button
        onClick={onShowResources}
        className="w-full flex items-center justify-between bg-primary text-primary-foreground rounded-2xl px-4 py-4 shadow-[0_4px_16px_rgba(79,70,229,0.3)] active:scale-[0.98] transition-all"
      >
        <div className="flex items-center gap-2.5">
          <BookOpen size={17} />
          <span className="text-sm font-bold">
            View Resources
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs bg-white/20 rounded-full px-2 py-0.5 font-bold">
            {resources.length}
          </span>
          <ChevronRight size={15} className="text-white/70" />
        </div>
      </button>

      {isAdmin && (
        <div className="flex gap-3">
          <button
            onClick={onModify}
            className={`flex-1 flex items-center justify-center gap-2 ${CARD} py-3 active:scale-[0.98] transition-all`}
          >
            <Pencil size={14} className="text-primary" />
            <span className="text-sm font-semibold">Edit</span>
          </button>
          <button
            onClick={() => setConfirmDelete(true)}
            className="flex-1 flex items-center justify-center gap-2 bg-red-500 text-white rounded-2xl py-3 shadow-[0_4px_14px_rgba(239,68,68,0.35)] active:scale-[0.98] transition-all"
          >
            <Trash2 size={14} />
            <span className="text-sm font-semibold">
              Delete
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
