"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getMenu } from "@/lib/api/menu";
import { useApi } from "@/lib/useApi";
import { formatCurrency, formatDayMonth, formatDayShort, formatWeekday } from "@/lib/format";
import { allTracksFull, effectivePicks, mirrorSource, remaining, trackTotal, tracks } from "@/lib/pricing";
import { useOrderStore } from "@/store/orderStore";
import { DishCard, TONES } from "@/components/order/DishCard";
import { SummaryCard } from "@/components/order/SummaryCard";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { PageError, PageLoading } from "@/components/ui/PageState";
import { PillTab } from "@/components/ui/PillTab";
import { SegmentedControl } from "@/components/ui/SegmentedControl";

// Chip label -> the menu tag it filters on.
const CHIPS = [
  { label: "All", tag: null },
  { label: "Chicken", tag: "Chicken" },
  { label: "Beef", tag: "Beef" },
  { label: "Seafood", tag: "Seafood" },
  { label: "Vegetarian", tag: "Veg" },
  { label: "Salad", tag: "Salad" },
];

export default function MealsPage() {
  const router = useRouter();
  const draft = useOrderStore();
  const { people, dates, picks, addPick, clearPick, fillRandom, setSameAsFirst } = draft;
  const { data: mains, loading, error } = useApi(() => getMenu("MAIN"));
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [chip, setChip] = useState<string | null>(null);

  if (loading) return <PageLoading />;
  if (error || !mains) return <PageError message="Couldn't load the menu. Try refreshing." />;

  const menuById = new Map(mains.map((m) => [m.id, m]));
  const all = tracks(people);
  const active = all.find((t) => t.key === activeKey) ?? all[0];
  const mirrored = mirrorSource(draft, active) !== null;
  const canMirror = active.person.id !== people[0].id && people[0].periods.includes(active.period);
  const noun = active.period === "DINNER" ? "dinners" : "lunches";
  const left = remaining(draft);
  const next = allTracksFull(draft) ? (
    <Button className="w-full" onClick={() => router.push("/order/add-ons")}>
      Next: add-ons
    </Button>
  ) : (
    <Button variant="secondary" className="w-full" disabled>
      Pick {left} more
    </Button>
  );

  const shown = effectivePicks(draft, active);
  const filled = shown.filter(Boolean).length;
  const needle = query.trim().toLowerCase();
  const visible = mains.filter(
    (m) => (!chip || m.tags.includes(chip)) && (!needle || m.name.toLowerCase().includes(needle)),
  );

  const tabs = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <SegmentedControl
        label="Who is picking"
        options={all.map((t) => ({ value: t.key, label: t.label }))}
        value={active.key}
        onChange={setActiveKey}
        className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      />
      {canMirror && (
        <div className="flex items-center gap-2.5">
          <span id="same-as-first" className="text-[13.5px] font-semibold text-ink">
            Same as Person 1
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={mirrored}
            aria-labelledby="same-as-first"
            onClick={() => setSameAsFirst(active.key, !mirrored)}
            className={`press flex h-6 w-[42px] items-center rounded-pill p-0.5 ${mirrored ? "justify-end bg-brand" : "justify-start bg-line-strong"}`}
          >
            <span className="h-5 w-5 rounded-full bg-white" />
          </button>
        </div>
      )}
    </div>
  );

  if (mirrored) {
    const same = all.filter((t) => t.period === active.period);
    return (
      <>
        <div className="flex flex-col gap-1.5">
          <h1 className="text-ink">
            {active.person.label}’s {noun}
          </h1>
          <p className="text-[15px] text-ink-muted">Turn the switch off to pick different meals.</p>
        </div>
        <div className="grid gap-7 lg:grid-cols-[1fr_298px]">
          <div className="flex flex-col gap-4">
            {tabs}
            <Panel className="flex flex-col p-5">
              {dates.map((date, i) => {
                const item = shown[i] ? menuById.get(shown[i]) : undefined;
                return (
                  <div
                    key={date}
                    className="flex items-center gap-4 border-b border-line py-3.5 last:border-b-0"
                  >
                    <span className="w-[90px] shrink-0 text-[13px] font-bold text-brand">{formatDayMonth(date)}</span>
                    <span className="min-w-0 flex-1 text-sm font-semibold text-ink">{item?.name ?? "Pick a meal"}</span>
                    {item && <span className="text-sm text-ink-muted">{formatCurrency(item.priceMinor)}</span>}
                  </div>
                );
              })}
            </Panel>
          </div>
          <SummaryCard
            title={`${filled} of ${dates.length} meals`}
            rows={same.map((t) => ({ label: t.person.label, value: formatCurrency(trackTotal(draft, t, menuById)) }))}
            total={{
              label: "Meals",
              value: formatCurrency(same.reduce((n, t) => n + trackTotal(draft, t, menuById), 0)),
            }}
          >
            {next}
          </SummaryCard>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-ink">
          Pick {dates.length} {noun}
        </h1>
        <p className="text-[15px] text-ink-muted">
          Your first pick goes to {formatWeekday(dates[0])}. Pick a dish twice if you like.
        </p>
      </div>
      <div className="grid gap-7 lg:grid-cols-[1fr_298px]">
        <div className="flex min-w-0 flex-col gap-4">
          {tabs}
          <div className="flex flex-wrap gap-3">
            <label className="flex min-h-[43px] min-w-[200px] flex-1 items-center gap-2.5 rounded-pill border border-line bg-surface px-3.5 text-ink-muted">
              <Icon name="search" size={16} />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${mains.length} mains`}
                aria-label={`Search ${mains.length} mains`}
                className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted"
              />
            </label>
            <Button variant="secondary" onClick={() => fillRandom(active.key, visible.map((m) => m.id))}>
              Choose for me
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {CHIPS.map((c) => (
              <PillTab key={c.label} active={chip === c.tag} onClick={() => setChip(c.tag)} className="min-h-[34px] py-2">
                {c.label}
              </PillTab>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-[18px] md:grid-cols-3 xl:grid-cols-4">
            {visible.map((m) => {
              const own = picks[active.key] ?? [];
              return (
                <DishCard
                  key={m.id}
                  name={m.name}
                  priceMinor={m.priceMinor}
                  src={m.imageUrl}
                  srcSet={m.imageSrcSet}
                  tone={TONES[mains.indexOf(m) % TONES.length]}
                  count={own.filter((id) => id === m.id).length}
                  onAdd={() => addPick(active.key, m.id)}
                  disabled={!shown.includes(null)}
                />
              );
            })}
          </div>
          {visible.length === 0 && <p className="text-sm text-ink-muted">No meals match.</p>}
        </div>

        <div className="flex flex-col gap-3.5">
          <Panel className="flex flex-col gap-2.5 p-5">
            <h2 className="text-[19px] leading-tight font-bold text-ink">
              {filled} of {dates.length} meals
            </h2>
            {dates.map((date, i) => {
              const item = shown[i] ? menuById.get(shown[i]) : undefined;
              return item ? (
                <div key={date} className="flex items-center gap-2.5 rounded-field bg-brand-tint px-2.5 py-[9px]">
                  <span className="w-11 shrink-0 text-xs font-bold text-brand">{formatDayShort(date)}</span>
                  <span className="min-w-0 flex-1 truncate text-[12.5px] font-semibold text-ink">{item.name}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${item.name} on ${formatDayShort(date)}`}
                    onClick={() => clearPick(active.key, i)}
                    className="text-ink-muted hover:text-ink"
                  >
                    <Icon name="close" size={12} />
                  </button>
                </div>
              ) : (
                <div key={date} className="flex items-center gap-2.5 rounded-field border border-line px-2.5 py-[9px]">
                  <span className="w-11 shrink-0 text-xs font-bold text-brand">{formatDayShort(date)}</span>
                  <span className="text-[12.5px] text-ink-muted">Pick a meal</span>
                </div>
              );
            })}
            <div className="h-px bg-line" />
            <div className="flex items-baseline justify-between gap-3 font-bold text-ink">
              <span className="text-[15px]">Meals</span>
              <span className="text-base">{formatCurrency(trackTotal(draft, active, menuById))}</span>
            </div>
          </Panel>
          {next}
        </div>
      </div>
    </>
  );
}
