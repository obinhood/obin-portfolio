import { useEffect, useRef } from "react";
import { field, type FieldTarget } from "@/lib/field";
import type { Theme } from "@/lib/theme";
import { CW, CH, RAMP, PALETTES, FILLS, type Grid, type Pointer, type Shape } from "./shapes";

/* ============================================================================
   AsciiField: the live character field on the right of the stage.
   It draws whatever lib/field.ts asks for: a procedural shape, or a project's
   screenshot baked into coloured characters. Changes dissolve cell by cell.
   ========================================================================== */

const DISSOLVE_MS = 650;
const LEVELS = 6;
const SHAPES: Shape[] = ["flows", "contours", "network", "track", "signal"];
const IMAGE_KEY = SHAPES.length * LEVELS;
const FONT = '12px "IBM Plex Mono", ui-monospace, Menlo, monospace';

type Baked = { v: Float32Array; col: (string | null)[] };
type Layer = { target: FieldTarget; img?: Baked };

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

/** LEVELS inks from faint to strong for each shape. */
function inksFor(theme: Theme): Record<Shape, string[]> {
  const out = {} as Record<Shape, string[]>;
  for (const s of SHAPES) {
    const [a, b] = PALETTES[theme][s].map(hex);
    out[s] = Array.from({ length: LEVELS }, (_, i) => {
      const f = Math.pow(i / (LEVELS - 1), 0.9);
      const c = a.map((v, k) => Math.round(v + (b[k] - v) * f));
      return `rgb(${c[0]},${c[1]},${c[2]})`;
    });
  }
  return out;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

/**
 * Photo to characters: one brightness and one ink per cell. Light UI screens
 * are inverted so the page falls away and the content draws; edges are mixed in
 * so cards, buttons and map lines keep their outlines.
 */
function bake(img: HTMLImageElement, g: Grid, theme: Theme): Baked {
  const N = g.cols * g.rows;
  const v = new Float32Array(N);
  const col: (string | null)[] = new Array(N).fill(null);
  const imgAR = img.naturalWidth / img.naturalHeight;
  const charAR = CW / CH;
  let hc = Math.floor(g.rows * 0.74);
  let wc = Math.round((hc * imgAR) / charAR);
  if (wc > g.cols * 0.86) {
    wc = Math.floor(g.cols * 0.86);
    hc = Math.round((wc * charAR) / imgAR);
  }
  if (wc < 8 || hc < 8) return { v, col };

  const S = 3; // samples per cell side
  const off = document.createElement("canvas");
  off.width = wc * S;
  off.height = hc * S;
  const x = off.getContext("2d", { willReadFrequently: true })!;
  x.imageSmoothingQuality = "high";
  x.drawImage(img, 0, 0, off.width, off.height);
  const d = x.getImageData(0, 0, off.width, off.height).data;

  const n = wc * hc;
  const L = new Float32Array(n);
  const spread = new Float32Array(n);
  const rgb = new Float32Array(n * 3);
  let mean = 0;
  for (let cy = 0; cy < hc; cy++) {
    for (let cx = 0; cx < wc; cx++) {
      let sr = 0, sg = 0, sb = 0, lo = 1, hi = 0;
      for (let yy = 0; yy < S; yy++) {
        for (let xx = 0; xx < S; xx++) {
          const p = ((cy * S + yy) * off.width + cx * S + xx) * 4;
          sr += d[p];
          sg += d[p + 1];
          sb += d[p + 2];
          const l = (0.2126 * d[p] + 0.7152 * d[p + 1] + 0.0722 * d[p + 2]) / 255;
          if (l < lo) lo = l;
          if (l > hi) hi = l;
        }
      }
      const i = cy * wc + cx;
      const k = S * S;
      rgb[i * 3] = sr / k;
      rgb[i * 3 + 1] = sg / k;
      rgb[i * 3 + 2] = sb / k;
      L[i] = (0.2126 * sr + 0.7152 * sg + 0.0722 * sb) / k / 255;
      spread[i] = hi - lo;
      mean += L[i];
    }
  }
  mean /= n;
  const invert = mean > 0.5;
  const raw = new Float32Array(n);
  for (let i = 0; i < n; i++) raw[i] = invert ? 1 - L[i] : L[i];
  const sorted = Array.from(raw).sort((a, b) => a - b);
  const p0 = sorted[Math.floor(n * 0.05)];
  const p1 = Math.max(p0 + 0.05, sorted[Math.floor(n * 0.98)]);
  // a dark source keeps its tones, so lift its midtones: otherwise mid-dark areas
  // such as water on a dark map come out as faint dots
  const gamma = invert ? 1.15 : 0.75;

  const x0 = Math.floor((g.cols - wc) / 2);
  const y0 = Math.floor((g.rows - hc) / 2) + 1;
  const cache = new Map<string, string>();
  for (let cy = 0; cy < hc; cy++) {
    for (let cx = 0; cx < wc; cx++) {
      const i = cy * wc + cx;
      const tone = Math.min(1, Math.max(0, (raw[i] - p0) / (p1 - p0)));
      const edge = Math.min(1, spread[i] * 2.2);
      const val = Math.min(1, Math.pow(tone, gamma) * 0.85 + edge * 0.55);
      const gi = (y0 + cy) * g.cols + x0 + cx;
      if (gi < 0 || gi >= N) continue;
      v[gi] = val;
      let [h, s] = rgbToHsl(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]);
      if (s < 0.12) {
        h = theme === "dark" ? 228 : 230; // greys take the link ink's hue
        s = 0.3;
      } else s = Math.min(0.85, s * 1.1 + 0.1);
      const l = theme === "dark" ? 0.36 + 0.5 * val : 0.6 - 0.42 * val;
      const key = `${Math.round(h / 10) * 10},${Math.round(s * 10) * 10},${Math.round(l * 20) * 5}`;
      let ink = cache.get(key);
      if (!ink) {
        const [hh, ss, ll] = key.split(",");
        ink = `hsl(${hh} ${ss}% ${ll}%)`;
        cache.set(key, ink);
      }
      col[gi] = ink;
    }
  }
  return { v, col };
}

