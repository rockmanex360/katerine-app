import type { HTMLAttributes } from "react";
import { cx } from "@/lib/cx";

export function Label({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cx("text-[13px] font-semibold text-ink-soft", className)} {...props} />;
}
