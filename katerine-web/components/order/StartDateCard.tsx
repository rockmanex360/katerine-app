import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { formatLeadTime } from "@/lib/format";

interface StartDateCardProps {
  value: string | null;
  minDate: string;
  leadTimeDays: number;
  onChange: (date: string) => void;
}

export function StartDateCard({ value, minDate, leadTimeDays, onChange }: StartDateCardProps) {
  return (
    <Card className="flex flex-wrap items-center gap-4 px-5 py-4">
      <div className="flex items-center gap-3">
        <Label>Start date</Label>
        <input
          type="date"
          value={value ?? ""}
          min={minDate}
          onChange={(e) => e.target.value && onChange(e.target.value)}
          className="rounded-field bg-surface-sunken px-3 py-2 text-[13.5px] font-semibold text-ink"
        />
      </div>
      <p className="text-xs text-ink-muted">
        First delivery: {formatLeadTime(leadTimeDays)} ahead or later. Weekend starts move to Monday.
      </p>
    </Card>
  );
}
