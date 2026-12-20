import { Card } from "@/components/ui/Card";
import type { CompanyProfile } from "@/lib/types";

export function Benefits({ benefits }: { benefits: CompanyProfile["benefits"] }) {
  return (
    <section className="px-8 py-6">
      <div className="grid grid-cols-1 gap-[22px] md:grid-cols-3">
        {benefits.map((benefit, i) => (
          <Card key={benefit.title} className="flex flex-col gap-3 px-7 py-[30px]">
            <span className="font-mono text-xs font-bold text-sage-deep">
              {String(i + 1).padStart(2, "0")}
            </span>
            <h3 className="text-[19px] font-bold text-ink">{benefit.title}</h3>
            <p className="text-[14.5px] leading-relaxed text-ink-soft">{benefit.text}</p>
          </Card>
        ))}
      </div>
    </section>
  );
}
