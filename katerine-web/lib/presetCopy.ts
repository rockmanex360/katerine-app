// BatchPreset has no "note" field in the DB — this caption is presentational
// copy for the 4 known presets, not derived data.
export const PRESET_NOTES: Record<string, string> = {
  "5-Day Plan": "1 work week · Mon–Fri",
  "10-Day Plan": "2 work weeks",
  "20-Day Plan": "~1 month of lunches",
  "Bulk Event": "Single date · min 20 packs",
};

export function isBulkPreset(minPacksPerSlot: number): boolean {
  return minPacksPerSlot > 1;
}
