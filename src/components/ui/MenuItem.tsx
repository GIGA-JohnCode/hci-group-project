import React from "react";

export function MenuItem({
  icon,
  label,
  danger,
  disabled,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-colors text-left ${
        disabled
          ? "text-muted-foreground/40 cursor-not-allowed"
          : danger
            ? "text-red-500 hover:bg-red-50"
            : "text-foreground hover:bg-secondary"
      }`}
    >
      <span
        className={
          disabled
            ? "text-muted-foreground/40"
            : danger
              ? "text-red-500"
              : "text-primary"
        }
      >
        {icon}
      </span>
      <span className="text-sm font-semibold">{label}</span>
    </button>
  );
}
