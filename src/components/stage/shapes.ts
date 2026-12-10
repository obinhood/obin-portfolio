/* ============================================================================
   shapes.ts: the procedural fields behind the ASCII canvas. Each fill writes a
   density in [0, 1] per character cell into `out`. Coordinates: x and y are in
   "height units", centred, so circles stay round whatever the stage's shape.
   ========================================================================== */

import type { Theme } from "@/lib/theme";

export const CW = 9; // cell width, px
export const CH = 14; // cell height, px
export const RAMP = " .:-=+*#%@";

export type Shape = "flows" | "contours" | "network" | "track" | "signal";
export type Pointer = { x: number; y: number; on: boolean }; // x, y in 0..1 of the canvas

export type Grid = { cols: number; rows: number; ar: number };

/** [faint, strong] inks per shape, per theme. */
export const PALETTES: Record<Theme, Record<Shape, [string, string]>> = {
  dark: {
    flows: ["#323d66", "#c9d3ff"],
    contours: ["#24524b", "#b8f2df"],
    network: ["#5b4224", "#ffd6a8"],
    track: ["#5e2f2a", "#ffc4b2"],
    signal: ["#3f3570", "#ddd0ff"],
  },
  light: {
    flows: ["#b7c0e4", "#1d2b6b"],
    contours: ["#a9d3c8", "#0e4a3f"],
    network: ["#e4c9a6", "#6a3a0e"],
    track: ["#ecbcb0", "#7c2615"],
    signal: ["#cdc3ea", "#3a2a7c"],
  },
};

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/* --------------------------------- flows ---------------------------------- */

const MOVERS = Array.from({ length: 6 }, (_, i) => ({
  a: i * 1.1 + 0.4,
  s: 0.1 + i * 0.028,
  rx: 0.16 + (i % 3) * 0.08,
  ry: 0.12 + ((i + 1) % 3) * 0.07,
}));

/** Six movers drift on slow loops and merge like metaballs; the cursor is a seventh. */
export function fillFlows(out: Float32Array, g: Grid, t: number, p: Pointer) {
  const { cols, rows, ar } = g;
  const px: number[] = [];
  const py: number[] = [];
  const pw: number[] = [];
  for (const m of MOVERS) {
    px.push(Math.cos(m.a + t * m.s) * m.rx * ar * 1.25);
    py.push(Math.sin(m.a * 1.6 + t * m.s * 1.27) * m.ry * 1.6);
    pw.push(0.009);
  }
  if (p.on) {
    px.push((p.x - 0.5) * ar);
    py.push(p.y - 0.5);
    pw.push(0.0055);
  }
  const n = px.length;
  for (let r = 0; r < rows; r++) {
    const y = (r + 0.5) / rows - 0.5;
    for (let c = 0; c < cols; c++) {
      const x = ((c + 0.5) / cols - 0.5) * ar;
      let s = 0;
      for (let k = 0; k < n; k++) {
        const dx = x - px[k];
        const dy = y - py[k];
        s += pw[k] / (dx * dx + dy * dy + 0.01);
      }
      // subtract the ambient sum so the ground between movers stays empty
      let v = clamp01((s - 0.42) / 0.8);
      // sparse streamlines: the traffic between the movers
      if (v < 0.05) {
        const w = Math.sin((x * 2.2 + Math.sin(y * 3.1 + t * 0.25) * 0.6) * 7 - t * 0.9);
        const lane = Math.sin(y * 23 + x * 4);
        if (w > 0.985 && lane > 0.6) v = 0.11;
      }
      out[r * cols + c] = v;
    }
  }
}

/* -------------------------------- contours -------------------------------- */

let hbuf = new Float32Array(0);

