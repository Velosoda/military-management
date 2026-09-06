export type MilitaryMetric = { id: string; label: string; value: string; detail: string };

// Values and units are prepared by the caller; this is not an accounting model.
export function MilitarySummary({ metrics, asOf }: { metrics: MilitaryMetric[]; asOf: string }) {
  return (
    <section aria-label="Military totals" className="flex flex-col gap-3">
      <div>
        <h2 className="text-lg">State of the military</h2>
        <p className="text-sm text-muted">{asOf}</p>
      </div>
      {metrics.length === 0 ? (
        <p className="text-muted">Military totals unavailable.</p>
      ) : (
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {metrics.map((metric) => (
            <div key={metric.id} className="rounded-lg border border-border bg-panel p-4">
              <dt className="text-sm text-muted">{metric.label}</dt>
              <dd className="mt-1 text-xl font-semibold">{metric.value}</dd>
              <dd className="mt-1 text-xs text-muted">{metric.detail}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
