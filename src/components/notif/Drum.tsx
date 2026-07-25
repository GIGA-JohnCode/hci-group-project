import React, { useRef, useEffect, useMemo } from "react";
import { ChevronUp, ChevronDown } from "lucide-react";
import { D_H, D_VIS } from "../../constants";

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
  const settling = useRef(false);
  const fromSelf = useRef(false);
  const n = items.length;
  const tripled = useMemo(
    () => [...items, ...items, ...items],
    [items],
  );
  const h = D_VIS * D_H;
  const pad = Math.floor(D_VIS / 2) * D_H;

  function jumpTo(pos: number) {
    if (!ref.current) return;
    settling.current = true;
    ref.current.scrollTop = pos;
    requestAnimationFrame(() => {
      settling.current = false;
    });
  }

  function smoothTo(pos: number, onDone?: () => void) {
    if (!ref.current) return;
    settling.current = true;
    ref.current.scrollTo({ top: pos, behavior: "smooth" });
    setTimeout(() => {
      settling.current = false;
      onDone?.();
    }, 380);
  }

  // Mount: instant jump to middle-copy position
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = (n + idx) * D_H;
  }, []);

  // Sync when parent changes idx externally (e.g. am/pm auto-swap) — instant, no animation
  useEffect(() => {
    if (fromSelf.current) {
      fromSelf.current = false;
      return;
    }
    jumpTo((n + idx) * D_H);
  }, [idx]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleScroll() {
    if (settling.current || !ref.current) return;
    const raw = Math.round(ref.current.scrollTop / D_H);
    const logIdx = ((raw % n) + n) % n;
    if (raw < n || raw >= 2 * n) jumpTo((n + logIdx) * D_H); // re-center, invisible
    if (logIdx !== idx) {
      fromSelf.current = true;
      onIdx(logIdx);
    }
  }

  function step(d: number) {
    if (!ref.current) return;
    const newIdx = (((idx + d) % n) + n) % n;
    const curr = ref.current.scrollTop;
    // Nearest copy of newIdx in the direction of d — always 1 drum unit away
    const copies = [0, n, 2 * n].map(
      (off) => (off + newIdx) * D_H,
    );
    const inDir = copies.filter((p) =>
      d > 0 ? p > curr : p < curr,
    );
    const pool = inDir.length > 0 ? inDir : copies;
    const target = pool.reduce((b, p) =>
      Math.abs(p - curr) < Math.abs(b - curr) ? p : b,
    );
    fromSelf.current = true;
    smoothTo(target, () => {
      // After settling, silently re-center to middle copy (same visual, undetectable)
      if (ref.current) {
        const raw = Math.round(ref.current.scrollTop / D_H);
        if (raw < n || raw >= 2 * n) jumpTo((n + newIdx) * D_H);
      }
    });
    onIdx(newIdx);
  }

  return (
    <div className="flex flex-col items-center flex-1 min-w-0">
      <button
        type="button"
        onClick={() => step(-1)}
        className="h-5 w-full flex items-center justify-center text-foreground/70 active:text-foreground transition-colors shrink-0"
      >
        <ChevronUp size={16} />
      </button>
      <div
        className="relative overflow-hidden w-full"
        style={{ height: h }}
      >
        <div
          className="absolute top-0 inset-x-0 pointer-events-none z-10"
          style={{
            height: pad,
            background:
              "linear-gradient(to bottom, var(--card), transparent)",
          }}
        />
        <div
          className="absolute bottom-0 inset-x-0 pointer-events-none z-10"
          style={{
            height: pad,
            background:
              "linear-gradient(to top, var(--card), transparent)",
          }}
        />
        <div
          ref={ref}
          onScroll={handleScroll}
          style={
            {
              height: h,
              overflowY: "scroll",
              scrollSnapType: "y mandatory",
              scrollbarWidth: "none",
            } as React.CSSProperties
          }
        >
          <div style={{ height: pad }} />
          {tripled.map((item, i) => {
            const li = i % n;
            // Circular distance from active index (handles wrap-around adjacency)
            const raw = Math.abs(li - idx);
            const dlCirc = Math.min(raw, n - raw);
            return (
              <div
                key={i}
                style={{
                  scrollSnapAlign: "center",
                  height: D_H,
                }}
                className="flex items-center justify-center select-none"
              >
                <span
                  style={{
                    fontSize: dlCirc === 0 ? 30 : 17,
                    fontWeight: dlCirc === 0 ? 800 : 500,
                    opacity:
                      dlCirc === 0
                        ? 1
                        : dlCirc === 1
                          ? 0.22
                          : 0.08,
                    color: "var(--foreground)",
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
        onClick={() => step(1)}
        className="h-5 w-full flex items-center justify-center text-foreground/70 active:text-foreground transition-colors shrink-0"
      >
        <ChevronDown size={16} />
      </button>
    </div>
  );
}
