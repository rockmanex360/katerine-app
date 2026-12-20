import { LinkButton } from "@/components/ui/Button";

export function FinalCta() {
  return (
    <section className="flex flex-col items-center gap-[18px] px-8 py-20 text-center">
      <h2 className="text-[32px] font-extrabold text-ink">This week&apos;s menu is ready.</h2>
      <p className="text-[15.5px] text-ink-soft">
        Six mains, rotating weekly. Halal-certified kitchen.
      </p>
      <LinkButton href="/menu" size="hero">
        See Our Menu
      </LinkButton>
    </section>
  );
}
