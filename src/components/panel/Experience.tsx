import { useState } from "react";
import { certifications, experience, profile } from "@/data/content";
import { FIELD } from "@/lib/field";
import { Section } from "@/components/ui/Spec";

const year = (s: string) => s.match(/\d{4}/)?.[0] ?? s;

/** Roles as a ruled table; each row opens to its detail. */
export default function Experience() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <Section id="experience" label="Experience" note="Nine years · London and Prague" field={FIELD.contours}>
      <p className="mb-4 text-[13.5px] leading-[1.6]">{profile.bio[1]}</p>
      <ol className="border-t border-stroke">
        {experience.map((e, i) => {
          const open = openIdx === i;
          const id = `role-${i}`;
          return (
            <li key={`${e.company}-${e.start}`} className="border-b border-stroke">
              <button
                type="button"
                aria-expanded={open}
                aria-controls={id}
                onClick={() => setOpenIdx(open ? null : i)}
                className="group grid w-full grid-cols-[5.6rem_minmax(0,1fr)_auto] items-baseline gap-x-3 py-2.5 pr-1 text-left transition-colors hover:bg-title/[0.03] sm:grid-cols-[6.6rem_minmax(0,1fr)_auto]"
              >
                <span className="pl-0.5 font-mono text-[10.5px] tabular-nums text-link">
                  {year(e.start)} - {e.current ? "now" : year(e.end)}
                </span>
                <span className="min-w-0">
                  <span className="block text-[15px] leading-tight text-title">{e.company}</span>
                  <span className="mt-0.5 block text-[12.5px] leading-snug">{e.role}</span>
                </span>
                <span className="lbl transition-colors group-hover:text-title">
                  {open ? "Close" : "Open"} <span aria-hidden>{open ? "−" : "+"}</span>
                </span>
              </button>
              <div
                id={id}
                aria-hidden={!open}
                className="grid transition-[grid-template-rows] duration-500 ease-expo"
                style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
              >
                <div className="overflow-hidden">
                  <div className="pb-4 pl-[6.35rem] pr-2 sm:pl-[7.35rem]">
                    <p className="text-[13px] leading-[1.6] text-title/85">{e.summary}</p>
                    {e.bullets.length > 0 && (
                      <ul className="mt-2.5 space-y-1.5">
                        {e.bullets.map((b) => (
                          <li
                            key={b}
                            className="relative pl-4 text-[13px] leading-[1.55] before:absolute before:left-0 before:top-[0.6em] before:h-[5px] before:w-[5px] before:bg-stroke"
                          >
                            {b}
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {e.tags.map((t) => (
                        <span key={t} className="chip py-1 text-[9.5px] text-sub">
                          {t}
                        </span>
                      ))}
                    </div>
                    <p className="lbl mt-3 font-normal">{e.location}</p>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="mt-6">
        <h3 className="lbl">Certifications</h3>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {certifications.map((c) => (
            <li key={c} className="chip font-normal normal-case tracking-normal text-[11.5px] text-title/85">
              {c}
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
