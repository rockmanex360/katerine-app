import { cx } from "@/lib/cx";

const TONES = {
  clay: "bg-placeholder-clay",
  mist: "bg-placeholder-mist",
  sand: "bg-placeholder-sand",
  fog: "bg-placeholder-fog",
  oat: "bg-placeholder-oat",
  linen: "bg-placeholder-linen",
  forest: "bg-brand-deep",
};

interface ImagePlaceholderProps {
  className?: string;
  caption?: string;
  tone?: keyof typeof TONES;
}

/** Empty image slot, no real images anywhere. Callers add a literal JSX
 * comment alongside naming what image belongs there. */
export function ImagePlaceholder({ className, caption, tone = "clay" }: ImagePlaceholderProps) {
  return (
    <div
      className={cx(
        "flex items-end rounded-card p-3 text-xs text-placeholder-text",
        TONES[tone],
        className,
      )}
      aria-hidden="true"
    >
      {caption}
    </div>
  );
}
