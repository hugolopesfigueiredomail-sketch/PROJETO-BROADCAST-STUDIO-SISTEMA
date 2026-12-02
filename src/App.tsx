import { useEffect, useRef } from 'react';
import {
  cancelConfirm,
  confirmClearNow,
  emergencyClear,
  loadTemplate,
  nextRundown,
  replayProgram,
  requestClear,
  setSafeOnAir,
  stopProgram,
  takePreview,
  useAppState,
} from './core/store';
import { useLink } from './core/link';
import { useRealClock } from './graphics/useNow';
import { Button, Modal, OnAirPill, StatusPill } from './ui/components';
import { Icon, type IconName } from './ui/icons';
import { navigate } from './ui/router';
import { openOutputWindow } from './ui/output';
import { DashboardPage } from './pages/Dashboard';
import { NewsPage } from './pages/News';
import { FootballPage } from './pages/Football';
import { TemplatesPage } from './pages/Templates';
import { LibraryPage } from './pages/Library';
import { ControlPage } from './pages/Control';
import { SettingsPage } from './pages/Settings';
import type { Route } from './ui/router';

const NAV: { id: Route; label: string; icon: IconName }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'news', label: 'Notícias', icon: 'news' },
  { id: 'football', label: 'Futebol', icon: 'football' },
  { id: 'templates', label: 'Templates', icon: 'templates' },
  { id: 'library', label: 'Biblioteca', icon: 'library' },
  { id: 'control', label: 'Controlo de emissão', icon: 'control' },
  { id: 'settings', label: 'Definições', icon: 'settings' },
];

const META: Record<Exclude<Route, 'output'>, { title: string; kicker: string }> = {
  dashboard: { title: 'Centro de controlo', kicker: 'CONTEÚDOS GLOBAIS' },
  news: { title: 'Notícias', kicker: 'Editorial' },
  football: { title: 'Futebol', kicker: 'Desporto' },
  templates: { title: 'Templates', kicker: 'Biblioteca gráfica' },
  library: { title: 'Biblioteca', kicker: 'Conteúdos' },
  control: { title: 'Controlo de emissão', kicker: 'GRAFIX AIR' },
  settings: { title: 'Definições', kicker: 'Sistema' },
};

