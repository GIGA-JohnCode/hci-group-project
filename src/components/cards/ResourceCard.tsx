import React from "react";
import { Resource } from "../../types";
import { CARD } from "../../constants";
import { useLongPress } from "../../hooks/useLongPress";
import { SelectDot } from "../ui/SelectDot";
import { CardMenuBtn } from "../ui/CardMenuBtn";
import { ResIcon } from "../ui/ResIcon";
import { CatIcon } from "../ui/CatIcon";

export function ResourceCard({
  resource,
  onTap,
  onMenu,
  selectMode,
  selected,
  onEnterSelectMode,
  onToggleSelect,
}: {
  resource: Resource;
  onTap: (r: Resource) => void;
  onMenu: (r: Resource, rect: DOMRect) => void;
  selectMode: boolean;
  selected: boolean;
  onEnterSelectMode: (id: string) => void;
  onToggleSelect: (id: string) => void;
}) {
  const lp = useLongPress(() => onEnterSelectMode(resource.id));

  function handleClick() {
    if (lp.fired.current) {
      lp.fired.current = false;
      return;
    }
    if (selectMode) {
      onToggleSelect(resource.id);
    } else {
      onTap(resource);
    }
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
      className={`w-full text-left px-4 py-3.5 flex items-center gap-3 active:scale-[0.98] transition-all select-none cursor-pointer ${CARD} ${
        selected ? "ring-2 ring-primary bg-primary/5" : ""
      }`}
    >
      {selectMode && <SelectDot selected={selected} />}
      <div className="w-9 h-9 rounded-xl bg-secondary flex items-center justify-center shrink-0">
        <ResIcon type={resource.type} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold truncate text-foreground">
          {resource.name}
        </p>
        <div className="flex items-center gap-1.5 mt-0.5">
          <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-primary bg-primary/10 rounded-full px-1.5 py-0.5 shrink-0">
            <CatIcon category={resource.category} size={10} />
            {resource.category}
          </span>
          <p className="text-xs text-muted-foreground truncate">
            {resource.addedBy}
            {resource.size ? ` · ${resource.size}` : ""}
          </p>
        </div>
      </div>
      {!selectMode && (
        <CardMenuBtn
          onClick={(e) => {
            e.stopPropagation();
            onMenu(
              resource,
              (
                e.currentTarget as HTMLElement
              ).getBoundingClientRect(),
            );
          }}
        />
      )}
    </div>
  );
}
