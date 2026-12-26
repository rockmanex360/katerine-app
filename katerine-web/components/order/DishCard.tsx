import { Icon } from "@/components/ui/Icon";
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder";
import { Photo } from "@/components/ui/Photo";
import { cx } from "@/lib/cx";
import { formatCurrency } from "@/lib/format";

export const TONES = ["clay", "mist", "sand", "fog", "oat", "linen"] as const;

interface DishCardProps {
  name: string;
  priceMinor: number;
  src?: string | null;
  srcSet?: string | null;
  tone: (typeof TONES)[number];
  /** Shows the badge when 1 or more. */
  count: number;
  onAdd: () => void;
  disabled?: boolean;
  addLabel?: string;
  /** Shows a minus button next to the plus when count > 0. */
  onRemove?: () => void;
}

const roundBtn =
  "press flex h-7 w-7 items-center justify-center rounded-full border border-line bg-surface text-brand hover:border-line-hover disabled:opacity-50";

export function DishCard({ name, priceMinor, src, srcSet, tone, count, onAdd, disabled, addLabel, onRemove }: DishCardProps) {
  const shape = "aspect-[3/2] w-full rounded-[10px]";
  return (
    // The 2px border is always there (transparent when idle) so selecting never shifts the grid.
    <div
      className={cx(
        "flex flex-col gap-2 rounded-panel border-2 p-1.5",
        count > 0 ? "border-brand bg-surface" : "border-transparent",
      )}
    >
      <div className="relative">
        <Photo
          src={src}
          srcSet={srcSet}
          sizes="(min-width:1024px) 192px, 45vw"
          alt={name}
          imgClassName="scale-[1.15]"
          className={shape}
          fallback={<ImagePlaceholder tone={tone} className={cx(shape, "rounded-[10px]")} />}
        />
        {count > 0 && (
          <span className="absolute top-2.5 right-2.5 flex h-[26px] w-[26px] items-center justify-center rounded-full bg-brand text-[13px] font-bold text-white">
            {count}
          </span>
        )}
      </div>
      <p className="truncate px-1 text-[13.5px] font-semibold text-ink">{name}</p>
      <div className="flex h-7 items-center justify-between px-1">
        <span className="text-[13px] text-ink-muted">{formatCurrency(priceMinor)}</span>
        <div className="flex items-center gap-1.5">
          {count > 0 && onRemove && (
            <button
              type="button"
              onClick={onRemove}
              disabled={disabled}
              aria-label={`Remove ${name}`}
              title={`Remove ${name}`}
              className={roundBtn}
            >
              <Icon name="minus" size={14} />
            </button>
          )}
          <button
            type="button"
            onClick={onAdd}
            disabled={disabled}
            aria-label={addLabel ?? `Add ${name}`}
            className={roundBtn}
          >
            <Icon name="plus" size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
