import { useEffect, useState } from "react";
import {
  booksFallback,
  goodreads,
  interests,
  letterboxd,
  moviesFallback,
  running,
  type Book,
  type Movie,
} from "@/data/content";
import { getBooks, getMovies } from "@/lib/feeds";
import { FIELD } from "@/lib/field";
import { Rating, Section } from "@/components/ui/Spec";

const toSeconds = (t: string) => t.split(":").map(Number).reduce((a, n) => a * 60 + n, 0);
const fmtGap = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** The marathon box: latest time against the sub-4 goal. */
function Marathon() {
  const latest = toSeconds(running.latest.time);
  const goal = toSeconds(running.goal);
  const lo = goal - 15 * 60;
  const hi = latest + 10 * 60;
  const pos = (s: number) => `${((s - lo) / (hi - lo)) * 100}%`;

  return (
    <div className="border border-link/40 bg-link/[0.06] p-4 sm:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="lbl">Marathon · latest</p>
        <p className="lbl font-normal">42.195 km</p>
      </div>
      <p className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="text-[clamp(40px,3.6vw,54px)] leading-none tracking-[-0.02em] tabular-nums text-amber">
          {running.latest.time}
        </span>
        <span className="text-[15px] text-title">
          {running.latest.race}, {running.latest.year}
        </span>
      </p>
      <p className="mt-3 text-[13px] leading-[1.55]">{running.note}</p>

      <div className="relative mt-7 h-6" aria-hidden>
        <div className="absolute inset-x-0 top-1/2 h-px bg-stroke" />
        <div
          className="absolute top-1/2 h-[3px] -translate-y-1/2 bg-amber/80"
          style={{ left: pos(goal), right: `calc(100% - ${pos(latest)})` }}
        />
        {[
          { s: goal, label: "Sub-4", hollow: true },
          { s: latest, label: running.latest.time, hollow: false },
        ].map((m) => (
          <div key={m.label} className="absolute inset-y-0" style={{ left: pos(m.s) }}>
            <span
              className={`absolute left-0 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 border border-amber ${
                m.hollow ? "bg-panel" : "bg-amber"
              }`}
            />
            <span className="lbl absolute -top-3 left-0 -translate-x-1/2 whitespace-nowrap font-normal">{m.label}</span>
          </div>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap justify-between gap-2">
        <p className="lbl font-normal">Half PB {running.halfPB}</p>
        <p className="lbl text-link">{fmtGap(latest - goal)} to find</p>
      </div>
    </div>
  );
}

function ListHead({ title, href, linkLabel }: { title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mt-7 flex items-baseline justify-between gap-4">
      <h3 className="lbl">{title}</h3>
      {href && (
        <a href={href} target="_blank" rel="noreferrer noopener" className="lbl font-normal text-link hover:text-hover">
          {linkLabel} ↗
        </a>
      )}
    </div>
  );
}

/** Running, the other things I make time for, and what I'm watching and reading. */
export default function Beyond() {
  const [movies, setMovies] = useState<Movie[]>(moviesFallback);
  const [books, setBooks] = useState<Book[]>(booksFallback);

  useEffect(() => {
    let alive = true;
    getMovies().then((m) => alive && m && setMovies(m));
    if (goodreads.rss) getBooks().then((b) => alive && b && setBooks(b));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <Section id="beyond" label="Beyond work" note="Running · film · community" field={FIELD.track}>
      <Marathon />

      <div className="spec mt-3 grid-cols-1 sm:grid-cols-3">
        {interests
          .filter((it) => it.tag !== "Running")
          .map((it) => (
            <div key={it.tag} className="cell">
              <p className="lbl">{it.tag}</p>
              <h3 className="mt-1.5 text-[14.5px] leading-snug text-title">{it.title}</h3>
              <p className="mt-1 text-[12.5px] leading-[1.55]">{it.body}</p>
            </div>
          ))}
      </div>

      <ListHead title="Recently watched" href={letterboxd.url} linkLabel="Letterboxd" />
      <ul className="mt-2 border-t border-stroke">
        {movies.slice(0, 6).map((m, i) => (
          <li
            key={`${m.title}-${i}`}
            className="grid grid-cols-[2.2rem_minmax(0,1fr)_auto] items-center gap-x-3 border-b border-stroke py-2 pr-1"
          >
            <span className="pl-0.5 font-mono text-[10px] tabular-nums text-sub">{String(i + 1).padStart(2, "0")}</span>
            <span className="flex min-w-0 items-baseline gap-2.5">
              <span className="truncate text-[14px] text-title">{m.title}</span>
              {m.year && <span className="font-mono text-[10px] text-sub">{m.year}</span>}
            </span>
            {m.rating > 0 ? <Rating rating={m.rating} /> : <span />}
          </li>
        ))}
      </ul>

      <ListHead title="On the shelf" href={goodreads.url || undefined} linkLabel="Goodreads" />
      <ul className="mt-2 border-t border-stroke">
        {books.slice(0, 5).map((b, i) => (
          <li
            key={`${b.title}-${i}`}
            className="grid grid-cols-[2.2rem_minmax(0,1fr)_auto] items-center gap-x-3 border-b border-stroke py-2 pr-1"
          >
            <span className="pl-0.5 font-mono text-[10px] tabular-nums text-sub">{String(i + 1).padStart(2, "0")}</span>
            <span className="min-w-0">
              <span className="block truncate text-[14px] text-title">{b.title}</span>
              <span className="block truncate text-[11.5px] text-sub">{b.author}</span>
            </span>
            {b.rating > 0 ? <Rating rating={b.rating} /> : <span />}
          </li>
        ))}
      </ul>
    </Section>
  );
}
