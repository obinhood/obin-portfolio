import { useEffect, useRef, useState } from "react";
import { ordered, numberOf, useWork } from "@/lib/work";
import { useMedia } from "@/lib/useMedia";
import { useTheme } from "@/lib/theme";
import { shotFor } from "@/data/projects";

const STAGES = [
  { key: "problem" as const, label: "The problem" },
  { key: "approach" as const, label: "The approach" },
  { key: "result" as const, label: "Where it landed" },
];

type Lenis = { stop: () => void; start: () => void };

/**
 * A case study as a card on the stage. On desktop the panel stays live beside
 * it (pick another row to swap the card); on phones it is a full-screen sheet
 * that locks the page and traps focus.
 */
export default function CaseCard() {
  const { openSlug, open, close } = useWork();
  const { theme } = useTheme();
  const wide = useMedia("(min-width: 1024px)", true);
  const cardRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const zoomCloseRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const [shot, setShot] = useState(0);
  const [zoom, setZoom] = useState(false);
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const closeFn = useRef(close);
  closeFn.current = close;

  const idx = ordered.findIndex((p) => p.slug === openSlug);
  const project = idx >= 0 ? ordered[idx] : null;
  const isOpen = project !== null;

  // Open / close: focus, keyboard, and on phones a scroll lock and focus trap.
  useEffect(() => {
    if (!isOpen) return;
    triggerRef.current = document.activeElement as HTMLElement | null;
    const t = window.setTimeout(() => closeRef.current?.focus({ preventScroll: true }), 60);
    const lenis = (window as unknown as { lenis?: Lenis }).lenis;
    if (!wide) {
      lenis?.stop();
      document.body.style.overflow = "hidden";
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (zoomRef.current) setZoom(false);
        else closeFn.current();
        return;
      }
      if (e.key !== "Tab") return;
      if (zoomRef.current) {
        e.preventDefault();
        zoomCloseRef.current?.focus();
        return;
      }
      if (wide || !cardRef.current) return;
      const items = Array.from(
        cardRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
      ).filter((el) => el.getClientRects().length > 0);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (!cardRef.current.contains(document.activeElement)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      lenis?.start();
      triggerRef.current?.focus?.({ preventScroll: true });
    };
  }, [isOpen, wide]);

  // Switching case studies: back to the first picture and the top of the card.
  useEffect(() => {
    setShot(0);
    setZoom(false);
    cardRef.current?.scrollTo({ top: 0 });
    // opened from another row while the card was up: return focus there on close
    const active = document.activeElement as HTMLElement | null;
    if (active && active !== document.body && !cardRef.current?.contains(active)) triggerRef.current = active;
  }, [openSlug]);

  useEffect(() => {
    if (zoom) zoomCloseRef.current?.focus();
  }, [zoom]);

  if (!project) return null;

  const images = [project.image, ...(project.gallery ?? [])]
    .filter((s): s is string => Boolean(s))
    .map((s) => shotFor(project, s, theme));
  const next = ordered[(idx + 1) % ordered.length];
  const prev = ordered[(idx - 1 + ordered.length) % ordered.length];
  const current = images[Math.min(shot, images.length - 1)];

  return (
    <div
      ref={cardRef}
      data-case-card
      data-lenis-prevent
      role="dialog"
      aria-modal={!wide}
      aria-labelledby="case-title"
      className="card-in fixed inset-0 z-40 overflow-y-auto overscroll-contain bg-card lg:inset-auto lg:bottom-[calc(var(--bar-h)+2.25rem)] lg:left-[calc(var(--panel-w)+2.25rem)] lg:right-9 lg:top-[104px] lg:border lg:border-stroke lg:bg-card/[0.97] lg:backdrop-blur-sm"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-stroke bg-card/95 px-5 py-2.5 backdrop-blur-sm sm:px-7">
        <p className="lbl min-w-0 truncate font-normal">
          Case <span className="text-title">{numberOf(project.slug)}</span> / {ordered.length}
          <span className="text-sub/60"> · </span>
          {project.category}
        </p>
        <div className="flex shrink-0 items-center gap-1.5">
          <button type="button" onClick={() => open(prev.slug)} className="chip hidden sm:inline-flex" aria-label={`Previous: ${prev.name}`}>
            ← Prev
          </button>
          <button type="button" onClick={() => open(next.slug)} className="chip hidden sm:inline-flex" aria-label={`Next: ${next.name}`}>
            Next →
          </button>
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            aria-label="Close case study"
            className="grid h-[30px] w-[30px] place-items-center border border-stroke bg-surface text-[16px] leading-none text-title transition-colors hover:border-sub"
          >
            ×
          </button>
        </div>
      </div>

      <div key={project.slug} className="card-in px-5 pb-10 pt-6 sm:px-7">
        <h2 id="case-title" className="text-[clamp(32px,3.2vw,48px)] font-normal leading-none tracking-[-0.02em] text-title">
          {project.name}
        </h2>
        <p className="mt-3 max-w-[46ch] text-[17px] leading-snug text-title/80">{project.tagline}</p>

        {current && (
          <figure className="mt-6">
            <button
              type="button"
              onClick={() => setZoom(true)}
              aria-label={`Enlarge ${shot === 0 ? "cover" : `screenshot ${shot}`} of ${project.name}`}
              className="block w-full border border-stroke bg-surface p-1.5 transition-colors hover:border-sub"
            >
              <img
                src={current}
                alt={`${project.name}, ${shot === 0 ? "cover" : `screenshot ${shot}`}`}
                className="mx-auto max-h-[56vh] w-auto max-w-full object-contain"
              />
            </button>
            {images.length > 1 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="lbl mr-1 font-normal">Plates</span>
                {images.map((src, i) => (
                  <button
                    key={src}
                    type="button"
                    aria-pressed={i === shot}
                    onClick={() => setShot(i)}
                    className={`chip py-1 ${i === shot ? "border-link text-link" : "text-sub"}`}
                  >
                    {i === 0 ? "Cover" : String(i).padStart(2, "0")}
                  </button>
                ))}
              </div>
            )}
          </figure>
        )}

        <div className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,1fr)_15rem]">
          <div className="space-y-6">
            {STAGES.map((s, i) => (
              <div key={s.key} className="border-t border-stroke pt-3">
                <h3 className="lbl">
                  <span className="text-link">0{i + 1}</span> · {s.label}
                </h3>
                <p className="mt-2 text-[14px] leading-[1.65]">{project[s.key]}</p>
              </div>
            ))}
          </div>
          <aside className="space-y-5">
            <dl className="spec grid-cols-1">
              {[
                ["Year", project.year],
                ["Role", project.role],
                ["Type", project.category],
              ].map(([k, v]) => (
                <div key={k} className="cell">
                  <dt className="lbl">{k}</dt>
                  <dd className="mt-0.5 text-[14px] text-title">{v}</dd>
                </div>
              ))}
            </dl>
            <div>
              <h3 className="lbl">Built with</h3>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {project.stack.map((t) => (
                  <li key={t} className="chip py-1 font-normal normal-case tracking-normal text-[11.5px]">
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            {project.links.length > 0 && (
              <div className="border border-link/40 bg-link/[0.06] p-4">
                <p className="lbl">Live</p>
                {project.links.map((l) => (
                  <a
                    key={l.href}
                    href={l.href}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="mt-1 block text-[19px] text-title transition-colors hover:text-hover"
                  >
                    {l.label} <span aria-hidden>↗</span>
                  </a>
                ))}
              </div>
            )}
          </aside>
        </div>

        <button
          type="button"
          onClick={() => open(next.slug)}
          className="group mt-10 flex w-full items-baseline justify-between gap-4 border-t border-stroke pt-4 text-left"
        >
          <span className="lbl">Next case</span>
          <span className="text-[22px] text-link transition-colors group-hover:text-hover">
            {next.name} <span aria-hidden>→</span>
          </span>
        </button>
      </div>

      {zoom && current && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-bg/95 p-4 backdrop-blur-sm sm:p-10"
          onClick={() => setZoom(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Screenshot preview"
        >
          <img
            src={current}
            alt={`${project.name}, enlarged`}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-[94vw] border border-stroke bg-surface object-contain p-1.5"
          />
          <button
            ref={zoomCloseRef}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setZoom(false);
            }}
            className="chip absolute right-5 top-5"
          >
            Close ×
          </button>
        </div>
      )}
    </div>
  );
}
