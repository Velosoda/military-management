import { useEffect, useState } from 'react';
import type { SavedCampaign } from '../../../../../packages/application/src/create-campaign';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '../../components/ui/dialog';
import { Button } from '../../components/ui/button';
import type { PersonRow } from './military-service';
import type { AssignmentReceipt, AssignmentService, BattalionChoice } from './assignment-service';

export function AssignPersonDialog({
  saved,
  person,
  service,
  onClose,
  onAssigned,
  onRefresh
}: {
  saved: SavedCampaign;
  person: PersonRow;
  service: AssignmentService;
  onClose: () => void;
  onAssigned: (receipt: AssignmentReceipt) => void;
  onRefresh: () => void;
}) {
  const [choices, setChoices] = useState<BattalionChoice[]>();
  const [selected, setSelected] = useState('');
  const [readError, setReadError] = useState(false);
  const [submitError, setSubmitError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    setChoices(undefined);
    setSelected('');
    setReadError(false);
    service.choices(saved, person.id).then(
      (result) => {
        if (current) setChoices(result);
      },
      () => {
        if (current) setReadError(true);
      }
    );
    return () => {
      current = false;
    };
  }, [saved, person.id, service, attempt]);
  async function submit() {
    if (busy || !choices?.some((choice) => choice.id === selected)) return;
    setBusy(true);
    setSubmitError(false);
    try {
      const receipt = await service.assign(saved, person.id, selected);
      onAssigned(receipt);
    } catch {
      setSubmitError(true);
      setAttempt((n) => n + 1);
      onRefresh();
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent showCloseButton={false} finalFocus={false}>
        <DialogTitle>Add {person.name} to a battalion</DialogTitle>
        <DialogDescription>
          Choose a battalion with a suitable team vacancy. The next eligible opening will be filled.
        </DialogDescription>
        {readError && (
          <div>
            <p role="alert">
              Could not load eligible battalions. The person or save may have changed.
            </p>
            <Button onClick={() => setAttempt((n) => n + 1)}>Retry</Button>
          </div>
        )}
        {!choices && !readError && <p role="status">Loading eligible battalions...</p>}
        {choices?.length === 0 && (
          <p role="status">
            No eligible battalions have a team vacancy for this person. Operational positions
            require available personnel with the required certificates and career eligibility.
          </p>
        )}
        {submitError && (
          <p role="alert">
            Assignment could not be confirmed. The organization and vacancies are being refreshed;
            review them before trying again.
          </p>
        )}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
          className="grid gap-4"
        >
          {!!choices?.length && (
            <label className="grid gap-2">
              Battalion
              <select
                className="rounded border border-border bg-surface p-2"
                value={selected}
                disabled={busy}
                onChange={(event) => setSelected(event.target.value)}
              >
                <option value="">Choose a battalion</option>
                {choices.map((choice) => (
                  <option key={choice.id} value={choice.id}>
                    {choice.name} ({choice.vacancies} eligible vacancies)
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={busy || !choices?.some((choice) => choice.id === selected)}
            >
              {busy ? 'Assigning...' : 'Submit'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
