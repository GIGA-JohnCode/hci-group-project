import { ChevronRight } from "lucide-react";
import { Activity } from "../../types";
import { ActivityCard } from "../cards/ActivityCard";

export function ActivitiesList({
  activities,
  pastActivities,
  showPast,
  onTogglePast,
  showMenu,
  onSelect,
  onResources,
  onMenu,
  actSelectMode,
  selectedActIds,
  onEnterActSelectMode,
  onToggleActSelect,
}: {
  activities: Activity[];
  pastActivities: Activity[];
  showPast: boolean;
  onTogglePast: () => void;
  showMenu: boolean;
  onSelect: (a: Activity) => void;
  onResources: (a: Activity) => void;
  onMenu: (a: Activity, rect: DOMRect) => void;
  actSelectMode: boolean;
  selectedActIds: Set<string>;
  onEnterActSelectMode: (id: string) => void;
  onToggleActSelect: (id: string) => void;
}) {
  return (
    <div className="px-4 py-4">
      {activities.length === 0 && (
        <p className="text-center text-sm text-muted-foreground py-10">
          No upcoming activities
        </p>
      )}
      <div className="space-y-3">
        {activities.map((a) => (
          <ActivityCard
            key={a.id}
            activity={a}
            onTap={onSelect}
            onResources={onResources}
            showMenu={showMenu}
            onMenu={onMenu}
            selectMode={actSelectMode}
            selected={selectedActIds.has(a.id)}
            onEnterSelectMode={
              showMenu ? onEnterActSelectMode : undefined
            }
            onToggleSelect={onToggleActSelect}
          />
        ))}
      </div>

      {/* Past toggle — sits naturally at the end of the upcoming list */}
      {!actSelectMode && (
        <button
          onClick={onTogglePast}
          className="w-full mt-5 flex items-center gap-3 py-3 px-1 text-left active:scale-[0.98] transition-all"
        >
          <div className="h-px flex-1 bg-border" />
          <span className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground whitespace-nowrap">
            {showPast ? (
              <ChevronRight size={13} className="rotate-90" />
            ) : (
              <ChevronRight size={13} className="-rotate-90" />
            )}
            {showPast ? "Hide past" : "Show past activities"}
          </span>
          <div className="h-px flex-1 bg-border" />
        </button>
      )}

      {showPast && (
        <div className="mt-3">
          <div className="space-y-3 opacity-60">
            {pastActivities.map((a) => (
              <ActivityCard
                key={a.id}
                activity={a}
                onTap={onSelect}
                onResources={onResources}
                selectMode={false}
                selected={false}
                onToggleSelect={() => {}}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
