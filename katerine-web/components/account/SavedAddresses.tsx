"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { TextInput } from "@/components/ui/TextInput";
import { createAddress, deleteAddress } from "@/lib/api/addresses";
import type { Address } from "@/lib/types";

export const DEFAULT_CITY = "Jakarta Selatan";
export const DEFAULT_POSTAL_CODE = "12730";
export const DEFAULT_LAT = -6.2607;
export const DEFAULT_LNG = 106.8133;

interface SavedAddressesProps {
  addresses: Address[];
  onChange: () => void;
}

export function SavedAddresses({ addresses, onChange }: SavedAddressesProps) {
  const [draft, setDraft] = useState("");
  const [adding, setAdding] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd() {
    if (!draft.trim()) return;
    setAdding(true);
    setError(null);
    // The quick-add row is a single free-text field ("Label — line1"),
    // not a full address form — city/postal/lat/lng default to the Jakarta
    // kitchen area. Swap in a real multi-field form if precise geocoding matters.
    const [label, ...rest] = draft.split(" — ");
    const line1 = rest.join(" — ").trim() || label.trim();
    try {
      await createAddress({
        label: rest.length > 0 ? label.trim() : "Address",
        line1,
        city: DEFAULT_CITY,
        postalCode: DEFAULT_POSTAL_CODE,
        lat: DEFAULT_LAT,
        lng: DEFAULT_LNG,
      });
      setDraft("");
      onChange();
    } catch {
      setError("Couldn't add that address. Try again.");
    } finally {
      setAdding(false);
    }
  }

  async function handleRemove(id: string) {
    setRemovingId(id);
    try {
      await deleteAddress(id);
      onChange();
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <Card className="flex flex-col gap-4 px-[26px] py-6">
      <h2 className="text-base font-extrabold text-ink">Saved addresses</h2>

      <div className="flex flex-col gap-2">
        {addresses.map((addr) => (
          <div
            key={addr.id}
            className="flex items-center justify-between gap-3 rounded-control bg-surface-sunken px-3.5 py-[11px]"
          >
            <span className="min-w-0 flex-1 text-[13.5px] font-semibold text-ink">
              {addr.label} — {addr.line1}
            </span>
            <button
              type="button"
              onClick={() => handleRemove(addr.id)}
              disabled={removingId === addr.id}
              className="shrink-0 text-xs text-ink-muted hover:text-danger"
            >
              Remove
            </button>
          </div>
        ))}
        {addresses.length === 0 && <p className="text-[13px] text-ink-muted">No saved addresses yet.</p>}
      </div>

      <div className="flex gap-2">
        <TextInput
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add address — e.g. Warehouse — Jl. Raya Bogor Km 26"
          className="flex-1"
        />
        <Button type="button" onClick={handleAdd} disabled={adding}>
          Add
        </Button>
      </div>
      {error && <p className="text-[11.5px] font-semibold text-danger">{error}</p>}
    </Card>
  );
}
