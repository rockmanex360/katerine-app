import { LinkButton } from "@/components/ui/Button";
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder";
import { formatCurrency } from "@/lib/format";
import type { CompanyProfile } from "@/lib/types";

export function Hero({ profile }: { profile: CompanyProfile }) {
  return (
    <section className="grid grid-cols-1 items-center gap-16 px-8 pt-12 pb-20 lg:grid-cols-[1fr_500px] lg:pt-[72px]">
      <div className="flex flex-col gap-[22px]">
        <span className="w-fit rounded-pill bg-amber-badge-bg px-3 py-1.5 text-[11.5px] font-bold tracking-[0.06em] text-amber-badge-text uppercase">
          Corporate &amp; Personal Catering
        </span>
        <h1 className="text-[40px] leading-[1.08] font-extrabold tracking-[-0.03em] text-ink lg:text-[52px]">
          {profile.tagline}
        </h1>
        <p className="max-w-[46ch] text-[17.5px] leading-[1.65] text-ink-soft">
          {profile.description}
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <LinkButton href="/menu" size="hero">
            See Our Menu
          </LinkButton>
          <LinkButton href="/order" variant="secondary" size="hero">
            Try the schedule builder
          </LinkButton>
        </div>
        <p className="pt-1 text-[13px] text-ink-muted">
          Starting from{" "}
          <span className="text-xl font-extrabold text-ink">
            {formatCurrency(profile.pricing.startingFromMinor)}
          </span>{" "}
          {profile.pricing.note}
        </p>
      </div>

      <div className="relative">
        <ImagePlaceholder className="h-[320px] w-full rounded-[24px] lg:h-[440px] lg:w-[500px]" />
        {/* [put your image of hero — catering spread here] */}
        <div className="absolute bottom-7 left-6 flex items-center gap-3 rounded-xl bg-white px-[18px] py-3.5 shadow-floating">
          <span className="flex h-[38px] w-[38px] items-center justify-center rounded-md bg-green-soft text-green-text">
            ✓
          </span>
          <div>
            <p className="text-[13.5px] font-bold text-ink">Delivery scheduled</p>
            <p className="text-xs text-ink-muted">Mon–Fri · 11:00–11:45</p>
          </div>
        </div>
      </div>
    </section>
  );
}