/** Iso-lines of a slowly drifting surface; the cursor raises a hill. */
export function fillContours(out: Float32Array, g: Grid, t: number, p: Pointer) {
  const { cols, rows, ar } = g;
  if (hbuf.length !== cols * rows) hbuf = new Float32Array(cols * rows);
  const mx = (p.x - 0.5) * ar;
  const my = p.y - 0.5;
  for (let r = 0; r < rows; r++) {
    const y = (r + 0.5) / rows - 0.5;
    for (let c = 0; c < cols; c++) {
      const x = ((c + 0.5) / cols - 0.5) * ar;
      let h =
        Math.sin(x * 2.3 + t * 0.11) +
        Math.sin(y * 2.9 - t * 0.08 + x * 0.9) +
        0.55 * Math.sin((x + y) * 4.1 + t * 0.14) +
        0.35 * Math.sin(x * 6.7 - y * 5.2 - t * 0.19);
      if (p.on) {
        const dx = x - mx;
        const dy = y - my;
        h += 1.1 * Math.exp(-(dx * dx + dy * dy) / 0.018);
      }
      hbuf[r * cols + c] = h * 2.4;
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const L = hbuf[i];
      const gx = (hbuf[r * cols + Math.min(cols - 1, c + 1)] - hbuf[r * cols + Math.max(0, c - 1)]) * 0.5;
      const gy = (hbuf[Math.min(rows - 1, r + 1) * cols + c] - hbuf[Math.max(0, r - 1) * cols + c]) * 0.5;
      const grad = Math.max(0.06, Math.hypot(gx, gy));
      const f = L - Math.floor(L);
      const d = Math.min(f, 1 - f) / grad; // distance to the nearest line, in cells
      const index = ((Math.round(L) % 4) + 4) % 4 === 0;
      const v = clamp01(1 - d / (index ? 1.1 : 0.8)) * (index ? 1 : 0.62);
      out[i] = v;
    }
  }
}

/* -------------------------------- network --------------------------------- */

type Pt = [number, number];
const LINES: Pt[][] = [
  [[0.04, 0.36], [0.3, 0.36], [0.46, 0.52], [0.96, 0.52]],
  [[0.18, 0.96], [0.18, 0.66], [0.46, 0.38], [0.62, 0.22], [0.62, 0.04]],
  [[0.04, 0.8], [0.58, 0.8], [0.86, 0.52], [0.86, 0.06]],
  [[0.3, 0.04], [0.3, 0.62], [0.12, 0.8], [0.12, 0.96]],
];
const STATIONS: Pt[] = [
  [0.3, 0.36], [0.39, 0.45], [0.86, 0.52], [0.12, 0.8], [0.3, 0.62], [0.62, 0.22], [0.58, 0.8],
];

type Seg = { ax: number; ay: number; bx: number; by: number; len: number };
let netKey = "";
let netStatic = new Float32Array(0);
let netLines: { segs: Seg[]; total: number }[] = [];

const toCells = (g: Grid, [x, y]: Pt): Pt => {
  // 7% padding; one shared scale keeps 45 degree joins at 45 degrees
  const pad = 0.07;
  return [(pad + x * (1 - 2 * pad)) * g.cols, (pad + y * (1 - 2 * pad)) * g.rows];
};

function buildNetwork(g: Grid) {
  const { cols, rows } = g;
  netStatic = new Float32Array(cols * rows);
  // distances are measured in screen space, so x cells count CW/CH of a y cell
  const k = CW / CH;
  netLines = LINES.map((line) => {
    const segs: Seg[] = [];
    let total = 0;
    for (let i = 0; i < line.length - 1; i++) {
      const [ax, ay] = toCells(g, line[i]);
      const [bx, by] = toCells(g, line[i + 1]);
      const len = Math.hypot((bx - ax) * k, by - ay);
      segs.push({ ax, ay, bx, by, len });
      total += len;
    }
    return { segs, total };
  });
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c + 0.5;
      const y = r + 0.5;
      let d = 1e9;
      for (const ln of netLines) {
        for (const s of ln.segs) {
          const vx = (s.bx - s.ax) * k;
          const vy = s.by - s.ay;
          const wx = (x - s.ax) * k;
          const wy = y - s.ay;
          const u = clamp01((wx * vx + wy * vy) / (vx * vx + vy * vy || 1));
          d = Math.min(d, Math.hypot(wx - vx * u, wy - vy * u));
        }
      }
      let v = d < 0.55 ? 0.5 : d < 1.05 ? 0.2 : 0;
      for (const st of STATIONS) {
        const [sx, sy] = toCells(g, st);
        const sd = Math.hypot((x - sx) * k, y - sy);
        if (sd < 1.6 && sd > 0.7) v = 0.85;
        else if (sd <= 0.7) v = Math.max(v, 0.3);
      }
      netStatic[r * cols + c] = v;
    }
  }
}

