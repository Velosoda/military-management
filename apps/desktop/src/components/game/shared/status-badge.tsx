import { cn } from '../../../lib/utils';

export type StatusTone = 'neutral' | 'success' | 'warning' | 'danger';

const tones: Record<StatusTone, string> = {
  neutral: 'border-border bg-panel-raised text-foreground',
  success: 'border-success/30 bg-success/10 text-success',
  warning: 'border-warning/30 bg-warning/10 text-warning',
  danger: 'border-danger/30 bg-danger/10 text-danger'
};

// The caller supplies meaning; this component never infers domain status.
export function StatusBadge({ label, tone = 'neutral' }: { label: string; tone?: StatusTone }) {
  return (
    <span className={cn('inline-flex rounded-md border px-2 py-1 text-xs', tones[tone])}>
      {label}
    </span>
  );
}
