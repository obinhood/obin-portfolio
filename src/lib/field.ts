import { useEffect, useSyncExternalStore } from "react";
import type { RefObject } from "react";

/* ============================================================================
   field.ts: what the ASCII field on the right should draw.
   Each panel section sets a base shape as it scrolls through the middle of the
   viewport; hovering a row overrides it (a project row shows its screenshot).
   ========================================================================== */

export type FieldMode = "flows" | "contours" | "network" | "track" | "signal" | "image";

export type FieldTarget = {
  mode: FieldMode;
  caption: string;
  /** Image to render in characters when mode is "image". */
  src?: string;
};

export const FIELD = {
  flows: { mode: "flows", caption: "Flows · six movers and your cursor" },
  contours: { mode: "contours", caption: "Contours · a surface that keeps shifting" },
  network: { mode: "network", caption: "Network · the stack as a line map" },
  track: { mode: "track", caption: "Track · 400 m, lane one" },
  signal: { mode: "signal", caption: "Signal · broadcasting from London" },
} satisfies Record<string, FieldTarget>;

let base: FieldTarget = FIELD.flows;
let hover: FieldTarget | null = null;
let clearT: number | undefined;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export const field = {
  get: (): FieldTarget => hover ?? base,
  subscribe(fn: () => void) {
    subs.add(fn);
    return () => {
      subs.delete(fn);
    };
  },
  setBase(t: FieldTarget) {
    if (base === t) return;
    base = t;
    if (!hover) emit();
  },
  /** Hover in: switch at once. Hover out: wait a beat so moving between rows doesn't flicker. */
  setHover(t: FieldTarget | null) {
    window.clearTimeout(clearT);
    if (t) {
      if (hover?.src === t.src && hover?.mode === t.mode) return;
      hover = t;
      emit();
    } else if (hover) {
      clearT = window.setTimeout(() => {
        hover = null;
        emit();
      }, 160);
    }
  },
};

export function useFieldTarget() {
  return useSyncExternalStore(field.subscribe, field.get, field.get);
}

/* One scroll listener picks the section under the middle of the viewport. (An
   IntersectionObserver band can hold two short sections at once and never
   re-fires for one that is already inside it.) */
const sections = new Map<HTMLElement, FieldTarget>();
let ticking = false;
const pick = () => {
  ticking = false;
  const mid = window.innerHeight / 2;
  for (const [el, t] of sections) {
    const r = el.getBoundingClientRect();
    if (r.top <= mid && r.bottom > mid) return field.setBase(t);
  }
};
const onScroll = () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(pick);
};

/** Sets the field's base shape while this section holds the middle of the viewport. */
export function useFieldSection(ref: RefObject<HTMLElement>, target: FieldTarget | undefined) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !target) return;
    sections.set(el, target);
    if (sections.size === 1) {
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
    }
    onScroll();
    return () => {
      sections.delete(el);
      if (!sections.size) {
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
      }
    };
  }, [ref, target]);
}

/** Hover / focus handlers that hand a target to the field. */
export function fieldHandlers(target: FieldTarget) {
  return {
    onPointerEnter: () => field.setHover(target),
    onPointerLeave: () => field.setHover(null),
    onFocus: () => field.setHover(target),
    onBlur: () => field.setHover(null),
  };
}
