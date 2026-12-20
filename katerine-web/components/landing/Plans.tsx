import { buttonClasses } from "@/components/ui/Button";
import { PLAN_STYLES, type Plan } from "@/components/ui/PlanTag";
import { formatCurrency } from "@/lib/format";
import Link from "next/link";

const PLANS: { plan: Plan; name: string; blurb: string }[] = [
  { plan: "everyday", name: "Everyday", blurb: "Our full rotating menu" },
  { plan: "protein", name: "High Protein", blurb: "Bigger portions" },
  { plan: "slimming", name: "Slimming", blurb: "Portion-controlled, still tasty" },
  { plan: "prenatal", name: "Prenatal", blurb: "Gentle, fully cooked meals" },
];

export function Plans({ fromPriceMinor }: { fromPriceMinor: number }) {
  return (
    <section
      id="plans"
      aria-labelledby="plans-h"
      className="mx-auto flex max-w-[1288px] scroll-mt-20 flex-col gap-11 px-6 py-16 md:pt-28 md:pb-[104px]"
    >
      <div className="flex max-w-[40rem] flex-col gap-3">
        <h2 id="plans-h" className="text-[clamp(1.75rem,3.6vw,3rem)] leading-[1.08] font-extrabold tracking-[-0.03em]">
          Pick a plan for your goal.
        </h2>
        <p className="text-[17px] text-ink-subtle">5, 10 or 20 weekdays. Lunch or dinner.</p>
      </div>
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(250px,100%),1fr))] border-t border-line">
        {PLANS.map((p) => (
          <li key={p.plan} className="flex flex-col gap-3.5 border-b border-line py-7 pr-7 md:pb-8">
            <h3 className="flex items-center gap-2.5 text-[22px] leading-[1.25] font-bold">
              <span aria-hidden="true" className={`h-2.5 w-2.5 flex-none rounded-full ${PLAN_STYLES[p.plan].dot}`} />
              {p.name}
            </h3>
            <p className="flex-1 text-[15px] text-ink-subtle">{p.blurb}</p>
            {p.plan === "everyday" && (
              <span className="text-[15px]">
                <strong className="font-display text-[26px] font-extrabold tracking-[-0.02em]">
                  {formatCurrency(fromPriceMinor)}
                </strong>{" "}
                <span className="text-ink-muted">/ meal, from</span>
              </span>
            )}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
        <Link href="/order" className={buttonClasses("primary", "lg")}>
          Start a plan
        </Link>
        <span className="text-[14.5px] text-ink-subtle">Cancel any time before your first delivery.</span>
      </div>
    </section>
  );
}
