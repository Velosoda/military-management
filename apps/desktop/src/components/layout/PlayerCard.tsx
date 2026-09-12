import { Shield } from 'lucide-react';

export function PlayerCard({ campaignName }: { campaignName?: string }) {
  return (
    <section className="player-card" aria-label="Player summary">
      <Shield
        size={28}
        aria-hidden="true"
        focusable="false"
        className="shrink-0 text-primary-highlight"
      />
      <div>
        <p className="text-xs uppercase tracking-widest text-muted">Command</p>
        <p className="font-semibold">Commander not assigned</p>
        <p className="break-all text-xs text-muted">{campaignName ?? 'No campaign loaded'}</p>
      </div>
    </section>
  );
}
