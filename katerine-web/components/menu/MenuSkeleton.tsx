import { GRID_CLASSES } from "@/components/menu/MenuGrid";

function Block({ className, width }: { className: string; width?: number }) {
  return <div className={`bg-surface-sunken ${className}`} style={width ? { width } : undefined} />;
}

/** Same geometry as the loaded menu: tabs, two chip rows and a first page of cards. */
export function MenuSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading the menu" className="flex flex-col gap-7">
      <div className="flex flex-col gap-3">
        <Block className="h-[46px] w-[298px] max-w-full rounded-control" />
        <div className="flex gap-2 overflow-hidden">
          {[110, 100, 84, 92, 86].map((w, i) => (
            <Block key={i} className="h-9 shrink-0 rounded-pill" width={w} />
          ))}
        </div>
        <div className="flex gap-2 overflow-hidden">
          {[122, 100, 92, 94].map((w, i) => (
            <Block key={i} className="h-9 shrink-0 rounded-pill" width={w} />
          ))}
        </div>
      </div>
      <div className={GRID_CLASSES}>
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} className="flex flex-col gap-3 max-sm:gap-2.5">
            <Block className="aspect-[4/3] w-full rounded-card max-sm:rounded-control" />
            <Block className="h-[22px] w-3/4 rounded-field" />
            <Block className="h-[22px] w-1/2 rounded-pill" />
          </div>
        ))}
      </div>
    </div>
  );
}
