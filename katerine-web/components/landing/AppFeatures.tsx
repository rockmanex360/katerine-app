import { Icon, type IconName } from "@/components/ui/Icon";
import { SkipDemo, type DemoDay } from "./SkipDemo";

const FEATURES: { icon: IconName; text: string }[] = [
  { icon: "calendar", text: "See the week ahead" },
  { icon: "repeat", text: "Skip, swap or reschedule" },
  { icon: "pin", text: "Track your rider live" },
  { icon: "card", text: "Pay and renew in the app" },
];

export function AppFeatures({ days }: { days: DemoDay[] }) {
  return (
    <section id="app" aria-labelledby="app-h" className="scroll-mt-20 bg-brand-tint">
      <div className="mx-auto flex max-w-[1288px] flex-wrap items-center gap-x-[72px] gap-y-12 px-6 py-16 md:py-[104px]">
        <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-8">
          <h2
            id="app-h"
            className="text-[clamp(1.75rem,3.6vw,3rem)] leading-[1.08] font-extrabold tracking-[-0.03em] text-brand"
          >
            Everything you used to do on WhatsApp. Now one tap.
          </h2>
          <ul className="flex flex-col gap-4">
            {FEATURES.map((f) => (
              <li key={f.text} className="flex items-center gap-4">
                <span className="flex h-11 w-11 flex-none items-center justify-center rounded-[14px] bg-surface text-brand">
                  <Icon name={f.icon} size={22} />
                </span>
                <strong className="text-lg font-semibold">{f.text}</strong>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex min-w-0 flex-[1_1_380px] justify-center">
          <div className="box-content w-[320px] max-w-[calc(100%-22px)] rounded-[48px] bg-bezel p-[11px] shadow-[0_40px_80px_-30px_rgb(30_58_47/0.55)]">
            <SkipDemo days={days} />
          </div>
        </div>
      </div>
    </section>
  );
}