function pointOnLine(ln: { segs: Seg[]; total: number }, u: number): Pt {
  let d = u * ln.total;
  for (const s of ln.segs) {
    if (d <= s.len) {
      const f = s.len ? d / s.len : 0;
      return [s.ax + (s.bx - s.ax) * f, s.ay + (s.by - s.ay) * f];
    }
    d -= s.len;
  }
  const last = ln.segs[ln.segs.length - 1];
  return [last.bx, last.by];
}

/** A line map: static lines and interchanges, with trains running along them. */
export function fillNetwork(out: Float32Array, g: Grid, t: number, p: Pointer) {
  const key = `${g.cols}x${g.rows}`;
  if (key !== netKey) {
    buildNetwork(g);
    netKey = key;
  }
  out.set(netStatic);
  const k = CW / CH;
  const glow = (cx: number, cy: number, rad: number, amp: number) => {
    const r0 = Math.max(0, Math.floor(cy - rad));
    const r1 = Math.min(g.rows - 1, Math.ceil(cy + rad));
    const c0 = Math.max(0, Math.floor(cx - rad / k));
    const c1 = Math.min(g.cols - 1, Math.ceil(cx + rad / k));
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const d = Math.hypot((c + 0.5 - cx) * k, r + 0.5 - cy);
        if (d < rad) {
          const i = r * g.cols + c;
          out[i] = Math.max(out[i], amp * (1 - d / rad));
        }
      }
    }
  };
  netLines.forEach((ln, li) => {
    for (let n = 0; n < 2; n++) {
      const u = (((t * (0.05 + li * 0.012) + n * 0.5 + li * 0.17) % 1) + 1) % 1;
      const dir = li % 2 ? 1 - u : u;
      const [x, y] = pointOnLine(ln, dir);
      glow(x, y, 2.4, 1);
    }
  });
  if (p.on) {
    // the cursor lights up whatever line it is near
    const cx = p.x * g.cols;
    const cy = p.y * g.rows;
    const rad = 7;
    const r0 = Math.max(0, Math.floor(cy - rad));
    const r1 = Math.min(g.rows - 1, Math.ceil(cy + rad));
    const c0 = Math.max(0, Math.floor(cx - rad / k));
    const c1 = Math.min(g.cols - 1, Math.ceil(cx + rad / k));
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const i = r * g.cols + c;
        if (netStatic[i] <= 0) continue;
        const d = Math.hypot((c + 0.5 - cx) * k, r + 0.5 - cy);
        if (d < rad) out[i] = Math.max(out[i], netStatic[i] + 0.45 * (1 - d / rad));
      }
    }
  }
}

/* --------------------------------- track ---------------------------------- */

let trackKey = "";
let trackStatic = new Float32Array(0);
let trackGeo = { a: 0, R: 0, gap: 0, cx: 0, cy: 0 };

function buildTrack(g: Grid) {
  const { cols, rows } = g;
  const k = CW / CH;
  // everything in "row units" (a column counts k of a row)
  const W = cols * k;
  const gap = 1.7;
  const R = rows * 0.16;
  // keep the outer lane inside the stage whatever its proportions
  const a = Math.max(3, Math.min(W * 0.2, W / 2 - R - gap * 5 - 1.5));
  trackGeo = { a, R, gap, cx: W / 2, cy: rows / 2 };
  trackStatic = new Float32Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = (c + 0.5) * k - trackGeo.cx;
      const y = r + 0.5 - trackGeo.cy;
      const sx = Math.max(Math.abs(x) - a, 0);
      const d = Math.hypot(sx, y) - R; // signed distance to the inside kerb
      let v = 0;
      if (d >= -0.4 && d <= gap * 5 + 0.4) {
        const lane = d / gap;
        const off = Math.abs(lane - Math.round(lane)) * gap;
        v = off < 0.45 ? (Math.round(lane) === 0 || Math.round(lane) === 5 ? 0.62 : 0.34) : 0.06;
      }
      // the finish line across the home straight
      if (Math.abs(x - a * 0.6) < 0.6 && y > R - 0.4 && y < R + gap * 5 + 0.4) v = 0.9;
      trackStatic[r * cols + c] = v;
    }
  }
}

