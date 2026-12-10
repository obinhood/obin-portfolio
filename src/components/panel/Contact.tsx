import { useState } from "react";
import { contact, cv, socials } from "@/data/content";
import { FIELD } from "@/lib/field";
import { useClock } from "@/lib/useClock";
import { Section } from "@/components/ui/Spec";

export default function Contact() {
  const [copied, setCopied] = useState(false);
  const london = useClock("Europe/London");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(contact.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      window.location.href = `mailto:${contact.email}`;
    }
  };

  return (
    <Section id="contact" label="Contact" note={<span className="tabular-nums">London {london}</span>} field={FIELD.signal}>
      <h3 className="text-[clamp(28px,2.6vw,38px)] font-normal leading-[1.05] tracking-[-0.02em] text-title">
        {contact.heading.replace(/\*/g, "")}
      </h3>
      <p className="mt-3 max-w-[52ch] text-[13.5px] leading-[1.6]">{contact.body}</p>

      <div className="mt-5 border border-link/40 bg-link/[0.06] p-4 sm:p-5">
        <p className="lbl">Email</p>
        <a
          href={`mailto:${contact.email}`}
          className="mt-1 block break-all text-[clamp(21px,2vw,28px)] tracking-[-0.01em] text-title transition-colors hover:text-hover"
        >
          {contact.email}
        </a>
        <div className="mt-4 flex flex-wrap gap-1.5">
          <button type="button" onClick={copy} className="chip" aria-live="polite">
            {copied ? "Copied ✓" : "Copy address"}
          </button>
          <a href={`mailto:${contact.email}`} className="chip">
            Write <span aria-hidden>↗</span>
          </a>
          <a href={cv.path} download className="chip">
            CV <span aria-hidden>↓</span>
          </a>
        </div>
      </div>

      <ul className="mt-5 border-t border-stroke">
        {socials
          .filter((s) => s.label !== "Email")
          .map((s, i) => (
            <li key={s.label}>
              <a
                href={s.href}
                target="_blank"
                rel="noreferrer noopener"
                className="group grid grid-cols-[2.2rem_minmax(0,1fr)_auto] items-center gap-x-3 border-b border-stroke py-[9px] pr-1 transition-colors hover:bg-title/[0.03]"
              >
                <span className="pl-0.5 font-mono text-[10px] tabular-nums text-sub">{String(i + 1).padStart(2, "0")}</span>
                <span className="flex min-w-0 items-baseline gap-3">
                  <span className="text-[15px] text-link transition-colors group-hover:text-hover">{s.label}</span>
                  <span className="truncate font-mono text-[10px] text-sub">{s.handle}</span>
                </span>
                <span className="lbl transition-colors group-hover:text-title">
                  Open <span aria-hidden>↗</span>
                </span>
              </a>
            </li>
          ))}
      </ul>

      <p className="lbl mt-8 font-normal">
        © {new Date().getFullYear()} Obin Nguyen · Built in London · Set in Chakra Petch and IBM Plex Mono
      </p>
    </Section>
  );
}
