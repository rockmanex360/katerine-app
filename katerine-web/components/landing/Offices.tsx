import { buttonClasses } from "@/components/ui/Button";
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder";
import { Photo } from "@/components/ui/Photo";
import type { SitePhoto } from "@/lib/types";

const POINTS = ["Daily lunch boxes", "Meetings & parties", "Monthly invoice", "Up to 20% off"];

export function Offices({ photo }: { photo: SitePhoto | null }) {
  return (
    <section id="office" aria-labelledby="office-h" className="scroll-mt-20 bg-brand text-on-brand">
      <div className="mx-auto flex max-w-[1288px] flex-wrap items-center gap-x-16 gap-y-12 px-6 py-16 md:py-[104px]">
        <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-[26px]">
          <h2
            id="office-h"
            className="text-[clamp(1.75rem,3.6vw,3rem)] leading-[1.08] font-extrabold tracking-[-0.03em]"
          >
            From everyday team lunches to your biggest celebrations.
          </h2>
          <ul className="flex flex-wrap gap-2.5 text-[15px] font-medium">
            {POINTS.map((p) => (
              <li key={p} className="rounded-pill border border-on-brand/30 px-4 py-2.5">
                {p}
              </li>
            ))}
          </ul>
          <div>
            <a
              href="mailto:hello@katerine.id?subject=Office%20quote"
              className={buttonClasses("primary", "lg")}
            >
              Get an office quote
            </a>
          </div>
        </div>
        <Photo
          src={photo?.src}
          srcSet={photo?.srcSet}
          sizes="(max-width: 1023px) 100vw, 600px"
          alt="Colleagues sharing lunch around an office table"
          className="aspect-[4/3] min-w-0 flex-[1_1_440px] rounded-[28px]"
          fallback={<ImagePlaceholder tone="forest" className="aspect-[4/3] min-w-0 flex-[1_1_440px] !rounded-[28px]" />}
        />
      </div>
    </section>
  );
}