/** A 400 m track with a runner lapping lane one, trailing a fading wake. */
export function fillTrack(out: Float32Array, g: Grid, t: number, p: Pointer) {
  const key = `${g.cols}x${g.rows}`;
  if (key !== trackKey) {
    buildTrack(g);
    trackKey = key;
  }
  out.set(trackStatic);
  const { a, R, gap, cx, cy } = trackGeo;
  const k = CW / CH;
  const r1 = R + gap * 0.5;
  const per = 4 * a + 2 * Math.PI * r1;
  // the cursor hurries the runner along when it is on the stage
  const speed = p.on ? 0.11 : 0.075;
  const pos = (s: number): Pt => {
    let d = ((s % 1) + 1) % 1 * per;
    if (d < 2 * a) return [cx - a + d, cy + r1];
    d -= 2 * a;
    if (d < Math.PI * r1) {
      const th = d / r1;
      return [cx + a + Math.sin(th) * r1, cy + Math.cos(th) * r1];
    }
    d -= Math.PI * r1;
    if (d < 2 * a) return [cx + a - d, cy - r1];
    d -= 2 * a;
    const th = d / r1;
    return [cx - a - Math.sin(th) * r1, cy - Math.cos(th) * r1];
  };
  const s0 = t * speed;
  for (let n = 14; n >= 0; n--) {
    const [x, y] = pos(s0 - n * 0.006);
    const rad = n === 0 ? 1.9 : 1.2;
    const amp = n === 0 ? 1 : 0.75 * (1 - n / 15);
    const rr0 = Math.max(0, Math.floor(y - rad));
    const rr1 = Math.min(g.rows - 1, Math.ceil(y + rad));
    const c0 = Math.max(0, Math.floor((x - rad) / k));
    const c1 = Math.min(g.cols - 1, Math.ceil((x + rad) / k));
    for (let r = rr0; r <= rr1; r++) {
      for (let c = c0; c <= c1; c++) {
        const d = Math.hypot((c + 0.5) * k - x, r + 0.5 - y);
        if (d < rad) {
          const i = r * g.cols + c;
          out[i] = Math.max(out[i], amp * (1 - (d / rad) * 0.5));
        }
      }
    }
  }
}

/* --------------------------------- signal --------------------------------- */

/** Rings broadcast from a point; the cursor sends its own and they interfere. */
export function fillSignal(out: Float32Array, g: Grid, t: number, p: Pointer) {
  const { cols, rows, ar } = g;
  const ox = -0.18 * ar;
  const oy = -0.12;
  const mx = (p.x - 0.5) * ar;
  const my = p.y - 0.5;
  for (let r = 0; r < rows; r++) {
    const y = (r + 0.5) / rows - 0.5;
    for (let c = 0; c < cols; c++) {
      const x = ((c + 0.5) / cols - 0.5) * ar;
      const d = Math.hypot(x - ox, y - oy);
      let w = 0.5 + 0.5 * Math.sin(d * 34 - t * 1.9);
      w = w * w * w * Math.max(0, 1 - d * 1.05);
      if (p.on) {
        const e = Math.hypot(x - mx, y - my);
        const w2 = 0.5 + 0.5 * Math.sin(e * 40 - t * 2.4);
        w = Math.max(w, w2 * w2 * w2 * Math.max(0, 1 - e * 3.2));
      }
      if (d < 0.025) w = 1;
      out[r * cols + c] = w;
    }
  }
}

export const FILLS: Record<Shape, (out: Float32Array, g: Grid, t: number, p: Pointer) => void> = {
  flows: fillFlows,
  contours: fillContours,
  network: fillNetwork,
  track: fillTrack,
  signal: fillSignal,
};
