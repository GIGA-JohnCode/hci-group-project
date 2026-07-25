import { motion } from "motion/react";
import { Plus, ArrowDownUp } from "lucide-react";
import { Resource } from "../../types";
import { ResourceCard } from "../cards/ResourceCard";

export function ResourcesList({
  resources,
  onTapResource,
  onMenuResource,
  resSelectMode,
  selectedResIds,
  onEnterResSelectMode,
  onToggleResSelect,
  onAddResource,
  sortNewest,
  onToggleSort,
}: {
  resources: Resource[];
  onTapResource: (r: Resource) => void;
  onMenuResource: (r: Resource, rect: DOMRect) => void;
  resSelectMode: boolean;
  selectedResIds: Set<string>;
  onEnterResSelectMode: (id: string) => void;
  onToggleResSelect: (id: string) => void;
  onAddResource?: () => void;
  sortNewest: boolean;
  onToggleSort: () => void;
}) {
  const sorted = sortNewest
    ? [...resources].reverse()
    : resources;
  return (
    <div className="px-4 py-4">
      {resources.length > 0 && !resSelectMode && (
        <div className="flex items-center justify-between mb-3">
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
            {resources.length} resource
            {resources.length > 1 ? "s" : ""}
          </p>
          <button
            onClick={onToggleSort}
            className="flex items-center gap-1.5 text-[11px] font-bold text-primary bg-primary/10 rounded-full px-2.5 py-1 active:scale-95 transition-all"
          >
            <ArrowDownUp size={12} />
            {sortNewest ? "Newest added" : "Oldest added"}
          </button>
        </div>
      )}
      {resources.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-sm text-muted-foreground">
            No resources yet
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {sorted.map((r) => (
            <motion.div
              key={r.id}
              layout
              transition={{
                type: "spring",
                damping: 30,
                stiffness: 300,
              }}
            >
              <ResourceCard
                resource={r}
                onTap={onTapResource}
                onMenu={onMenuResource}
                selectMode={resSelectMode}
                selected={selectedResIds.has(r.id)}
                onEnterSelectMode={onEnterResSelectMode}
                onToggleSelect={onToggleResSelect}
              />
            </motion.div>
          ))}
        </div>
      )}
      {onAddResource && !resSelectMode && (
        <button
          onClick={onAddResource}
          className="w-full mt-4 flex items-center justify-center gap-2 bg-primary text-primary-foreground rounded-2xl py-3.5 font-bold text-sm shadow-[0_4px_14px_rgba(79,70,229,0.32)] active:scale-[0.98] transition-all"
        >
          <Plus size={16} />
          <span>Add Resource</span>
        </button>
      )}
    </div>
  );
}
