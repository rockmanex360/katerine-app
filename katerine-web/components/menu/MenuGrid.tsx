import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder";
import { TagPill } from "@/components/ui/TagPill";
import { formatCurrency } from "@/lib/format";
import type { MenuItem } from "@/lib/types";

const TONES = ["clay", "mist", "sand", "fog", "oat", "linen"] as const;

export function MenuGrid({ items }: { items: MenuItem[] }) {
  if (items.length === 0) {
    return <p className="py-10 text-center text-sm text-ink-muted">No items in this category yet.</p>;
  }

  return (
    <div className="grid grid-cols-1 gap-x-[22px] gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item, i) => (
        <article key={item.id} className="flex flex-col gap-3">
          <ImagePlaceholder className="aspect-[4/3] w-full" caption={item.name} tone={TONES[i % TONES.length]} />
          {/* [put your image of this menu item here] */}
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-sans text-base leading-[1.35] font-semibold text-ink">{item.name}</h2>
            <span className="tabular-nums font-semibold whitespace-nowrap text-ink">{formatCurrency(item.priceMinor)}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {item.tags.map((tag) => (
              <TagPill key={tag} tag={tag} />
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}