export function App({ route }: { route: Route }) {
  const s = useAppState();
  const link = useLink();
  const now = useRealClock();
  const stateRef = useRef(s);
  stateRef.current = s;
  const safeRoute = (route === 'output' ? 'dashboard' : route) as Exclude<Route, 'output'>;
  const meta = META[safeRoute];

  useEffect(() => {
    document.title = `${meta.title} · CONTEÚDOS GLOBAIS - GRAFIX AIR`;
  }, [meta.title]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const tag = el?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el?.isContentEditable) return;
      if (e.code === 'KeyX' && e.ctrlKey && e.altKey) {
        e.preventDefault();
        emergencyClear();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const st = stateRef.current;
      if (st.confirmClear) {
        if (e.code === 'Escape') {
          e.preventDefault();
          cancelConfirm();
        } else if (e.code === 'Enter' || e.code === 'NumpadEnter') {
          e.preventDefault();
          confirmClearNow();
        }
        return;
      }
      if (document.querySelector('.modal-backdrop')) return;
      if (tag === 'BUTTON') return;
      const sc = st.settings.shortcuts;
      if (e.code === sc.take || e.code === 'Enter' || e.code === 'NumpadEnter') {
        e.preventDefault();
        takePreview();
        return;
      }
      if (e.code === sc.clear) {
        e.preventDefault();
        requestClear();
        return;
      }
      if (e.code === sc.play) {
        e.preventDefault();
        replayProgram();
        return;
      }
      if (e.code === sc.stop) {
        e.preventDefault();
        stopProgram();
        return;
      }
      if (e.code === sc.next) {
        e.preventDefault();
        nextRundown();
        return;
      }
      if (sc.digits && /^Digit[1-9]$/.test(e.code)) {
        const index = Number(e.code.slice(5)) - 1;
        const template = st.templates[index];
        if (template) {
          e.preventDefault();
          loadTemplate(template);
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  return (
    <div className="app">
      <aside className="sidebar">
        <button className="brand" onClick={() => navigate('dashboard')} style={{ background: 'none', border: 0, padding: 0, textAlign: 'left' }}>
          <span className="brand-mark">
            <Icon name="broadcast" size={19} />
          </span>
          <span className="brand-text">
            <b>GRAFIX AIR</b>
            <span>CONTEÚDOS GLOBAIS</span>
          </span>
        </button>

        <nav className="nav">
          <span className="nav-label">Módulos</span>
          {NAV.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${safeRoute === item.id ? 'is-active' : ''}`}
              onClick={() => navigate(item.id)}
              title={item.label}
            >
              <Icon name={item.icon} size={17} className="nav-icon" />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="side-status">
            <div className={`side-status-row ${link.online ? 'is-on' : 'is-off'}`}>
              <span>OUTPUT</span>
              <b>{link.online ? 'LIGADO' : 'OFF'}</b>
            </div>
            <div className={`side-status-row ${s.program ? 'is-off' : ''}`}>
              <span>SAÍDA</span>
              <b>{s.program ? 'NO AR' : 'LIMPA'}</b>
            </div>
            <div className={`side-status-row ${s.safeOnAir ? 'is-on' : ''}`}>
              <span>SAFE</span>
              <b>{s.safeOnAir ? 'ON' : 'OFF'}</b>
            </div>
          </div>
          <span style={{ fontSize: 9.5, color: 'var(--muted-2)', letterSpacing: '0.14em', textAlign: 'center' }}>
            v1.0 · LOCAL
          </span>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="topbar-left">
            <h1>{meta.title}</h1>
            <span>{meta.kicker}</span>
          </div>
          <div className="topbar-right">
            <span className="topbar-clock">{now.toLocaleTimeString('pt-PT')}</span>
            <button
              className="status-pill"
              style={{
                cursor: 'pointer',
                color: link.online ? 'var(--green)' : 'var(--red-2)',
                borderColor: link.online ? 'rgba(34,192,122,.3)' : 'rgba(225,29,46,.3)',
                background: link.online ? 'var(--green-soft)' : 'var(--red-soft)',
              }}
              onClick={openOutputWindow}
              title="Abrir a página OUTPUT"
            >
              <i />
              OUTPUT
            </button>
            <button
              className={`status-pill ${s.safeOnAir ? 'is-offline' : 'is-online'}`}
              style={{ cursor: 'pointer' }}
              onClick={() => setSafeOnAir(!s.safeOnAir)}
              title="SAFE ON AIR protege o CLEAR do grafismo ativo"
            >
              <i />
              SAFE {s.safeOnAir ? 'ON' : 'OFF'}
            </button>
            <OnAirPill live={!!s.program} />
            <Button icon="output" size="sm" onClick={openOutputWindow} title="Abrir OUTPUT">
              OUTPUT
            </Button>
          </div>
        </header>

        <main className="page">
          {safeRoute === 'dashboard' && <DashboardPage />}
          {safeRoute === 'news' && <NewsPage />}
          {safeRoute === 'football' && <FootballPage />}
          {safeRoute === 'templates' && <TemplatesPage />}
          {safeRoute === 'library' && <LibraryPage />}
          {safeRoute === 'control' && <ControlPage />}
          {safeRoute === 'settings' && <SettingsPage />}
        </main>
      </div>

      {s.confirmClear && (
        <Modal
          title="Retirar o grafismo do ar?"
          subtitle="SAFE ON AIR ativo · confirmação necessária"
          onClose={cancelConfirm}
          footer={
            <>
              <Button variant="ghost" onClick={cancelConfirm}>
                Cancelar
              </Button>
              <Button variant="danger" icon="clear" onClick={confirmClearNow}>
                Confirmar CLEAR
              </Button>
            </>
          }
        >
          <p style={{ color: 'var(--muted)', fontSize: 13, lineHeight: 1.6 }}>
            O grafismo <strong style={{ color: '#fff' }}>{s.program?.spec.name ?? '—'}</strong> vai ser
            retirado da saída com animação de saída. A paragem de emergência continua disponível em
            qualquer momento.
          </p>
        </Modal>
      )}

      {s.toast && (
        <div className="toast-wrap">
          <div className={`toast is-${s.toast.tone}`}>
            <Icon
              name={s.toast.tone === 'error' ? 'alert' : s.toast.tone === 'warn' ? 'alert' : 'check'}
              size={16}
            />
            <span>{s.toast.text}</span>
          </div>
        </div>
      )}
    </div>
  );
}
