import { useEffect, useRef, type ReactNode } from 'react';
import { Shield } from 'lucide-react';
import { Button } from '../../components/ui/button';

export function CampaignFrame({
  title,
  children,
  onBack,
  busy = false
}: {
  title: string;
  children: ReactNode;
  onBack?: () => void;
  busy?: boolean;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    document.title = title === 'Military Management' ? title : `${title} — Military Management`;
    heading.current?.focus();
  }, [title]);
  return (
    <main className="campaign-entry">
      <div className="campaign-entry-panel">
        <div className="mb-8 flex items-center gap-3 text-primary-highlight">
          <Shield size={32} aria-hidden="true" />
          <span className="text-xs font-semibold uppercase tracking-[0.25em]">
            Strategic command
          </span>
        </div>
        <h1 ref={heading} tabIndex={-1} className="mb-4 text-4xl tracking-tight outline-none">
          {title}
        </h1>
        {children}
        {onBack && (
          <Button variant="ghost" className="mt-8" disabled={busy} onClick={onBack}>
            Back to title
          </Button>
        )}
      </div>
    </main>
  );
}
