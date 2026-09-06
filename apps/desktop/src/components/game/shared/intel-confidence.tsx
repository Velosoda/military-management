import { cn } from '../../../lib/utils';

export type IntelAssessment = {
  confidence: 'unknown' | 'reported' | 'confirmed';
  asOf: string | null;
};

const labels = { unknown: 'Unknown', reported: 'Reported', confirmed: 'Confirmed' } as const;

export function IntelConfidence({ confidence, asOf }: IntelAssessment) {
  return (
    <span className="flex flex-col gap-1">
      <span
        className={cn(
          'text-xs',
          confidence === 'confirmed' ? 'text-intel-confirmed' : 'text-intel-unknown'
        )}
      >
        {labels[confidence]}
      </span>
      <span className="text-xs text-muted">{asOf ? `As of ${asOf}` : 'Update time unknown'}</span>
    </span>
  );
}
