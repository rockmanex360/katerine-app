"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getAddons } from "@/lib/api/addons";
import { getMenu } from "@/lib/api/menu";
import { useApi } from "@/lib/useApi";
import { formatCurrency } from "@/lib/format";
import { estimate } from "@/lib/pricing";
import { useAuthStore } from "@/store/authStore";
import { useOrderStore } from "@/store/orderStore";
import { DishCard, TONES } from "@/components/order/DishCard";
import { SummaryCard } from "@/components/order/SummaryCard";
import { Button } from "@/components/ui/Button";
import { PageError, PageLoading } from "@/components/ui/PageState";
import { SegmentedControl } from "@/components/ui/SegmentedControl";

export default function AddOnsPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const next = user ? "/order/delivery" : "/order/account";
  const draft = useOrderStore();
  const { people, addons: picked, toggleAddon, clearAddons } = draft;
  const { data: addons, loading: l1, error: e1 } = useApi(getAddons);
  const { data: mains, loading: l2, error: e2 } = useApi(() => getMenu("MAIN"));
  const [personId, setPersonId] = useState<string | null>(null);

  if (l1 || l2) return <PageLoading />;
  if (e1 || e2 || !addons || !mains) return <PageError message="Couldn't load add-ons. Try refreshing." />;

  const person = people.find((p) => p.id === personId) ?? people[0];
  const mine = picked[person.id] ?? [];
  const available = addons.filter((a) => a.isAvailable);
  const est = estimate(
    draft,
    draft.discountPercent,
    new Map(mains.map((m) => [m.id, m])),
    new Map(addons.map((a) => [a.id, a])),
  );

  const grid = (title: string, list: typeof available) =>
    list.length > 0 && (
      <section className="flex flex-col gap-3.5">
        <h2 className="text-[19px] leading-tight font-bold text-ink">{title}</h2>
        <div className="grid grid-cols-2 gap-x-4 gap-y-[18px] md:grid-cols-3 xl:grid-cols-4">
          {list.map((a, i) => (
            <DishCard
              key={a.id}
              name={a.name}
              priceMinor={a.priceMinor}
              tone={TONES[i % TONES.length]}
              count={mine.includes(a.id) ? 1 : 0}
              onAdd={() => {
                if (!mine.includes(a.id)) toggleAddon(person.id, a.id);
              }}
              onRemove={mine.includes(a.id) ? () => toggleAddon(person.id, a.id) : undefined}
              addLabel={`Add ${a.name}`}
            />
          ))}
        </div>
      </section>
    );

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-ink">Add drinks or sides</h1>
        <p className="text-[15px] text-ink-muted">Added to every delivery day. You can skip this.</p>
      </div>
      <div className="grid gap-7 lg:grid-cols-[1fr_298px]">
        <div className="flex min-w-0 flex-col gap-4">
          <SegmentedControl
            label="Who is it for"
            options={people.map((p) => ({ value: p.id, label: p.label }))}
            value={person.id}
            onChange={setPersonId}
            className="self-start overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          />
          {grid("Drinks", available.filter((a) => a.category === "DRINK"))}
          {grid("Sides", available.filter((a) => a.category !== "DRINK"))}
        </div>
        <SummaryCard
          title="Your plan"
          rows={[
            { label: `${est.mealCount} meals`, value: formatCurrency(est.mealsMinor) },
            { label: "Add-ons", value: formatCurrency(est.addonsMinor) },
          ]}
          total={{ label: "Subtotal", value: formatCurrency(est.subtotalMinor) }}
        >
          <Button className="w-full" onClick={() => router.push(next)}>
            Continue
          </Button>
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => {
              clearAddons();
              router.push(next);
            }}
          >
            Skip add-ons
          </Button>
        </SummaryCard>
      </div>
    </>
  );
}
