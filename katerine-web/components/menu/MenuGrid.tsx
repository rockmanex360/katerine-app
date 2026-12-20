import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder";
import { TagPill } from "@/components/ui/TagPill";
import { formatCurrency } from "@/lib/format";
import type { MenuItem } from "@/lib/types";

export function MenuGrid({ items }: { items: MenuItem[] }) {
  if (items.length === 0) {
    return <p className="py-10 text-center text-sm text-ink-muted">No items in this category yet.</p>;
  }

  return (
    <div className="grid grid-cols-1 gap-[22px] sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <div key={item.id} className="overflow-hidden rounded-xl bg-white shadow-card">
          <ImagePlaceholder className="h-[168px] w-full" />
          {/* [put your image of this menu item here] */}
          <div className="flex flex-col gap-2.5 px-5 pt-[18px] pb-5">
            <div className="flex items-start justify-between gap-2">
              <span className="text-[15.5px] font-bold text-ink">{item.name}</span>
              <span className="text-right text-[14.5px] font-extrabold whitespace-nowrap text-ink">
                {formatCurrency(item.priceMinor)}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {item.tags.map((tag) => (
                <TagPill key={tag} tag={tag} />
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
