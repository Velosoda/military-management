export function PlaceholderPage({ description }: { description: string }) {
  return (
    <section className="rounded-lg border border-border bg-panel p-6">
      <p>{description}</p>
      <p className="mt-3 text-sm text-muted">This screen is not available for gameplay yet.</p>
    </section>
  );
}
