import type { Metadata } from "next";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { Hero } from "@/components/landing/Hero";
import { DishStrip } from "@/components/landing/DishStrip";
import { ThisWeek } from "@/components/landing/ThisWeek";
import { AppFeatures } from "@/components/landing/AppFeatures";
import { Plans } from "@/components/landing/Plans";
import { Offices } from "@/components/landing/Offices";
import { Kitchen } from "@/components/landing/Kitchen";
import { Faq } from "@/components/landing/Faq";
import { FinalCta } from "@/components/landing/FinalCta";
import { LandingFooter } from "@/components/landing/LandingFooter";
import type { DemoDay } from "@/components/landing/SkipDemo";
import { FALLBACK_WEEK } from "@/components/landing/data";
import { addDays, dateChipParts } from "@/lib/format";
import { currentWeekStart, getFromPriceMinor, getSitePhotos, getWeeklyDinners, jakartaToday, nextDinnerDate } from "@/lib/landing";

// Rendered per request so the dates are always this week's; the API fetches are cached for a minute.
export const dynamic = "force-dynamic";

const DESCRIPTION =
  "A new chef-cooked dish every weekday, delivered to your home or office in South Jakarta. Skip, swap and track it all in one app.";

export const metadata: Metadata = {
  title: { absolute: "Katerine: weekday meals, on your schedule" },
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: "Katerine",
    title: "Katerine: weekday meals, on your schedule",
    description: DESCRIPTION,
    locale: "en_ID",
  },
  twitter: {
    card: "summary",
    title: "Katerine: weekday meals, on your schedule",
    description: DESCRIPTION,
  },
};

function demoDay(date: string, dish: string): DemoDay {
  const chip = dateChipParts(date);
  return { date, dow: chip.dow, day: chip.day, dish };
}

export default async function Home() {
  const [dinners, fromPriceMinor, photos] = await Promise.all([
    getWeeklyDinners(),
    getFromPriceMinor(),
    getSitePhotos(),
  ]);

  const demoDays =
    dinners.length > 0
      ? dinners.slice(0, 5).map((d) => demoDay(d.date, d.pick.name))
      : FALLBACK_WEEK.map((dish, i) => demoDay(addDays(currentWeekStart(), i), dish));

  const dinnerDate = nextDinnerDate(jakartaToday());
  const tonight = dinners.find((d) => d.date === dinnerDate) ?? null;

  return (
    <>
      <LandingHeader showWeek={dinners.length > 0} />
      <main>
        <Hero fromPriceMinor={fromPriceMinor} dinner={tonight} dinnerDate={dinnerDate} />
        <DishStrip />
        {dinners.length > 0 && <ThisWeek dinners={dinners} />}
        <AppFeatures days={demoDays} />
        <Plans fromPriceMinor={fromPriceMinor} />
        <Offices photo={photos.officeLunch} />
        <Kitchen photo={photos.kitchen} />
        <Faq />
        <FinalCta />
      </main>
      <LandingFooter />
    </>
  );
}
