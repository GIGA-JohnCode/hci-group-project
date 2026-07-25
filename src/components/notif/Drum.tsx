import React, { useRef, useEffect, useCallback } from "react";
import { ChevronUp, ChevronDown } from "lucide-react";
import { D_H, D_VIS } from "../../constants";

/**
 * Drum (slot-machine style) picker.
 *
 * Fix history:
 *  - Replaced conflicting `scrollTop` mutations during active touch with a
 *    passive approach: we only read scrollTop once the scroll has settled
 *    (via a debounced `scrollend`-like pattern), then snap silently.
 *  - `scrollToIdx` uses `requestAnimationFrame` so React state updates don't
 *    race with the DOM write.
 *  - `isInternalScroll` guard prevents feedback loops.
 */

export function Drum({
  items,
  idx,
  onIdx,
}: {
  items: string[];
  idx: number;
  onIdx: (i: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const n = items.length;
  const tripled = [...items, ...items, ...items];
  const containerHeight = D_VIS * D_H;
  const pad = Math.floor(D_VIS / 2) * D_H;

  // When true, a programmatic scroll is in progress — ignore scroll events.
  const isInternalScroll = useRef(false);
  const settleTid = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scrollToIdx = useCallback(
    (targetIdx: number, smooth = false) => {
      if (!ref.current) return;
      isInternalScroll.current = true;
      const target = (n + targetIdx) * D_H;

      const doScroll = () => {
        if (!ref.current) return;
        if (smooth) {
          ref.current.scrollTo({ top: target, behavior: "smooth" });
          // Allow ~400 ms for smooth scroll to finish
          setTimeout(() => {
            isInternalScroll.current = false;
          }, 400);
        } else {
          ref.current.scrollTop = target;
          isInternalScroll.current = false;
        }
      };

      requestAnimationFrame(doScroll);
    },
    [n],
  );

  // Sync scroll position whenever idx changes externally (parent change)
  useEffect(() => {
    scrollToIdx(idx, false);
  }, [idx, scrollToIdx]);

  const handleScroll = useCallback(() => {
    if (isInternalScroll.current || !ref.current) return;

    // Debounce: wait until scroll has settled before reading position
    if (settleTid.current) clearTimeout(settleTid.current);
    settleTid.current = setTimeout(() => {
      if (!ref.current || isInternalScroll.current) return;

      const rawIdx = Math.round(ref.current.scrollTop / D_H);
      const calculatedIdx = ((rawIdx % n) + n) % n;

      // Notify parent only if the index actually changed
      if (calculatedIdx !== idx) {
        onIdx(calculatedIdx);
      } else if (rawIdx < n || rawIdx >= 2 * n) {
        // Re-center into the middle copy without calling onIdx again
        scrollToIdx(calculatedIdx, false);
      }
    }, 100);
  }, [idx, n, onIdx, scrollToIdx]);

  function handleStep(delta: number) {
    const nextIdx = (((idx + delta) % n) + n) % n;
    onIdx(nextIdx);
    scrollToIdx(nextIdx, true);
  }

  function handleItemClick(itemIdx: number) {
    if (itemIdx === idx) return;
    onIdx(itemIdx);
    scrollToIdx(itemIdx, true);
  }

  return (
    <div className="flex flex-col items-center flex-1 min-w-0">
      <button
        type="button"
        onClick={() => handleStep(-1)}
        className="h-6 w-full flex items-center justify-center text-foreground/70 active:text-foreground transition-colors shrink-0"
      >
        <ChevronUp size={18} />
      </button>
      <div
        className="relative overflow-hidden w-full"
        style={{ height: containerHeight }}
      >
        {/* Top/bottom fade gradients */}
        <div
          className="absolute top-0 inset-x-0 pointer-events-none z-10"
          style={{
            height: pad,
            background: "linear-gradient(to bottom, var(--card), transparent)",
          }}
        />
        <div
          className="absolute bottom-0 inset-x-0 pointer-events-none z-10"
          style={{
            height: pad,
            background: "linear-gradient(to top, var(--card), transparent)",
          }}
        />

        {/* Selection indicator highlight box */}
        <div
          className="absolute inset-x-2 rounded-xl bg-secondary/80 pointer-events-none"
          style={{
            top: pad,
            height: D_H,
          }}
        />

        <div
          ref={ref}
          onScroll={handleScroll}
          style={{
            height: containerHeight,
            overflowY: "scroll",
            // Use scroll snap for native-feeling momentum on mobile.
            // Do NOT set scrollSnapType here — let touch momentum settle
            // naturally, then we snap programmatically via scrollToIdx.
            scrollbarWidth: "none",
            WebkitOverflowScrolling: "touch",
          } as React.CSSProperties}
        >
          <div style={{ height: pad }} />
          {tripled.map((item, i) => {
            const itemIdx = i % n;
            const isSelected = itemIdx === idx;

            return (
              <div
                key={i}
                onClick={() => handleItemClick(itemIdx)}
                style={{
                  height: D_H,
                }}
                className="flex items-center justify-center select-none cursor-pointer"
              >
                <span
                  className="transition-all duration-150"
                  style={{
                    fontSize: isSelected ? 24 : 16,
                    fontWeight: isSelected ? 800 : 500,
                    opacity: isSelected ? 1 : 0.35,
                    color: isSelected
                      ? "var(--primary)"
                      : "var(--foreground)",
                  }}
                >
                  {item}
                </span>
              </div>
            );
          })}
          <div style={{ height: pad }} />
        </div>
      </div>
      <button
        type="button"
        onClick={() => handleStep(1)}
        className="h-6 w-full flex items-center justify-center text-foreground/70 active:text-foreground transition-colors shrink-0"
      >
        <ChevronDown size={18} />
      </button>
    </div>
  );
}
