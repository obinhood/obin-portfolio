import { createContext, useContext } from "react";
import { projects, type Project } from "@/data/projects";

/** Featured first, then the rest, numbered as one continuous list. */
export const ordered: Project[] = [...projects.filter((p) => p.featured), ...projects.filter((p) => !p.featured)];
export const numberOf = (slug: string) => String(ordered.findIndex((p) => p.slug === slug) + 1).padStart(2, "0");

type WorkContextValue = {
  openSlug: string | null;
  open: (slug: string) => void;
  close: () => void;
};

export const WorkContext = createContext<WorkContextValue>({ openSlug: null, open: () => {}, close: () => {} });

// eslint-disable-next-line react-refresh/only-export-components
export function useWork() {
  return useContext(WorkContext);
}
