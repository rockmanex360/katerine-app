import { PillTab } from "@/components/ui/PillTab";

const CATEGORIES = [
  { value: "MAIN", label: "Main" },
  { value: "SIDE", label: "Side" },
  { value: "DRINK", label: "Drink" },
];

export function CategoryTabs({
  value,
  onChange,
}: {
  value: string;
  onChange: (category: string) => void;
}) {
  return (
    <div className="flex gap-2">
      {CATEGORIES.map((c) => (
        <PillTab key={c.value} active={value === c.value} onClick={() => onChange(c.value)}>
          {c.label}
        </PillTab>
      ))}
    </div>
  );
}
