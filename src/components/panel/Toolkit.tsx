import { capabilities, skills } from "@/data/content";
import { FIELD } from "@/lib/field";
import { Section } from "@/components/ui/Spec";

/** What I do, then what I do it with. */
export default function Toolkit() {
  return (
    <Section id="toolkit" label="Toolkit" note="What I reach for" field={FIELD.network}>
      <ul className="flex flex-wrap gap-1.5">
        {capabilities.map((c) => (
          <li key={c} className="chip">
            {c}
          </li>
        ))}
      </ul>
      <div className="spec mt-3 grid-cols-1 sm:grid-cols-2">
        {skills.map((s) => (
          <div key={s.group} className="cell">
            <h3 className="lbl">{s.group}</h3>
            <p className="mt-1.5 text-[13.5px] leading-[1.6] text-title/90">
              {s.items.map((item, i) => (
                <span key={item}>
                  {item}
                  {i < s.items.length - 1 && <span className="mx-1.5 text-sub/60">/</span>}
                </span>
              ))}
            </p>
          </div>
        ))}
      </div>
    </Section>
  );
}
