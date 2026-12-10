import { socials } from "@/data/content";
import { useTheme, type Theme } from "@/lib/theme";
import { scrollToAnchor } from "@/lib/useLenis";

/* Fixed furniture around the stage: theme switch, call to action, bottom strip. */

export function ThemeSwitch() {
  const { theme, setTheme } = useTheme();
  return (
    <div
      role="group"
      aria-label="Colour theme"
      className="absolute right-[var(--pad)] top-4 z-30 flex border border-stroke bg-surface font-mono text-[11px] uppercase tracking-[0.1em] lg:fixed lg:right-9 lg:top-3"
    >
      {(["dark", "light"] as Theme[]).map((t) => (
        <button
          key={t}
          type="button"
          aria-pressed={theme === t}
          onClick={() => setTheme(t)}
          className={`px-2.5 py-1.5 uppercase tracking-[0.1em] transition-colors ${
            theme === t ? "bg-title text-panel" : "text-sub hover:text-title"
          }`}
        >
          {t}
        </button>
      ))}
    </div>
  );
}

/** A map pin drawn on a 12 x 14 pixel grid. */
const PIN = [
  "....####....",
  "..########..",
  ".###....###.",
  "###......###",
  "##...##...##",
  "##..####..##",
  "##...##...##",
  "###......###",
  ".###....###.",
  "..###..###..",
  "...######...",
  "....####....",
  ".....##.....",
  ".....##.....",
];

function PixelPin({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 14" className={className} shapeRendering="crispEdges" aria-hidden>
      {PIN.flatMap((row, y) =>
        row.split("").map((ch, x) => (ch === "#" ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="currentColor" /> : null))
      )}
    </svg>
  );
}

export function CtaBox() {
  return (
    <a
      href="#contact"
      onClick={(e) => {
        e.preventDefault();
        scrollToAnchor("#contact");
      }}
      className="group fixed inset-x-3 bottom-3 z-30 flex items-center justify-center gap-4 border border-stroke bg-surface/95 px-5 py-3.5 backdrop-blur-sm transition-colors hover:border-sub lg:inset-x-auto lg:bottom-auto lg:left-[calc(var(--panel-w)+2.25rem)] lg:top-9 lg:justify-start lg:py-3"
    >
      <PixelPin className="h-[22px] w-[19px] text-title" />
      <span className="font-mono text-[15px] font-medium uppercase tracking-[0.16em] text-title">Get in touch</span>
      <svg
        viewBox="0 0 8 14"
        className="h-3.5 w-2 text-sub transition-[transform,color] duration-300 group-hover:translate-x-1 group-hover:text-title"
        aria-hidden
      >
        <path d="M1 1l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.2" />
      </svg>
    </a>
  );
}

const WORKED = ["Mercor", "Amey", "CitiLogik", "Jacobs", "IPR Praha", "Movement Strategies", "Freshminds", "EY"];

/** Where I've worked and where else to find me. Fixed strip on desktop, a closing block on phones. */
export function BottomBar({ variant }: { variant: "fixed" | "inline" }) {
  const fixed = variant === "fixed";
  return (
    <footer
      className={
        fixed
          ? "fixed inset-x-0 bottom-0 z-20 hidden h-[var(--bar-h)] items-center border-t border-stroke bg-bg lg:flex"
          : "mt-10 border-t border-stroke pt-5 lg:hidden"
      }
    >
      <div
        className={`flex min-w-0 flex-1 items-center gap-x-6 gap-y-3 ${
          fixed ? "no-scrollbar overflow-x-auto whitespace-nowrap px-9" : "flex-wrap"
        }`}
      >
        <span className="lbl uline">Worked at</span>
        {WORKED.map((n) => (
          <span key={n} className="text-[16px] font-medium tracking-[-0.01em] text-sub">
            {n}
          </span>
        ))}
        <span aria-hidden className={`h-6 w-px bg-stroke ${fixed ? "" : "hidden"}`} />
        <span className={`lbl uline ${fixed ? "" : "basis-full"}`}>Elsewhere</span>
        {socials
          .filter((s) => s.label !== "Email")
          .map((s) => (
            <a
              key={s.label}
              href={s.href}
              target="_blank"
              rel="noreferrer noopener"
              className="text-[16px] font-medium tracking-[-0.01em] text-sub transition-colors hover:text-title"
            >
              {s.label} <span aria-hidden>↗</span>
            </a>
          ))}
      </div>
    </footer>
  );
}
