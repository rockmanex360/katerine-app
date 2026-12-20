const TAG_STYLES: Record<string, string> = {
  Veg: "bg-plan-slimming-tint text-plan-slimming-text",
  Spicy: "bg-plan-protein-tint text-plan-protein-text",
};

export function TagPill({ tag }: { tag: string }) {
  const style = TAG_STYLES[tag] ?? "bg-surface-sunken text-ink-soft";
  return (
    <span className={`inline-block rounded-pill px-2.5 py-[3px] text-xs font-semibold ${style}`}>
      {tag}
    </span>
  );
}
