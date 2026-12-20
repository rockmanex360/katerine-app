import { cx } from "@/lib/cx";

/** Empty image slot per design spec §7 — no real images anywhere. Callers add
 * a literal JSX comment alongside naming what image belongs there. */
export function ImagePlaceholder({ className }: { className?: string }) {
  return <div className={cx("bg-image-placeholder", className)} aria-hidden="true" />;
}
