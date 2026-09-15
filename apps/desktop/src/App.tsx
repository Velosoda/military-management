import { useEffect, useRef, useState } from 'react';
import { AdvanceTimePage } from './pages/advance-time/AdvanceTimePage';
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
  const [screen, setScreen] = useState<'title' | 'new' | 'load' | 'game' | 'advance'>('title');
  const [saved, setSaved] = useState<SavedCampaign>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [ticks, setTicks] = useState(0);
  const [stopping, setStopping] = useState(false);
  const advancing = useRef(false);
  const stopRequested = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      stopRequested.current = true;
    };
  }, []);
  async function startAdvance() {
    if (!saved || busy || advancing.current) return;
    advancing.current = true;
    stopRequested.current = false;
    setStopping(false);
    setTicks(0);
    setBusy(true);
    show('advance');
    try {
      const result = await service.advance(
        () => stopRequested.current,
        (progress) => {
          if (!mounted.current) return;
          setSaved({ fileName: saved.fileName, campaign: progress.campaign });
          setTicks(progress.ticksCompleted);
        }
      );
      if (!mounted.current) return;
      setSaved({ fileName: saved.fileName, campaign: result.campaign });
      setTicks(result.ticks.length);
      if (result.reason === 'failed') setError(result.error ?? 'Time advancement failed.');
      else if (result.reason === 'interrupted') {
        window.location.hash = '#/home';
        setScreen('game');
        setMessage('Time advancement stopped.');
      }
    } catch (failure) {
      if (mounted.current) setError(String(failure));
    } finally {
      advancing.current = false;
      if (mounted.current) {
        setBusy(false);
        setStopping(false);
      }
    }
  }
  function stopAdvance() {
    if (advancing.current) {
      stopRequested.current = true;
      setStopping(true);
    } else {
      window.location.hash = '#/home';
      show('game');
    }
  }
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
  if (screen === 'advance' && saved)
    return (
      <AdvanceTimePage
        campaign={saved.campaign}
        ticks={ticks}
        running={busy}
        stopping={stopping}
        error={error}
        onStop={stopAdvance}
        onContinue={() => void startAdvance()}
      />
    );
  if (screen === 'game')
    return (
      <GameShell
        saved={saved}
        onAdvance={saved ? () => void startAdvance() : undefined}
        inbox={
          saved && inbox === emptyInbox
            ? { ...inbox, intervalLabel: 'No activity reports are available for this campaign.' }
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
