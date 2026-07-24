import React from "react";

export function TabBtn({
  icon,
  label,
  active,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center justify-center gap-0.5 px-4 py-1 rounded-xl transition-all active:scale-90 ${
        active ? "text-primary" : "text-muted-foreground"
      }`}
    >
      {icon}
      <span
        className={`text-[10px] font-bold leading-none ${active ? "text-primary" : "text-muted-foreground"}`}
      >
        {label}
      </span>
    </button>
  );
}
