import { useState, useRef } from "react";
import { motion } from "motion/react";
import { X, Search } from "lucide-react";
import { SHEET, SHEET_MD, CARD } from "../../constants";
import { Backdrop } from "../ui/Backdrop";

export function UploaderPickerSheet({
  uploaders,
  currentFilter,
  onSelect,
  onClose,
}: {
  uploaders: string[];
  currentFilter: string | null;
  onSelect: (uploader: string | null) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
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
        onAnimationComplete={() =>
          searchRef.current?.focus({ preventScroll: true })
        }
        className={`absolute bottom-0 left-0 right-0 z-50 max-h-[75%] md:max-h-[85vh] flex flex-col ${SHEET} ${SHEET_MD}`}
      >
        <div className="flex items-center justify-between px-4 pt-4 pb-3 shrink-0">
          <h2 className="font-extrabold text-base">
            Filter by Uploader
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-secondary active:scale-90 transition-all"
          >
            <X size={16} className="text-muted-foreground" />
          </button>
        </div>
        <div className="px-4 pb-3 shrink-0">
          <div className="flex items-center gap-2 bg-secondary rounded-xl px-3 py-2.5">
            <Search
              size={15}
              className="text-muted-foreground shrink-0"
            />
            <input
              ref={searchRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search uploaders..."
              className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
            />
            {search && (
              <button onClick={() => setSearch("")}>
                <X
                  size={14}
                  className="text-muted-foreground"
                />
              </button>
            )}
          </div>
        </div>
        <div className="overflow-y-auto flex-1 px-4 pt-1 pb-8 space-y-1.5">
          <button
            onClick={() => onSelect(null)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-left transition-all active:scale-[0.98] ${
              currentFilter === null
                ? `${CARD} ring-2 ring-primary bg-primary/5`
                : CARD
            }`}
          >
            <span className="text-sm font-semibold text-foreground">
              All Uploaders
            </span>
          </button>
          {uploaders
            .filter((u) =>
              u.toLowerCase().includes(search.toLowerCase()),
            )
            .map((uploader) => (
              <button
                key={uploader}
                onClick={() => onSelect(uploader)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-left transition-all active:scale-[0.98] ${
                  currentFilter === uploader
                    ? `${CARD} ring-2 ring-primary bg-primary/5`
                    : CARD
                }`}
              >
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <span className="text-[11px] font-extrabold text-primary">
                    {uploader.slice(0, 2).toUpperCase()}
                  </span>
                </div>
                <span className="text-sm font-semibold text-foreground">
                  {uploader}
                </span>
              </button>
            ))}
        </div>
      </motion.div>
    </>
  );
}
