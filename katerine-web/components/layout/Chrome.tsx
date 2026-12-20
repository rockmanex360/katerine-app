"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

/** The landing page brings its own header and footer. */
export function HideOnLanding({ children }: { children: ReactNode }) {
  return usePathname() === "/" ? null : children;
}

/** The landing page renders its own <main> between its header and footer. */
export function AppMain({ children }: { children: ReactNode }) {
  const landing = usePathname() === "/";
  return landing ? <>{children}</> : <main className="flex-1">{children}</main>;
}
