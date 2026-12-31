import type { HTMLAttributes } from "react";
import { cx } from "@/lib/cx";

/** The 14px panel used by the order flow. Cards elsewhere keep the 18px radius. */
export function Panel({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("rounded-panel border border-line bg-surface", className)} {...props} />;
}

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("rounded-card border border-line bg-surface", className)} {...props} />;
}
