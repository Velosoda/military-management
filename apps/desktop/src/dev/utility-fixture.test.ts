import { describe, expect, it } from 'vitest';
import { previewLabelSchema } from './utility-fixture';

describe('ENV-02-T06 typed form validation', () => {
  it('rejects whitespace-only labels and reports the label field', () => {
    const result = previewLabelSchema.safeParse({ label: '   ' });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0].path).toEqual(['label']);
  });

  it('trims accepted labels and enforces the normalized length limit', () => {
    expect(previewLabelSchema.parse({ label: '  Alpha  ' })).toEqual({ label: 'Alpha' });
    expect(previewLabelSchema.safeParse({ label: 'a'.repeat(40) }).success).toBe(true);
    expect(previewLabelSchema.safeParse({ label: 'a'.repeat(41) }).success).toBe(false);
  });
});
