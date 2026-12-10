import { useRef } from "react";
import type { ReactNode } from "react";
import { fieldHandlers, useFieldSection, type FieldTarget } from "@/lib/field";

/* Spec-sheet primitives shared by every panel section. */

type SectionProps = {
  id: string;
  label: string;
  note?: ReactNode;
  /** Base shape for the field while this section is in view. */
  field?: FieldTarget;
  children: ReactNode;
};

export function Section({ id, label, note, field, children }: SectionProps) {
  const ref = useRef<HTMLElement>(null);
  useFieldSection(ref, field);
  return (
    <section id={id} ref={ref} aria-labelledby={`${id}-h`} className="scroll-mt-6 pt-11">
      <div className="mb-2.5 flex items-baseline justify-between gap-4">
        <h2 id={`${id}-h`} className="kicker">
          {label}
        </h2>
        {note && <div className="lbl text-right font-normal">{note}</div>}
      </div>
      {children}
    </section>
  );
}

/** A label row that spans the whole spec grid, like a table group header. */
export function GroupHead({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`lbl col-span-full px-3 py-1.5 sm:px-3.5 ${className}`}>{children}</div>;
}

/** Turn *asterisk* phrases into title-ink emphasis. */
export function Emph({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*[^*]+\*)/g).map((part, i) =>
        part.startsWith("*") && part.endsWith("*") ? (
          <span key={i} className="text-title">
            {part.slice(1, -1)}
          </span>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

type RowProps = {
  num: string;
  title: ReactNode;
  meta?: ReactNode;
  action?: string;
  active?: boolean;
  onClick?: () => void;
  field?: FieldTarget;
};

/** A numbered list row: 01  Name  meta  READ → */
export function Row({ num, title, meta, action = "Read", active, onClick, field }: RowProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "true" : undefined}
      {...(field ? fieldHandlers(field) : {})}
      className={`group grid w-full grid-cols-[2.2rem_minmax(0,1fr)_auto] items-center gap-x-3 border-b border-stroke py-[9px] pr-1 text-left transition-colors hover:bg-title/[0.03] ${
        active ? "bg-title/[0.045]" : ""
      }`}
    >
      <span className="pl-0.5 font-mono text-[10px] tabular-nums text-sub">{num}</span>
      <span className="flex min-w-0 items-baseline gap-3">
        <span className="truncate text-[15px] text-link transition-colors group-hover:text-hover">{title}</span>
        {meta && (
          <span className="hidden truncate font-mono text-[10px] uppercase tracking-[0.08em] text-sub sm:inline">
            {meta}
          </span>
        )}
      </span>
      <span
        className={`lbl flex items-center gap-1.5 transition-colors group-hover:text-title ${active ? "text-title" : ""}`}
      >
        {action}
        <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-0.5">
          →
        </span>
      </span>
    </button>
  );
}

/** Five small squares, filled to a rating out of 5. */
export function Rating({ rating }: { rating: number }) {
  return (
    <span className="flex gap-[3px]" role="img" aria-label={`${rating} out of 5`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, rating - i));
        return (
          <span key={i} className="relative h-[6px] w-[6px] overflow-hidden border border-link/60">
            <span className="absolute inset-y-0 left-0 bg-link" style={{ width: `${fill * 100}%` }} />
          </span>
        );
      })}
    </span>
  );
}
