import React from "react";
import { MoreVertical } from "lucide-react";

export function CardMenuBtn({
  onClick,
}: {
  onClick: (e: React.MouseEvent) => void;
}) {
  return (
    <button
      onClick={onClick}
      onPointerDown={(e) => e.stopPropagation()}
      className="w-8 h-8 flex items-center justify-center rounded-full text-muted-foreground hover:bg-secondary active:scale-90 transition-all shrink-0"
    >
      <MoreVertical size={17} />
    </button>
  );
}
