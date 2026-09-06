import { create } from 'zustand';
import { z } from 'zod';

// ENV-02-T06: disposable UI preferences shared by the preview controls/table.
// No persistence, campaign entities, or authoritative game state belong here.
type PreviewPreferences = {
  compact: boolean;
  setCompact: (compact: boolean) => void;
};

export const usePreviewPreferences = create<PreviewPreferences>()((set) => ({
  compact: false,
  setCompact: (compact) => set({ compact })
}));

export const previewLabelSchema = z.object({
  label: z.string().trim().min(1, 'Enter a label.').max(40, 'Use 40 characters or fewer.')
});

export type PreviewLabel = z.infer<typeof previewLabelSchema>;

export type SampleRow = { id: string; label: string; value: number };

// Static synthetic examples, not a campaign snapshot.
export const sampleRows: SampleRow[] = [
  { id: 'alpha', label: 'Alpha', value: 30 },
  { id: 'bravo', label: 'Bravo', value: 10 },
  { id: 'charlie', label: 'Charlie', value: 20 }
];
