const STATUS_CHIP_STYLES: Record<string, { bg: string; text: string }> = {
  Confirmed: { bg: "#E5EFE1", text: "#3F5F37" },
  Upcoming: { bg: "#E5EFE1", text: "#3F5F37" },
  "In Progress": { bg: "#FBE6D4", text: "#8F5722" },
  "Pending Payment": { bg: "#FAEDCE", text: "#8F6A1D" },
  Completed: { bg: "#E3EAE6", text: "#4B655B" },
  Cancelled: { bg: "#ECEAE6", text: "#8A867E" },
  Delivered: { bg: "#ECEAE6", text: "#77736B" },
  Skipped: { bg: "#F5EFE6", text: "#A39C90" },
};

export function StatusChip({ label }: { label: string }) {
  const style = STATUS_CHIP_STYLES[label] ?? { bg: "#ECEAE6", text: "#77736B" };
  return (
    <span
      className="inline-block whitespace-nowrap rounded-pill px-[11px] py-[5px] text-[11.5px] font-bold tracking-[0.02em]"
      style={{ backgroundColor: style.bg, color: style.text }}
    >
      {label}
    </span>
  );
}
