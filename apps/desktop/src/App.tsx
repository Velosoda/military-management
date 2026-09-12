import { useState } from 'react';
import { GameShell } from './app/GameShell';
import { emptyInbox, type InboxView } from './app/inbox-view';
import {
  createCampaignUiService,
  CreatedCampaignError,
  type CampaignUiService
} from './app/campaign-ui-service';
import type { SavedCampaign } from '../../../packages/application/src/create-campaign';
import { TitlePage } from './pages/campaign/TitlePage';
import { NewCampaignPage } from './pages/campaign/NewCampaignPage';
import { LoadCampaignPage } from './pages/campaign/LoadCampaignPage';

export default function App({
  inbox = emptyInbox,
  service: suppliedService
}: {
  inbox?: InboxView;
  service?: CampaignUiService;
}) {
  const [service] = useState(() => suppliedService ?? createCampaignUiService());
  const [screen, setScreen] = useState<'title' | 'new' | 'load' | 'game'>('title');
  const [saved, setSaved] = useState<SavedCampaign>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  function show(next: typeof screen) {
    setError('');
    setMessage('');
    setScreen(next);
  }
  async function act(operation: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await operation();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure));
      if (failure instanceof CreatedCampaignError) setScreen('load');
    } finally {
      setBusy(false);
    }
  }
  function enter(result: SavedCampaign) {
    setSaved(result);
    window.location.hash = '#/home';
    show('game');
  }
  const back = () => show('title');
  if (screen === 'new')
    return (
      <NewCampaignPage
        onBack={back}
        busy={busy}
        error={error}
        onCreate={(input) => act(async () => enter(await service.create(input)))}
      />
    );
  if (screen === 'load')
    return (
      <LoadCampaignPage
        service={service}
        onBack={back}
        busy={busy}
        error={error}
        onLoad={(file) => act(async () => enter(await service.load(file)))}
      />
    );
  if (screen === 'game')
    return (
      <GameShell
        saved={saved}
        inbox={
          saved && inbox === emptyInbox
            ? { ...inbox, intervalLabel: 'No time has advanced in this campaign.' }
            : inbox
        }
        busy={busy}
        message={message}
        error={error}
        onTitle={() => {
          setSaved(undefined);
          back();
        }}
        onSave={
          saved
            ? () =>
                void act(async () => {
                  setSaved(await service.save());
                  setMessage('Campaign saved.');
                })
            : undefined
        }
      />
    );
  return (
    <TitlePage
      onNew={() => show('new')}
      onLoad={() => show('load')}
      onQuit={() => void act(() => service.quit())}
      busy={busy}
      error={error}
      onLab={
        import.meta.env.DEV
          ? () => {
              setSaved(undefined);
              window.location.hash = '#/simulation-lab';
              show('game');
            }
          : undefined
      }
    />
  );
}
