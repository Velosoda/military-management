import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

let Root: React.ComponentType = App;
if (import.meta.env.DEV) {
  const preview = new URLSearchParams(window.location.search).get('preview');
  if (preview === 'ui') Root = React.lazy(() => import('./dev/PrimitivePreview'));
  if (preview === 'utilities') Root = React.lazy(() => import('./dev/UtilityPreview'));
  if (preview === 'command') Root = React.lazy(() => import('./dev/CommandOverviewPreview'));
  if (preview === 'navigation') Root = React.lazy(() => import('./dev/NavigationPreview'));
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <React.Suspense fallback={<p>Loading preview…</p>}>
      <Root />
    </React.Suspense>
  </React.StrictMode>
);
