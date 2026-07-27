import React, { useState } from "react";
import { motion } from "motion/react";
import { X } from "lucide-react";
import { SHEET, SHEET_MD, CARD } from "../../constants";
import { Backdrop } from "../ui/Backdrop";
import { SelectDot } from "../ui/SelectDot";

export function PickerSheet<T extends { id: string }>({
  title,
  items,
  renderItem,
  confirmLabel,
  emptyLabel,
  onClose,
  onConfirm,
}: {
  title: string;
  items: T[];
  renderItem: (item: T, selected: boolean) => React.ReactNode;
  confirmLabel: (n: number) => string;
  emptyLabel: string;
  onClose: () => void;
  onConfirm: (ids: string[]) => void;
}) {
  const [sel, setSel] = useState<Set<string>>(new Set());
  function toggle(id: string) {
    setSel((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }
  return (
    <>
      <Backdrop onClose={onClose} />
      <motion.div
        initial={{ y: "100%", opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0, transition: { duration: 0.2, ease: [0.4, 0, 1, 1] } }}
        transition={{
          type: "spring",
          damping: 28,
          stiffness: 280,
        }}
        className={`absolute bottom-0 left-0 right-0 z-[60] max-h-[85%] md:max-h-[85vh] flex flex-col ${SHEET} ${SHEET_MD}`}
      >
        <div className="flex items-center justify-between px-4 pt-4 pb-3 shrink-0">
          <h2 className="font-extrabold text-base">{title}</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-secondary active:scale-90 transition-all"
          >
            <X size={16} className="text-muted-foreground" />
          </button>
        </div>
        <div className="overflow-y-auto flex-1 px-4 py-1 space-y-2.5">
          {items.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground py-12">
              {emptyLabel}
            </p>
          ) : (
            items.map((item) => {
              const selected = sel.has(item.id);
              return (
                <button
                  key={item.id}
                  onClick={() => toggle(item.id)}
                  className={`w-full text-left flex items-center gap-3 p-3.5 rounded-2xl active:scale-[0.98] transition-all ${CARD} ${
                    selected
                      ? "ring-2 ring-primary bg-primary/5"
                      : ""
                  }`}
                >
                  <SelectDot selected={selected} />
                  <div className="flex-1 min-w-0">
                    {renderItem(item, selected)}
                  </div>
                </button>
              );
            })
          )}
        </div>
        <div className="px-4 pt-3 pb-6 shrink-0">
          <button
            disabled={sel.size === 0}
            onClick={() => onConfirm([...sel])}
            className={`w-full font-bold py-3.5 rounded-xl text-sm transition-all ${
              sel.size === 0
                ? "bg-secondary text-muted-foreground/40 cursor-not-allowed"
                : "bg-primary text-primary-foreground shadow-[0_4px_14px_rgba(79,70,229,0.35)] active:scale-[0.98]"
            }`}
          >
            {confirmLabel(sel.size)}
          </button>
        </div>
      </motion.div>
    </>
  );
}
