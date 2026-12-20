import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder";

export function Kitchen() {
  return (
    <section
      aria-labelledby="kitchen-h"
      className="mx-auto flex max-w-[1288px] flex-wrap-reverse items-center gap-x-16 gap-y-12 px-6 py-16 md:py-28"
    >
      <ImagePlaceholder tone="linen" className="aspect-[5/4] min-w-0 flex-[1_1_440px] !rounded-[28px]" />
      <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-6">
        <h2
          id="kitchen-h"
          className="text-[clamp(1.75rem,3.6vw,3rem)] leading-[1.08] font-extrabold tracking-[-0.03em]"
        >
          Cooked this morning, in a kitchen you can see.
        </h2>
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(200px,100%),1fr))] gap-x-8 gap-y-6">
          {["Cooked fresh, same day", "Sealed, labeled packaging"].map((t) => (
            <li key={t} className="border-t-2 border-brand pt-3.5 font-bold">
              {t}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
