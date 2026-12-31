import type { ReactNode } from "react";
import { Panel } from "@/components/ui/Card";

interface SummaryCardProps {
  title: string;
  rows: { label: string; value: string }[];
  total?: { label: string; value: string };
  /** CTA and anything under it. */
  children?: ReactNode;
}

export function SummaryCard({ title, rows, total, children }: SummaryCardProps) {
  return (
    <Panel className="flex w-full flex-col gap-3.5 p-5">
      <h2 className="text-[19px] leading-tight font-bold text-ink">{title}</h2>
      <dl className="flex flex-col gap-3.5">
        {rows.map((r) => (
          <div key={r.label} className="flex items-baseline justify-between gap-3 text-[13.5px]">
            <dt className="text-ink-muted">{r.label}</dt>
            <dd className="text-right font-semibold text-ink">{r.value}</dd>
          </div>
        ))}
      </dl>
      {total && (
        <>
          <div className="h-px bg-line" />
          <div className="flex items-baseline justify-between gap-3 font-bold text-ink">
            <span className="text-[15px]">{total.label}</span>
            <span className="text-base">{total.value}</span>
          </div>
        </>
      )}
      {children}
    </Panel>
  );
}
