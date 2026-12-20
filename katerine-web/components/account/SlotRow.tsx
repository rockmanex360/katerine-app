"use client";

import { useState } from "react";
import { StatusChip } from "@/components/ui/StatusChip";
import { AddonPill } from "@/components/ui/AddonPill";
import { Button } from "@/components/ui/Button";
import { formatCurrency, formatMonoDate } from "@/lib/format";
import { slotIsEditable, slotMealSummary, slotStatusLabel } from "@/lib/orderSummary";
import { cx } from "@/lib/cx";
import type { Addon, CreateSelectionRequest, DeliverySlot, MenuItem, Order } from "@/lib/types";

interface SlotRowProps {
  order: Order;
  slot: DeliverySlot;
  mains: MenuItem[];
  addons: Addon[];
  leadTimeHours: number;
  operatingDays: string[];
  onSkipToggle: (slotId: string, isSkipped: boolean) => Promise<void>;
  onSaveEdit: (slotId: string, mealSelections: CreateSelectionRequest[]) => Promise<void>;
}

function toDraft(slot: DeliverySlot): CreateSelectionRequest[] {
  return slot.mealSelections.map((m) => ({
    personLabel: m.personLabel ?? undefined,
    quantity: m.quantity,
    menuItemId: m.menuItemId,
    addonIds: m.addons.map((a) => a.addonId),
  }));
}

export function SlotRow({
  order,
  slot,
  mains,
  addons,
  leadTimeHours,
  operatingDays,
  onSkipToggle,
  onSaveEdit,
}: SlotRowProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<CreateSelectionRequest[]>(() => toDraft(slot));
  const [saving, setSaving] = useState(false);

  const editable = slotIsEditable(order, slot, leadTimeHours, operatingDays);
  const status = slotStatusLabel(order, slot);
  const dimmed = status === "Delivered" || status === "Skipped" || status === "Cancelled";
  const menuById = new Map(mains.map((m) => [m.id, m]));

  function startEdit() {
    setDraft(toDraft(slot));
    setEditing(true);
  }

  async function handleSave() {
    setSaving(true);
    try {
      await onSaveEdit(slot.id, draft);
      setEditing(false);
    } catch {
      // error surfaced by the parent
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <div className="flex flex-col gap-3 border-b border-line py-3.5">
        <div className="flex items-center gap-3">
          <span className="w-[92px] shrink-0 font-mono text-xs text-ink-muted">
            {formatMonoDate(slot.deliveryDate)}
          </span>
          <span className="text-[13px] font-semibold text-ink-muted">Editing this delivery</span>
        </div>
        <div className="flex flex-col gap-2">
          {draft.map((sel, i) => (
            <div key={i} className="flex flex-col gap-2 rounded-control bg-surface-sunken px-3 py-2.5">
              <select
                value={sel.menuItemId}
                onChange={(e) =>
                  setDraft((d) => d.map((s, j) => (j === i ? { ...s, menuItemId: e.target.value } : s)))
                }
                className="rounded-segment border border-line bg-surface px-2 py-1.5 text-[12.5px] font-semibold text-ink"
              >
                {mains.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} · {formatCurrency(m.priceMinor)}
                  </option>
                ))}
              </select>
              <div className="flex flex-wrap gap-1.5">
                {addons.map((addon) => (
                  <AddonPill
                    key={addon.id}
                    checked={sel.addonIds.includes(addon.id)}
                    label={addon.name}
                    priceMinor={addon.priceMinor}
                    onChange={() =>
                      setDraft((d) =>
                        d.map((s, j) =>
                          j === i
                            ? {
                                ...s,
                                addonIds: s.addonIds.includes(addon.id)
                                  ? s.addonIds.filter((id) => id !== addon.id)
                                  : [...s.addonIds, addon.id],
                              }
                            : s,
                        ),
                      )
                    }
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <Button size="md" onClick={handleSave} disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
          <Button size="md" variant="secondary" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cx(
        "flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line py-3.5",
        dimmed && "opacity-60",
      )}
    >
      <span className="w-[92px] shrink-0 font-mono text-xs text-ink-muted">
        {formatMonoDate(slot.deliveryDate)}
      </span>
      <span className="min-w-[100px] flex-1 text-sm font-semibold text-ink">
        {slotMealSummary(slot, menuById)}
      </span>
      <StatusChip label={status} />
      {editable && !slot.isSkipped && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={startEdit}
            className="rounded-pill border border-line-strong px-3 py-1.5 text-[11.5px] font-semibold text-ink hover:border-brand"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => onSkipToggle(slot.id, true)}
            className="rounded-pill border border-line-strong px-3 py-1.5 text-[11.5px] font-semibold text-ink hover:border-danger hover:text-danger"
          >
            Skip
          </button>
        </div>
      )}
      {editable && slot.isSkipped && (
        <button
          type="button"
          onClick={() => onSkipToggle(slot.id, false)}
          className="rounded-pill border border-brand px-3 py-1.5 text-[11.5px] font-semibold text-brand hover:bg-brand-tint"
        >
          Restore
        </button>
      )}
    </div>
  );
}
