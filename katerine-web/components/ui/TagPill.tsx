const TAG_STYLES: Record<string, string> = {
  Veg: "bg-green-chip text-green-deep",
  Spicy: "bg-amber-chip-bg text-amber-chip-text",
};

export function TagPill({ tag }: { tag: string }) {
  const style = TAG_STYLES[tag] ?? "bg-cream-tag text-neutral-text";
  return (
    <span className={`inline-block rounded-pill px-[10px] py-[4px] text-[11px] font-bold ${style}`}>
      {tag}
    </span>
  );
}
