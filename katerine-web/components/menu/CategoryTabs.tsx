import { SegmentedControl } from "@/components/ui/SegmentedControl";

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
  return <SegmentedControl label="Menu section" options={CATEGORIES} value={value} onChange={onChange} className="self-start" />;
}
