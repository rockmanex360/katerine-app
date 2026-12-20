import type { HTMLAttributes } from "react";
import { cx } from "@/lib/cx";

export function Eyebrow({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cx(
        "text-[11.5px] font-bold uppercase tracking-[0.07em] text-ink-muted",
        className,
      )}
      {...props}
    />
  );
}
