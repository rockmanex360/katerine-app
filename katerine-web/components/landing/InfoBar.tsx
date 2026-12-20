import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { LinkButton } from "@/components/ui/Button";
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder";
import { formatLeadTime, formatOperatingDays } from "@/lib/format";
import type { CompanyProfile } from "@/lib/types";

export function InfoBar({ profile }: { profile: CompanyProfile }) {
  const { address, contact } = profile;
  const waHref = `https://wa.me/${contact.whatsapp}`;

  return (
    <section className="px-8 py-6">
      <Card className="grid grid-cols-1 items-center gap-8 px-8 py-9 lg:grid-cols-[280px_1fr_1fr_1fr] lg:gap-9 lg:px-11 lg:py-10">
        <div>
          <ImagePlaceholder className="h-[160px] w-full rounded-card" />
          {/* [put your image of map — kitchen location here] */}
        </div>

        <div className="flex flex-col gap-2">
          <Label>Kitchen &amp; office</Label>
          <p className="text-[14.5px] font-bold text-ink">
            {address.line1} / {address.city} {address.postalCode}
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <Label>Delivery hours</Label>
          <p className="text-[14.5px] font-bold text-ink">
            {formatOperatingDays(profile.operatingDays)} / 11:00–13:00 WIB
          </p>
          <p className="text-xs text-ink-muted">
            Order at least {formatLeadTime(profile.leadTimeHours)} ahead
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          <Label>Talk to us</Label>
          <LinkButton href={waHref} size="header" className="w-fit">
            WhatsApp us
          </LinkButton>
          <p className="text-[12.5px] text-ink-muted">
            {contact.email} · {contact.phone}
          </p>
        </div>
      </Card>
    </section>
  );
}