type Props = { theme: Theme; className?: string };

export default function AsciiField({ theme, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const themeRef = useRef(theme);
  const onTheme = useRef<(t: Theme) => void>(() => {});

  useEffect(() => {
    themeRef.current = theme;
    onTheme.current(theme);
  }, [theme]);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let g: Grid = { cols: 0, rows: 0, ar: 1 };
    let W = 0;
    let H = 0;
    let rect = cv.getBoundingClientRect();
    let hash = new Float32Array(0);
    let bufA = new Float32Array(0);
    let bufB = new Float32Array(0);
    let chars = new Uint8Array(0);
    let keys = new Int16Array(0);
    let order = new Int32Array(0);
    const counts = new Int32Array(IMAGE_KEY + 1);
    const starts = new Int32Array(IMAGE_KEY + 1);
    const pointer: Pointer = { x: 0.5, y: 0.5, on: false };
    let inks = inksFor(themeRef.current);
    let cur: Layer = { target: { mode: "flows", caption: "" } };
    let prev: Layer | null = null;
    let switchAt = -1e9;
    let wanted: FieldTarget | null = null;
    let dirty = true;
    const images = new Map<string, HTMLImageElement>();
    const baked = new Map<string, Baked>();

    const bakedFor = (src: string) => {
      let b = baked.get(src);
      const img = images.get(src);
      if (!b && img && g.cols) {
        b = bake(img, g, themeRef.current);
        baked.set(src, b);
      }
      return b;
    };

    const show = (target: FieldTarget, now: number) => {
      const img = target.mode === "image" && target.src ? bakedFor(target.src) : undefined;
      prev = cur;
      cur = { target, img };
      switchAt = reduce ? -1e9 : now;
      dirty = true;
    };

    /** Ask for a target; images switch in once they have loaded. */
    const request = (target: FieldTarget) => {
      wanted = target;
      if (target.mode !== "image" || !target.src) return show(target, performance.now());
      const src = target.src;
      if (images.get(src)?.complete) return show(target, performance.now());
      if (!images.has(src)) {
        const im = new Image();
        im.decoding = "async";
        im.onload = () => {
          if (wanted?.src === src) show(wanted, performance.now());
        };
        im.src = src;
        images.set(src, im);
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth;
      H = cv.clientHeight;
      rect = cv.getBoundingClientRect();
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = FONT;
      ctx.textBaseline = "top";
      const cols = Math.ceil(W / CW);
      const rows = Math.ceil(H / CH);
      g = { cols, rows, ar: (cols * CW) / (rows * CH) };
      const N = cols * rows;
      hash = new Float32Array(N);
      let s = 1234567;
      for (let i = 0; i < N; i++) {
        s = (s * 16807) % 2147483647;
        hash[i] = s / 2147483647;
      }
      bufA = new Float32Array(N);
      bufB = new Float32Array(N);
      chars = new Uint8Array(N);
      keys = new Int16Array(N);
      order = new Int32Array(N);
      baked.clear();
      for (const l of [cur, prev]) if (l?.target.src && l.target.mode === "image") l.img = bakedFor(l.target.src);
      dirty = true;
    };

    onTheme.current = (t) => {
      inks = inksFor(t);
      baked.clear();
      for (const l of [cur, prev]) if (l?.target.src && l.target.mode === "image") l.img = bakedFor(l.target.src);
      dirty = true;
    };

    const fill = (layer: Layer, out: Float32Array, t: number) => {
      const m = layer.target.mode;
      if (m !== "image") return FILLS[m](out, g, t, pointer);
      if (!layer.img) return out.fill(0);
      // a slow scan band and a cursor lens keep the picture alive
      const { cols, rows } = g;
      const scan = (((t * 0.16) % 1.4) - 0.2) * rows;
      const pc = pointer.x * cols;
      const pr = pointer.y * rows;
      const src = layer.img.v;
      for (let r = 0; r < rows; r++) {
        const band = 0.22 * Math.exp(-((r - scan) * (r - scan)) / 5);
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          let v = src[i];
          if (v > 0) {
            v = v * 0.94 + band;
            if (pointer.on) {
              const dd = Math.hypot((c - pc) * (CW / CH), r - pr);
              if (dd < 9) v += 0.3 * (1 - dd / 9);
            }
          }
          out[i] = v;
        }
      }
    };

    let raf = 0;
    const t0 = performance.now();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const target = field.get();
      if (target !== wanted) request(target);
      const mixing = now - switchAt < DISSOLVE_MS;
      if (reduce && !dirty) return;
      dirty = false;
      if (!g.cols) return;

      const t = reduce ? 8 : (now - t0) / 1000;
      const mix = mixing ? (now - switchAt) / DISSOLVE_MS : 1;
      fill(cur, bufA, t);
      if (mix < 1 && prev) fill(prev, bufB, t);

      const N = g.cols * g.rows;
      const tick = Math.floor(t * 6) * 0.137;
      counts.fill(0);
      for (let i = 0; i < N; i++) {
        const useCur = mix >= 1 || !prev || hash[i] < mix;
        const layer = useCur ? cur : (prev as Layer);
        let v = useCur ? bufA[i] : bufB[i];
        if (v <= 0.015) {
          keys[i] = -1;
          continue;
        }
        v += (hash[i] - 0.5) * 0.05;
        if (!reduce && (hash[i] * 977.3 + tick) % 1 < 0.015) v += 0.09;
        const ci = Math.min(RAMP.length - 1, Math.floor(v * RAMP.length));
        if (ci <= 0) {
          keys[i] = -1;
          continue;
        }
        chars[i] = ci;
        const m = layer.target.mode;
        const k =
          m === "image"
            ? IMAGE_KEY
            : SHAPES.indexOf(m) * LEVELS + Math.min(LEVELS - 1, Math.floor(Math.min(1, v) * LEVELS));
        keys[i] = k;
        counts[k]++;
      }
      let acc = 0;
      for (let k = 0; k <= IMAGE_KEY; k++) {
        starts[k] = acc;
        acc += counts[k];
      }
      for (let i = 0; i < N; i++) {
        const k = keys[i];
        if (k >= 0) order[starts[k]++] = i;
      }

      ctx.clearRect(0, 0, W, H);
      let p = 0;
      for (let k = 0; k <= IMAGE_KEY; k++) {
        const n = counts[k];
        if (!n) continue;
        const isImg = k === IMAGE_KEY;
        if (!isImg) ctx.fillStyle = inks[SHAPES[Math.floor(k / LEVELS)]][k % LEVELS];
        // image cells may come from either layer; pick the ink from the one that drew them
        const imgLayer = cur.target.mode === "image" ? cur : prev;
        let last = "";
        for (let j = 0; j < n; j++) {
          const i = order[p + j];
          if (isImg) {
            const fromCur = mix >= 1 || !prev || hash[i] < mix;
            const lay = fromCur ? cur : prev;
            const ink = (lay?.img ?? imgLayer?.img)?.col[i] ?? inks.flows[LEVELS - 1];
            if (ink !== last) {
              ctx.fillStyle = ink;
              last = ink;
            }
          }
          const r = (i / g.cols) | 0;
          const c = i - r * g.cols;
          ctx.fillText(RAMP[chars[i]], c * CW + 1, r * CH + 1);
        }
        p += n;
      }
      if (mixing) dirty = true;
    };

    const onMove = (e: PointerEvent) => {
      const inside =
        e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
      const overCard = (e.target as Element | null)?.closest?.("[data-case-card]");
      pointer.on = inside && !overCard;
      if (inside) {
        pointer.x = (e.clientX - rect.left) / rect.width;
        pointer.y = (e.clientY - rect.top) / rect.height;
      }
    };
    const onLeave = () => {
      pointer.on = false;
    };

    const ro = new ResizeObserver(resize);
    ro.observe(cv);
    resize();
    request(field.get());
    document.fonts?.ready.then(() => {
      ctx.font = FONT;
      dirty = true;
    });
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      onTheme.current = () => {};
    };
  }, []);

  return <canvas ref={ref} aria-hidden className={className} />;
}
