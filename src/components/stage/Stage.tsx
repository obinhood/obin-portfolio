import { useTheme } from "@/lib/theme";
import { useFieldTarget } from "@/lib/field";
import { useMedia } from "@/lib/useMedia";
import AsciiField from "./AsciiField";

/** The right-hand stage: ruled grid, live field and its caption. Desktop only. */
export default function Stage() {
  const { theme } = useTheme();
  const target = useFieldTarget();
  const wide = useMedia("(min-width: 1024px)");
  if (!wide) return null;

  return (
    <div aria-hidden className="fixed bottom-[var(--bar-h)] left-[var(--panel-w)] right-0 top-0 z-0">
      <div className="gridlines absolute inset-0" />
      <AsciiField theme={theme} className="fade-in absolute inset-0 h-full w-full" />
      <p className="lbl absolute bottom-4 left-9 flex items-center gap-2 font-normal">
        <span className="h-[5px] w-[5px] bg-link" />
        Field <span className="text-sub/60">/</span> {target.caption}
      </p>
    </div>
  );
}
