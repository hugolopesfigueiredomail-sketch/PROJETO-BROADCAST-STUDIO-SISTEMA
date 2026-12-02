import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { initStore } from './core/store';
import { OutputPage } from './pages/Output';
import { useRoute } from './ui/router';
import './styles/app.css';
import './graphics/graphics.css';

function Boot() {
  return (
    <div
      style={{
        height: '100vh',
        display: 'grid',
        placeItems: 'center',
        alignContent: 'center',
        gap: 14,
        color: 'var(--muted)',
        letterSpacing: '0.26em',
        fontSize: 10.5,
        textTransform: 'uppercase',
      }}
    >
      <span
        style={{
          width: 34,
          height: 34,
          borderRadius: 9,
          background: 'var(--red)',
          boxShadow: '0 10px 30px rgba(225,29,46,.35)',
        }}
      />
      A iniciar Grafix Air
    </div>
  );
}

function Root() {
  const route = useRoute();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (route === 'output') return;
    let alive = true;
    initStore()
      .catch((err) => console.error('[boot]', err))
      .finally(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, [route]);

  if (route === 'output') return <OutputPage />;
  if (!ready) return <Boot />;
  return <App route={route} />;
}

const container = document.getElementById('root');
if (container && !container.dataset.booted) {
  // Guard keeps HMR from creating a second React root on the same container.
  container.dataset.booted = '1';
  container.textContent = '';
  createRoot(container).render(<Root />);
}
