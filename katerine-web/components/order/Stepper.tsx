import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { cx } from "@/lib/cx";

export const STEPS = [
  { label: "Plan", href: "/order" },
  { label: "Meals", href: "/order/meals" },
  { label: "Add-ons", href: "/order/add-ons" },
  { label: "Account", href: "/order/account" },
  { label: "Delivery", href: "/order/delivery" },
  { label: "Review & pay", href: "/order/review" },
];

interface StepperProps {
  current: number;
  /** Done steps that should not be links (Account, once signed in). */
  locked?: number[];
}

export function Stepper({ current, locked = [] }: StepperProps) {
  return (
    <nav aria-label="Order steps" className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <ol className="flex h-[22px] w-max items-center gap-3">
        {STEPS.map((step, i) => {
          const done = i < current;
          const active = i === current;
          const circle = (
            <span
              className={cx(
                "flex h-[22px] w-[22px] items-center justify-center rounded-pill border text-[11px] font-bold",
                done && "border-brand bg-brand text-white",
                active && "border-brand text-brand",
                !done && !active && "border-line-hover text-ink-muted",
              )}
            >
              {done ? <Icon name="check" size={12} strokeWidth={3} /> : i + 1}
            </span>
          );
          const label = (
            <span
              className={cx(
                "text-[13px] whitespace-nowrap",
                active ? "font-bold text-ink" : done ? "font-semibold text-ink" : "font-semibold text-ink-muted",
              )}
            >
              {step.label}
            </span>
          );
          return (
            <li key={step.href} className="flex items-center gap-3" aria-current={active ? "step" : undefined}>
              {done && !locked.includes(i) ? (
                <Link href={step.href} className="flex items-center gap-2">
                  {circle}
                  {label}
                </Link>
              ) : (
                <span className="flex items-center gap-2">
                  {circle}
                  {label}
                </span>
              )}
              {i < STEPS.length - 1 && <span aria-hidden="true" className="h-px w-8 bg-line" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
