import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder";
import { Photo } from "@/components/ui/Photo";
import { buttonClasses } from "@/components/ui/Button";
import { cuisineLabel, formatFromPrice, goalLabel } from "./data";
import type { WeeklyDinner } from "@/lib/landing";

interface HeroProps {
  fromPriceMinor: number;
  dinner: WeeklyDinner | null;
  dinnerDate: string;
}

const DOW_LONG = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function Hero({ fromPriceMinor, dinner, dinnerDate }: HeroProps) {
  const [y, m, d] = dinnerDate.split("-").map(Number);
  const dow = DOW_LONG[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  const dateText = `${dow}, ${d} ${MONTHS[m - 1]}`;
  const dish = dinner?.pick;
  const dishName = dish?.name ?? "Salmon Teriyaki Don";
  const dishMeta = dish
    ? [cuisineLabel(dish.cuisine), goalLabel(dish.planGoal)].filter(Boolean).join(" · ")
    : "Japanese · Prenatal";

  const checks = ["All dishes halal", `From ${formatFromPrice(fromPriceMinor)} per meal`, "Free delivery"];

  return (
    <section
      id="top"
      className="mx-auto flex max-w-[1288px] scroll-mt-20 flex-wrap items-center gap-x-16 gap-y-12 px-6 pt-12 pb-16 md:pt-[72px] md:pb-[104px]"
    >
      <div className="flex min-w-0 flex-[1.25_1_480px] flex-col gap-[26px]">
        <h1 className="font-display text-[clamp(2.125rem,4.6vw,4.125rem)] leading-[1.02] font-extrabold tracking-[-0.038em]">
          Dinner’s handled.
          <br />
          Every weekday.
        </h1>
        <p className="max-w-[28rem] text-lg leading-[1.5] text-pretty text-ink-subtle md:text-xl">
          A new chef-cooked dish every day. Skip, swap and track it all in one app.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/menu" className={buttonClasses("primary", "lg")}>
            See this week’s menu
          </Link>
          <a href="#app" className={buttonClasses("outline", "lg")}>
            How it works
          </a>
        </div>
        <ul className="mt-1.5 flex flex-wrap gap-x-[22px] gap-y-2.5 text-sm text-ink-subtle">
          {checks.map((c) => (
            <li key={c} className="flex items-center gap-2">
              <Icon name="check" size={18} className="text-brand" />
              {c}
            </li>
          ))}
        </ul>
      </div>

      <div className="relative box-content min-w-0 flex-[1_1_520px] sm:pb-14 sm:pl-14">
        {/* From sm up the phone covers the lower left, so zoom from the left to move the food clear of it. */}
        <Photo
          src={dish?.imageUrl}
          srcSet={dish?.imageSrcSet}
          sizes="(max-width: 639px) 120vw, 920px"
          alt={dishName}
          imgClassName="scale-[1.15] sm:origin-left sm:scale-150"
          priority
          className="aspect-[5/4] w-full rounded-[32px]"
          fallback={<ImagePlaceholder tone="linen" className="aspect-[5/4] w-full !rounded-[32px]" />}
        />
        <div className="relative -mt-24 box-content w-[286px] sm:absolute sm:bottom-0 sm:left-0 sm:m-0 max-w-[calc(100%-20px)] rounded-[44px] bg-bezel p-2.5 shadow-[0_30px_60px_-20px_rgb(22_24_23/0.45),0_10px_24px_-12px_rgb(22_24_23/0.3)]">
          <div className="flex flex-col gap-3.5 rounded-[35px] bg-canvas px-[18px] pt-[26px] pb-5">
            <div className="flex items-baseline justify-between">
              <span className="font-display text-[17px] font-bold">Tonight</span>
              <span className="text-xs text-ink-muted">{dateText}</span>
            </div>
            <div className="flex items-center gap-3 rounded-card border border-line bg-surface p-3">
              <span className="flex h-[52px] w-[52px] flex-none items-center justify-center rounded-[14px] bg-cta-tint text-cta-hover">
                <Icon name="bowl" size={26} strokeWidth={1.8} />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm leading-[1.3] font-semibold">{dishName}</span>
                <span className="truncate text-xs text-ink-muted">{dishMeta}</span>
              </span>
            </div>
            <div className="flex flex-col gap-[9px]">
              <div className="flex justify-between text-[12.5px]">
                <span className="font-semibold text-brand">On the way</span>
                <span className="text-ink-muted">Arrives 17:20</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-pill bg-line">
                <div className="h-full w-[68%] rounded-pill bg-brand" />
              </div>
              <div className="flex justify-between text-[11px] text-ink-muted">
                <span>Cooked</span>
                <span>Picked up</span>
                <span>Delivered</span>
              </div>
            </div>
            <div className="flex gap-2 text-[12.5px] font-semibold">
              <span className="flex-1 rounded-control border border-line bg-surface py-2.5 text-center">
                Swap meal
              </span>
              <span className="flex-1 rounded-control bg-brand py-2.5 text-center text-canvas">Track rider</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
