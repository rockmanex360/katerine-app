import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";

export function FinalCta() {
  return (
    <section aria-labelledby="cta-h" className="px-6 pb-16 md:pb-24">
      <div className="mx-auto flex max-w-[1304px] flex-col items-center gap-[22px] rounded-[36px] bg-cta-tint px-8 py-16 text-center md:py-[88px]">
        <h2
          id="cta-h"
          className="max-w-[16ch] text-[clamp(2rem,4.4vw,3.75rem)] leading-[1.04] font-extrabold tracking-[-0.035em]"
        >
          Come home to dinner, not a decision.
        </h2>
        <Link href="/order" className={buttonClasses("primary", "xl")}>
          Start a plan
        </Link>
      </div>
    </section>
  );
}
