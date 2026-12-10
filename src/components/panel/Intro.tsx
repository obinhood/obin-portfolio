import { useRef } from "react";
import { cv, education, nav, profile } from "@/data/content";
import { ordered } from "@/lib/work";
import { FIELD, useFieldSection } from "@/lib/field";
import { useClock } from "@/lib/useClock";
import { scrollToAnchor } from "@/lib/useLenis";
import { Emph, GroupHead } from "@/components/ui/Spec";

const jump = (href: string) => (e: React.MouseEvent) => {
  e.preventDefault();
  scrollToAnchor(href);
};

/** Nav, name, statement and the details sheet. */
export default function Intro() {
  const ref = useRef<HTMLDivElement>(null);
  useFieldSection(ref, FIELD.flows);
  const london = useClock("Europe/London");
  const prague = useClock("Europe/Prague");

  return (
    <div ref={ref}>
      <nav aria-label="Sections" className="rise" style={{ "--i": 0 } as React.CSSProperties}>
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
          {nav.map((n) => (
            <li key={n.href}>
              <a
                href={n.href}
                onClick={jump(n.href)}
                className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-sub transition-colors hover:text-title"
              >
                {n.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <header className="mt-12 lg:mt-14">
        <h1 className="rise flex flex-wrap items-end gap-x-4 gap-y-2" style={{ "--i": 1 } as React.CSSProperties}>
          <span className="text-[clamp(46px,4.6vw,76px)] font-normal leading-[0.95] tracking-[-0.025em] text-title">
            {profile.first} {profile.last}
          </span>
          <span className="mb-[0.45em] flex flex-col gap-1.5 font-mono uppercase text-link">
            <span className="text-[11px] font-medium tracking-[0.3em]">Product &amp; Data</span>
            <span className="text-[9px] tracking-[0.3em] opacity-75">London</span>
          </span>
        </h1>
        <p
          className="rise mt-4 max-w-[34ch] text-[17px] font-medium leading-[1.3] tracking-[-0.01em] text-title/90"
          style={{ "--i": 2 } as React.CSSProperties}
        >
          {profile.headline}
        </p>
        <p className="rise mt-4 text-[13.5px] leading-[1.6]" style={{ "--i": 3 } as React.CSSProperties}>
          <Emph text={profile.statement} />
        </p>
        <div
          className="rise mt-5 flex flex-wrap items-center justify-between gap-3"
          style={{ "--i": 4 } as React.CSSProperties}
        >
          <p className="lbl font-normal">Open to product strategy and AI product roles.</p>
          <a href="#work" onClick={jump("#work")} className="chip">
            <span className="text-sub">{ordered.length}</span> Projects <span aria-hidden>→</span>
          </a>
        </div>
      </header>

      <section
        id="details"
        aria-labelledby="details-h"
        className="rise pt-9"
        style={{ "--i": 5 } as React.CSSProperties}
      >
        <div className="mb-2.5 flex items-baseline justify-between gap-4">
          <h2 id="details-h" className="kicker">
            Details
          </h2>
          <a href={cv.path} download className="lbl font-normal text-link transition-colors hover:text-hover">
            Download CV ↓
          </a>
        </div>

        <div className="spec grid-cols-6">
          {[
            { k: "Based", v: "London, UK" },
            { k: "Raised", v: "Prague, Czechia" },
          ].map((c) => (
            <div key={c.k} className="cell col-span-2">
              <p className="lbl">{c.k}</p>
              <p className="mt-1 text-[14.5px] text-title">{c.v}</p>
            </div>
          ))}
          <div className="cell col-span-2">
            <p className="lbl">Local time</p>
            <p className="mt-1 text-[14.5px] tabular-nums text-link">
              {london} <span className="text-sub">/ {prague} CZ</span>
            </p>
          </div>

          {[
            { k: "Founder", when: "2025 - now", mark: "URBANLINES", href: "https://urbanlines.co.uk", line: "urbanlines.co.uk", sub: "London, UK" },
            { k: "AI evaluation", when: "2026 - now", mark: "Mercor", line: "Freelance", sub: "Remote" },
          ].map((c) => (
            <div key={c.k} className="cell col-span-6 sm:col-span-3">
              <div className="flex items-baseline justify-between gap-3">
                <p className="lbl">{c.k}</p>
                <p className="font-mono text-[11px] tabular-nums text-link">{c.when}</p>
              </div>
              <div className="mt-2 flex items-end justify-between gap-3">
                <p
                  className={`text-title ${
                    c.mark === "URBANLINES" ? "text-[14px] font-semibold tracking-[0.16em]" : "text-[17px] font-medium"
                  }`}
                >
                  {c.mark}
                </p>
                <p className="text-right text-[12px] leading-[1.35]">
                  {c.href ? (
                    <a href={c.href} target="_blank" rel="noreferrer noopener" className="uline text-title/80">
                      {c.line}
                    </a>
                  ) : (
                    <span className="text-title/80">{c.line}</span>
                  )}
                  <br />
                  <span className="text-sub">{c.sub}</span>
                </p>
              </div>
            </div>
          ))}

          <GroupHead>Education</GroupHead>
          {education.map((e) => (
            <div key={e.school} className="cell col-span-6 sm:col-span-2">
              <p className="text-[14.5px] text-title">{e.school}</p>
              <p className="mt-0.5 text-[12px] leading-snug">{e.degree}</p>
              {e.detail && <p className="mt-0.5 text-[11px] leading-snug text-sub">{e.detail}</p>}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
