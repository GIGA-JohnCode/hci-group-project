import { motion } from "motion/react";
import { AlertTriangle } from "lucide-react";

export function ConfirmDialog({
  title,
  message,
  confirmLabel = "Confirm",
  danger = true,
  onCancel,
  onConfirm,
}: {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onCancel}
        className="fixed inset-0 bg-black/40 z-[80]"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.92 }}
        transition={{
          type: "spring",
          damping: 28,
          stiffness: 320,
        }}
        className="fixed z-[81] left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[85%] max-w-xs bg-card rounded-2xl p-5 shadow-[0_16px_48px_rgba(0,0,0,0.22)]"
      >
        <div
          className={`w-10 h-10 rounded-full flex items-center justify-center mb-3 ${danger ? "bg-red-100" : "bg-secondary"}`}
        >
          <AlertTriangle
            size={18}
            className={
              danger ? "text-red-500" : "text-muted-foreground"
            }
          />
        </div>
        <h3 className="font-extrabold text-base mb-1">
          {title}
        </h3>
        <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
          {message}
        </p>
        <div className="flex flex-col gap-2">
          <button
            onClick={onConfirm}
            className={`w-full py-2.5 rounded-xl text-sm font-bold active:scale-[0.98] transition-all ${
              danger
                ? "bg-red-500 text-white shadow-[0_4px_12px_rgba(239,68,68,0.35)]"
                : "bg-primary text-primary-foreground"
            }`}
          >
            {confirmLabel}
          </button>
          <button
            onClick={onCancel}
            className="w-full py-2.5 rounded-xl bg-secondary text-sm font-semibold active:scale-[0.98] transition-all"
          >
            Cancel
          </button>
        </div>
      </motion.div>
    </>
  );
}
