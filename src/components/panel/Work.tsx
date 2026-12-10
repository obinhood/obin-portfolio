import { FIELD, fieldHandlers, type FieldTarget } from "@/lib/field";
import { ordered, useWork } from "@/lib/work";
import { shotFor, type Project } from "@/data/projects";
import { useTheme, type Theme } from "@/lib/theme";
import { Row, Section } from "@/components/ui/Spec";

const preview = (p: Project, theme: Theme): FieldTarget | undefined =>
  p.image ? { mode: "image", src: shotFor(p, p.image, theme), caption: `Preview · ${p.name}` } : undefined;

/** Featured tiles, then the full index as numbered rows. Hovering hands the screenshot to the field. */
export default function Work() {
  const { openSlug, open } = useWork();
  const { theme } = useTheme();
  const featured = ordered.filter((p) => p.featured);
  const rest = ordered.filter((p) => !p.featured);

  return (
    <Section id="work" label="Selected work" note={`${ordered.length} entries · 2018 to now`} field={FIELD.flows}>
      <div className="spec grid-cols-1 min-[480px]:grid-cols-3">
        {featured.map((p, i) => {
          const target = preview(p, theme);
          const active = openSlug === p.slug;
          return (
            <button
              key={p.slug}
              type="button"
              onClick={() => open(p.slug)}
              aria-current={active ? "true" : undefined}
              {...(target ? fieldHandlers(target) : {})}
              className={`group flex flex-col text-left transition-colors hover:bg-title/[0.03] ${
                active ? "bg-title/[0.045]" : "bg-title/[0.012]"
              }`}
            >
              <span className="block aspect-[4/3] w-full overflow-hidden border-b border-stroke bg-surface">
                {p.image && (
                  <img
                    src={shotFor(p, p.image, theme)}
                    alt=""
                    loading="lazy"
                    className={`h-full w-full object-cover object-top transition duration-500 group-hover:opacity-100 group-hover:grayscale-0 ${
                      active ? "opacity-100 grayscale-0" : "opacity-75 grayscale"
                    }`}
                  />
                )}
              </span>
              <span className="flex flex-1 flex-col px-3 pb-3 pt-2.5">
                <span className="flex items-baseline justify-between">
                  <span className="font-mono text-[10px] tabular-nums text-sub">{String(i + 1).padStart(2, "0")}</span>
                  <span className="lbl font-normal">{p.year}</span>
                </span>
                <span className="mt-1.5 text-[15px] text-link transition-colors group-hover:text-hover">{p.name}</span>
                <span className="mt-0.5 text-[12px] leading-snug">{p.category}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex items-baseline justify-between gap-4">
        <h3 className="lbl">The index</h3>
        <p className="lbl font-normal">Products, prototypes, research</p>
      </div>
      <div className="mt-2 border-t border-stroke">
        {rest.map((p, i) => (
          <Row
            key={p.slug}
            num={String(featured.length + i + 1).padStart(2, "0")}
            title={p.name}
            meta={`${p.category} · ${p.year}`}
            active={openSlug === p.slug}
            onClick={() => open(p.slug)}
            field={preview(p, theme)}
          />
        ))}
      </div>
      <div className="mt-3 flex justify-end">
        <a
          href="https://github.com/obinhood/"
          target="_blank"
          rel="noreferrer noopener"
          className="lbl font-normal text-link transition-colors hover:text-hover"
        >
          More on GitHub ↗
        </a>
      </div>
    </Section>
  );
}
