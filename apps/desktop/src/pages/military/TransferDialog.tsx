import { useState } from 'react';
import type { SavedCampaign } from '../../../../../packages/application/src/create-campaign';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '../../components/ui/dialog';
import { Button } from '../../components/ui/button';
import type { FormationRow } from './military-service';
import type { OrganizationService, TransferOutcome } from './organization-service';
export function TransferDialog({
  saved,
  people,
  battalions,
  service,
  onClose,
  onTransferred
}: {
  saved: SavedCampaign;
  people: string[];
  battalions: FormationRow[];
  service: OrganizationService;
  onClose: () => void;
  onTransferred: (rows: TransferOutcome[]) => void;
}) {
  const [destination, setDestination] = useState('');
  const [plan, setPlan] = useState<TransferOutcome[]>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function preview() {
    setBusy(true);
    setError('');
    setPlan(undefined);
    try {
      setPlan(await service.preview(saved, destination, people));
    } catch {
      setError('Could not preview transfers. Refresh the organization and try again.');
    } finally {
      setBusy(false);
    }
  }
  async function confirm() {
    if (!plan) return;
    setBusy(true);
    setError('');
    try {
      const result = await service.transfer(saved, destination, plan);
      onTransferred([...plan.filter((p) => p.destinationBilletId === null), ...result]);
    } catch {
      setError('Transfer could not be confirmed. Preview again before retrying.');
      setPlan(undefined);
    } finally {
      setBusy(false);
    }
  }
  const moving = plan?.filter((p) => p.destinationBilletId !== null).length ?? 0;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent showCloseButton={false}>
        <DialogTitle>Transfer selected personnel</DialogTitle>
        <DialogDescription>
          Choose a battalion. Compatible personnel will move; everyone else stays in place. Current
          starter formations are treated as undeployed and co-located.
        </DialogDescription>
        <label className="grid gap-2">
          Destination battalion
          <select
            value={destination}
            disabled={busy}
            className="rounded border border-border bg-panel p-2"
            onChange={(e) => {
              setDestination(e.target.value);
              setPlan(undefined);
              setError('');
            }}
          >
            <option value="">Choose a battalion</option>
            {battalions.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
        {!battalions.length && <p>No battalions exist. Create one first.</p>}
        {error && <p role="alert">{error}</p>}
        {plan && (
          <section aria-label="Transfer preview">
            <p role="status">
              {moving} will transfer; {plan.length - moving} will remain.
            </p>
            <ul className="max-h-60 overflow-y-auto">
              {plan.map((p) => (
                <li key={p.personId} className="border-b border-border py-2">
                  {p.name}: {p.reason ?? 'Ready to transfer'}
                </li>
              ))}
            </ul>
          </section>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="outline" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button variant="outline" disabled={busy || !destination} onClick={() => void preview()}>
            Preview transfers
          </Button>
          <Button disabled={busy || !plan || moving === 0} onClick={() => void confirm()}>
            {busy ? 'Working...' : 'Confirm transfers'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
