import { FolderOpen, LogOut, Plus } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { CampaignFrame } from './CampaignFrame';

export function TitlePage({
  onNew,
  onLoad,
  onQuit,
  onLab,
  busy,
  error
}: {
  onNew: () => void;
  onLoad: () => void;
  onQuit: () => void;
  onLab?: () => void;
  busy: boolean;
  error: string;
}) {
  return (
    <CampaignFrame title="Military Management">
      <p className="mb-10 max-w-md text-muted">Build your force. Shape the campaign.</p>
      <nav aria-label="Main menu" className="grid max-w-sm gap-3">
        <Button className="h-12 justify-start px-5" disabled={busy} onClick={onNew}>
          <Plus aria-hidden="true" size={18} />
          New Campaign
        </Button>
        <Button
          className="h-12 justify-start px-5"
          variant="outline"
          disabled={busy}
          onClick={onLoad}
        >
          <FolderOpen aria-hidden="true" size={18} />
          Load Campaign
        </Button>
        <Button
          className="h-12 justify-start px-5"
          variant="ghost"
          disabled={busy}
          onClick={onQuit}
        >
          <LogOut aria-hidden="true" size={18} />
          {busy ? 'Quitting…' : 'Quit'}
        </Button>
      </nav>
      {error && (
        <p role="alert" className="mt-5 text-danger">
          {error}
        </p>
      )}
      {onLab && (
        <Button className="mt-10" variant="link" onClick={onLab} disabled={busy}>
          Simulation Lab
        </Button>
      )}
    </CampaignFrame>
  );
}
