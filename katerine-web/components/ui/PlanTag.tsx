import { cx } from "@/lib/cx";

export type Plan = "protein" | "slimming" | "prenatal" | "everyday" | "office";

export const PLAN_STYLES: Record<Plan, { label: string; dot: string; tag: string }> = {
  protein: {
    label: "High Protein",
    dot: "bg-plan-protein",
    tag: "bg-plan-protein-tint text-plan-protein-text",
  },
  slimming: {
    label: "Slimming",
    dot: "bg-plan-slimming",
    tag: "bg-plan-slimming-tint text-plan-slimming-text",
  },
  prenatal: {
    label: "Prenatal",
    dot: "bg-plan-prenatal",
    tag: "bg-plan-prenatal-tint text-plan-prenatal-text",
  },
  everyday: {
    label: "Everyday",
    dot: "bg-plan-everyday",
    tag: "bg-plan-everyday-tint text-plan-everyday-text",
  },
  office: {
    label: "Office",
    dot: "bg-plan-office",
    tag: "bg-plan-office-tint text-plan-office-text",
  },
};

export function PlanTag({ plan, label, className }: { plan: Plan; label?: string; className?: string }) {
  const style = PLAN_STYLES[plan];
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-pill px-2.5 py-[3px] text-xs font-semibold whitespace-nowrap",
        style.tag,
        className,
      )}
    >
      <span aria-hidden="true" className={cx("h-[7px] w-[7px] rounded-full", style.dot)} />
      {label ?? style.label}
    </span>
  );
}
