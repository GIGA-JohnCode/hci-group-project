import React from "react";
import { ChevronRight, FileText, ListChecks } from "lucide-react";
import { Course } from "../../types";
import { CARD } from "../../constants";
import { useLongPress } from "../../hooks/useLongPress";
import { SelectDot } from "../ui/SelectDot";
import { CardMenuBtn } from "../ui/CardMenuBtn";

export function CourseCard({
  course,
  onSelect,
  resCount,
  actCount,
  showMenu,
  onMenu,
  selectMode,
  selected,
  onEnterSelectMode,
  onToggleSelect,
}: {
  course: Course;
  onSelect: (c: Course) => void;
  resCount: number;
  actCount: number;
  showMenu: boolean;
  onMenu: (c: Course, rect: DOMRect) => void;
  selectMode: boolean;
  selected: boolean;
  onEnterSelectMode?: (id: string) => void;
  onToggleSelect: (id: string) => void;
}) {
  const lp = useLongPress(() => {
    if (onEnterSelectMode) onEnterSelectMode(course.id);
  });
  function handleClick() {
    if (lp.fired.current) {
      lp.fired.current = false;
      return;
    }
    if (selectMode) onToggleSelect(course.id);
    else onSelect(course);
  }
  return (
    <div
      role="button"
      tabIndex={0}
      onPointerDown={lp.onPointerDown}
      onPointerUp={lp.onPointerUp}
      onPointerLeave={lp.onPointerLeave}
      onPointerCancel={lp.onPointerCancel}
      onContextMenu={(e) => e.preventDefault()}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") handleClick();
      }}
      className={`w-full text-left p-4 active:scale-[0.98] transition-all select-none cursor-pointer ${CARD} ${
        selected ? "ring-2 ring-primary bg-primary/5" : ""
      }`}
    >
      <div className="flex items-start justify-between mb-1.5 gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          {selectMode && (
            <div className="mt-0.5">
              <SelectDot selected={selected} />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-xs text-primary font-bold mb-0.5">
              {course.code}
            </p>
            <h3 className="font-bold text-[15px] text-foreground">
              {course.name}
            </h3>
          </div>
        </div>
        {selectMode ? null : showMenu ? (
          <CardMenuBtn
            onClick={(e) => {
              e.stopPropagation();
              onMenu(
                course,
                (
                  e.currentTarget as HTMLElement
                ).getBoundingClientRect(),
              );
            }}
          />
        ) : (
          <ChevronRight
            size={16}
            className="text-muted-foreground mt-1 shrink-0"
          />
        )}
      </div>
      <p className="text-xs text-muted-foreground mb-3">
        {course.instructor}
      </p>
      <div className="flex items-center gap-5">
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <FileText size={11} />
          {resCount} resources
        </span>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <ListChecks size={11} />
          {actCount} activities
        </span>
      </div>
    </div>
  );
}
