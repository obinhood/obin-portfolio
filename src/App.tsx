import { useMemo, useState } from "react";
import { useLenis } from "@/lib/useLenis";
import { WorkContext } from "@/lib/work";
import Intro from "@/components/panel/Intro";
import Work from "@/components/panel/Work";
import Experience from "@/components/panel/Experience";
import Toolkit from "@/components/panel/Toolkit";
import Beyond from "@/components/panel/Beyond";
import Contact from "@/components/panel/Contact";
import Stage from "@/components/stage/Stage";
import CaseCard from "@/components/stage/CaseCard";
import { BottomBar, CtaBox, ThemeSwitch } from "@/components/stage/Chrome";

/**
 * "Console": a spec-sheet panel on the left that scrolls, a live ASCII field
 * on the right that doesn't. Case studies open as a card over the field.
 */
export default function App() {
  useLenis();
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const work = useMemo(() => ({ openSlug, open: setOpenSlug, close: () => setOpenSlug(null) }), [openSlug]);

  return (
    <WorkContext.Provider value={work}>
      <a
        href="#work"
        className="chip fixed left-3 top-3 z-50 -translate-y-20 transition-transform focus:translate-y-0"
      >
        Skip to work
      </a>
      <ThemeSwitch />
      <main
        id="panel"
        className="gridlines relative z-10 min-h-screen bg-bg px-[var(--pad)] pb-28 pt-16 lg:w-[var(--panel-w)] lg:border-r lg:border-stroke lg:bg-panel lg:bg-none lg:pb-[calc(var(--bar-h)+3.5rem)] lg:pt-9"
      >
        <Intro />
        <Work />
        <Experience />
        <Toolkit />
        <Beyond />
        <Contact />
        <BottomBar variant="inline" />
      </main>
      <Stage />
      <CtaBox />
      <BottomBar variant="fixed" />
      <CaseCard />
    </WorkContext.Provider>
  );
}
