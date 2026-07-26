import React, { useRef, useEffect, useCallback } from "react";
import { ChevronUp, ChevronDown } from "lucide-react";
import { D_H, D_VIS } from "../../constants";

/**
 * Drum (slot-machine style) picker.
 *
 * Snap mechanism:
 *  - CSS `scroll-snap-type: y mandatory` on the scroll container handles ALL
 *    snapping natively — no JS debounce required. This gives buttery smooth
 *    momentum scrolling on mobile with a native-feeling snap-to-centre.
 *  - The `onScroll` handler just reads the settled position to update state.
 *  - `scrollToIdx` syncs the DOM when the parent changes `idx` externally
 *    (e.g. after arrow button press or item click).
 *
 * Styling:
 *  - No background shading on the selected row.
 *  - Active item is rendered in solid foreground colour (black in light mode)
 *    at larger size so it stands out clearly without any highlight box.
 */

export function Drum({
  items,
  idx,
  onIdx,
  circular = true,
}: {
  items: string[];
  idx: number;
  onIdx: (i: number) => void;
  circular?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const n = items.length;
  const renderItems = circular ? [...items, ...items, ...items] : items;
  const containerHeight = D_VIS * D_H;
  const pad = Math.floor(D_VIS / 2) * D_H;

  // When true, a programmatic scroll is in progress — ignore scroll events.
  const isInternalScroll = useRef(false);
  const settleTid = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scrollToIdx = useCallback(
    (targetIdx: number, smooth = false) => {
      if (!ref.current) return;
      isInternalScroll.current = true;
      const target = (circular ? n + targetIdx : targetIdx) * D_H;

      const doScroll = () => {
        if (!ref.current) return;
        if (smooth) {
          ref.current.scrollTo({ top: target, behavior: "smooth" });
          setTimeout(() => {
            isInternalScroll.current = false;
          }, 400);
        } else {
          ref.current.scrollTop = target;
          requestAnimationFrame(() => {
            isInternalScroll.current = false;
          });
        }
      };

      requestAnimationFrame(doScroll);
    },
    [n, circular],
  );

  // Sync scroll position whenever idx changes externally (parent change)
  useEffect(() => {
    scrollToIdx(idx, false);
  }, [idx, scrollToIdx]);

  const handleScroll = useCallback(() => {
    if (isInternalScroll.current || !ref.current) return;

    // Let CSS snap settle, then read the final position
    if (settleTid.current) clearTimeout(settleTid.current);
    settleTid.current = setTimeout(() => {
      if (!ref.current || isInternalScroll.current) return;

      const rawIdx = Math.round(ref.current.scrollTop / D_H);
      let calculatedIdx = rawIdx;
      if (circular) {
        calculatedIdx = ((rawIdx % n) + n) % n;
      }

      if (calculatedIdx !== idx) {
        onIdx(calculatedIdx);
      } else if (circular && (rawIdx < n || rawIdx >= 2 * n)) {
        // Re-centre into the middle copy without notifying parent
        scrollToIdx(calculatedIdx, false);
      }
    }, 80);
  }, [idx, n, onIdx, scrollToIdx]);

  function handleStep(delta: number) {
    let nextIdx = idx + delta;
    if (circular) {
      nextIdx = ((nextIdx % n) + n) % n;
    } else {
      nextIdx = Math.max(0, Math.min(n - 1, nextIdx));
    }
    if (nextIdx !== idx) {
      onIdx(nextIdx);
      scrollToIdx(nextIdx, true);
    }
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

        {/* NO background highlight box — active row distinguished by size/weight alone */}

        <div
          ref={ref}
          onScroll={handleScroll}
          style={{
            height: containerHeight,
            overflowY: "scroll",
            // CSS scroll-snap handles all snapping natively — smooth + jitter-free on mobile
            scrollSnapType: "y mandatory",
            scrollbarWidth: "none",
            WebkitOverflowScrolling: "touch",
            padding: `${pad}px 0`
          } as React.CSSProperties}
        >
          {renderItems.map((item, i) => {
            // If circular, map index to 0..n-1
            const itemIdx = circular ? i % n : i;
            const isSelected = itemIdx === idx;

            return (
              <div
                key={i}
                onClick={() => handleItemClick(itemIdx)}
                style={{
                  height: D_H,
                  scrollSnapAlign: "center",
                } as React.CSSProperties}
                className="flex items-center justify-center select-none cursor-pointer"
              >
                <span
                  className="transition-all duration-150"
                  style={{
                    fontSize: isSelected ? 24 : 16,
                    fontWeight: isSelected ? 800 : 500,
                    opacity: isSelected ? 1 : 0.3,
                    // Active item is solid foreground (black in light mode)
                    color: "var(--foreground)",
                  }}
                >
                  {item}
                </span>
              </div>
            );
          })}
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
