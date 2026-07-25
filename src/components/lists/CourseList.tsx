import { Plus } from "lucide-react";
import { Course } from "../../types";
import { CourseCard } from "../cards/CourseCard";

export function CourseList({
  courses,
  onSelect,
  resCount,
  actCount,
  isAdmin,
  onAdd,
  onMenu,
  selectMode,
  selectedIds,
  onEnterSelectMode,
  onToggleSelect,
}: {
  courses: Course[];
  onSelect: (c: Course) => void;
  resCount: (code: string) => number;
  actCount: (code: string) => number;
  isAdmin: boolean;
  onAdd: () => void;
  onMenu: (c: Course, rect: DOMRect) => void;
  selectMode: boolean;
  selectedIds: Set<string>;
  onEnterSelectMode: (id: string) => void;
  onToggleSelect: (id: string) => void;
}) {
  return (
    <div className="px-4 py-4">
      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-4">
        Semester Courses
      </p>
      <div className="space-y-3">
        {courses.map((c) => (
          <CourseCard
            key={c.id}
            course={c}
            onSelect={onSelect}
            resCount={resCount(c.code)}
            actCount={actCount(c.code)}
            showMenu={isAdmin}
            onMenu={onMenu}
            selectMode={selectMode}
            selected={selectedIds.has(c.id)}
            onEnterSelectMode={
              isAdmin ? onEnterSelectMode : undefined
            }
            onToggleSelect={onToggleSelect}
          />
        ))}
      </div>
      {isAdmin && !selectMode && (
        <button
          onClick={onAdd}
          className={`w-full mt-3 flex items-center justify-center gap-2 bg-primary text-primary-foreground rounded-2xl py-3.5 font-bold text-sm shadow-[0_4px_14px_rgba(79,70,229,0.32)] active:scale-[0.98] transition-all`}
        >
          <Plus size={16} /> Add Course
        </button>
      )}
    </div>
  );
}
