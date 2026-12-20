import type { HTMLAttributes } from "react";
import { cx } from "@/lib/cx";

const SIZES = {
  default: "max-w-[1240px]",
  narrow: "max-w-[880px]",
  confirmation: "max-w-[640px]",
  auth: "max-w-[460px]",
};

interface ContainerProps extends HTMLAttributes<HTMLDivElement> {
  size?: keyof typeof SIZES;
}

export function Container({ size = "default", className, ...props }: ContainerProps) {
  return <div className={cx("mx-auto px-6", SIZES[size], className)} {...props} />;
}
