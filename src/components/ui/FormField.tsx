import React from "react";

export function FormField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-[10px] font-bold text-muted-foreground mb-1.5 uppercase tracking-widest">
        {label}
      </label>
      {children}
    </div>
  );
}
