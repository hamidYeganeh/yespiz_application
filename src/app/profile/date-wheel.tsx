import { useLayoutEffect, useRef, type CSSProperties } from "react";

type WheelProps = {
  label: string;
  min: number;
  max: number;
  value: number;
  names?: string[];
  onChange: (value: number) => void;
};

const row = 44;

export function DateWheel({ label, min, max, value, names, onChange }: WheelProps) {
  const wheel = useRef<HTMLDivElement>(null);
  const reported = useRef<number | null>(null);
  const target = useRef<number | null>(null);
  const drag = useRef<{ y: number; top: number; moved: boolean } | null>(null);
  const constrain = (n: number) => Math.max(min, Math.min(max, n));
  const display = (n: number) => names?.[n - min] ?? String(n);

  // The dialog is hidden until its parent layout effect runs. Only reposition
  // on mount or an external correction, never during native momentum scrolling.
  useLayoutEffect(() => {
    if (reported.current === value) return;
    const frame = requestAnimationFrame(() => {
      const node = wheel.current!;
      target.current = null;
      reported.current = value;
      node.scrollTop = (value - min) * row;
      node.style.setProperty("--center", String(value));
    });
    return () => cancelAnimationFrame(frame);
  }, [min, value]);

  function select(n: number) {
    const node = wheel.current!;
    const next = constrain(n);
    const top = (next - min) * row;
    target.current = Math.abs(node.scrollTop - top) < 1 ? null : next;
    reported.current = next;
    onChange(next);
    node.scrollTo({ top, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  return <div ref={wheel} role="spinbutton" tabIndex={0} aria-label={label}
    aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} aria-valuetext={display(value)}
    className="date-wheel" style={{ "--row": row + "px" } as CSSProperties}
    onKeyDown={event => {
      const keys: Record<string, number> = {
        ArrowUp: value + 1, ArrowDown: value - 1, Home: min, End: max, PageUp: value + 10, PageDown: value - 10,
      };
      if (event.key in keys) {
        event.preventDefault();
        select(keys[event.key]);
      }
    }}
    onScroll={event => {
      const node = event.currentTarget;
      const center = min + node.scrollTop / row;
      node.style.setProperty("--center", String(center));
      if (target.current !== null) {
        if (Math.abs(center - target.current) < .02) target.current = null;
        return;
      }
      const next = constrain(Math.round(center));
      if (next !== reported.current) {
        reported.current = next;
        onChange(next);
      }
    }}
    onWheel={() => { target.current = null; }}
    onPointerDown={event => {
      target.current = null;
      drag.current = null;
      if (event.pointerType === "mouse" && event.button === 0) {
        drag.current = { y: event.clientY, top: event.currentTarget.scrollTop, moved: false };
      }
    }}
    onPointerMove={event => {
      const start = drag.current;
      if (!start || event.pointerType !== "mouse" || !event.buttons) return;
      const delta = start.y - event.clientY;
      if (!start.moved && Math.abs(delta) < 4) return;
      if (!start.moved) {
        start.moved = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        event.currentTarget.style.scrollSnapType = "none";
      }
      event.currentTarget.scrollTop = start.top + delta;
    }}
    onLostPointerCapture={event => {
      if (drag.current?.moved) {
        const next = min + Math.round(event.currentTarget.scrollTop / row);
        event.currentTarget.style.removeProperty("scroll-snap-type");
        select(next);
      }
      drag.current = null;
    }}>
    {Array.from({ length: max - min + 1 }, (_, index) => {
      const n = index + min;
      return <div key={n} aria-hidden="true" style={{ "--index": n } as CSSProperties}
        onClick={() => select(n)}>
        <span>{display(n)}</span>
      </div>;
    })}
  </div>;
}
