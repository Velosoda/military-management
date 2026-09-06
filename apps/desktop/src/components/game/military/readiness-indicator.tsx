export type ReadinessAssessment = {
  percent: number | null;
  explanation: string;
};

export function ReadinessIndicator({ percent, explanation }: ReadinessAssessment) {
  const available = percent !== null && Number.isFinite(percent) && percent >= 0 && percent <= 100;
  return (
    <div className="flex min-w-36 flex-col gap-1">
      <span>{available ? `${percent}% readiness` : 'Readiness unavailable'}</span>
      {available && (
        <div
          role="meter"
          aria-label="Readiness"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-valuetext={`${percent}% — ${explanation}`}
          className="h-2 overflow-hidden rounded bg-panel-raised"
        >
          <div className="h-full bg-primary-highlight" style={{ width: `${percent}%` }} />
        </div>
      )}
      <span className="text-xs text-muted">{explanation}</span>
    </div>
  );
}
