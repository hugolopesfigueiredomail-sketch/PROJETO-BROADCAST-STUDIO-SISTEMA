import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ProgramGraphic, Settings } from '../core/types';
import { createChannel, type Channel } from '../core/bus';
import { readStoredProgram, readStoredSettings, writeStoredProgram, writeStoredSettings } from '../core/db';
import { DEFAULT_SETTINGS } from '../core/defaults';
import { BASE_STYLE } from '../core/registry';
import { Graphic } from '../graphics/Graphic';
import { Stage } from '../graphics/Stage';
import '../styles/app.css';

function sanitizeProgram(raw: unknown): ProgramGraphic | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as ProgramGraphic;
  if (!p.spec || !p.spec.kind) return null;
  return {
    ...p,
    phase: p.phase === 'out' ? 'out' : 'idle',
    spec: { ...p.spec, style: { ...BASE_STYLE, ...p.spec.style } },
    ctx: p.ctx && Array.isArray(p.ctx.matches) ? p.ctx : { teams: [], matches: [] },
  };
}

function sanitizeSettings(raw: unknown): Settings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SETTINGS };
  const s = raw as Partial<Settings>;
  return {
    ...DEFAULT_SETTINGS,
    ...s,
    shortcuts: { ...DEFAULT_SETTINGS.shortcuts, ...(s.shortcuts ?? {}) },
  };
}

import { keyBackground } from '../graphics/Stage';

export function OutputPage() {
  const [program, setProgram] = useState<ProgramGraphic | null>(() =>
    sanitizeProgram(readStoredProgram()),
  );
  const [settings, setSettings] = useState<Settings>(() => sanitizeSettings(readStoredSettings()));
  const [scale, setScale] = useState(1);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [diagnostics, setDiagnostics] = useState(
    () => sanitizeSettings(readStoredSettings()).outputDiagnostics,
  );
  const [hintVisible, setHintVisible] = useState(true);
  const [linkUp, setLinkUp] = useState(false);
  const lastMessage = useRef(0);
  const channelRef = useRef<Channel | null>(null);
  const clean = typeof location !== 'undefined' && /[?&]clean=1/.test(location.search);

  useEffect(() => {
    document.title = 'OUTPUT · CONTEÚDOS GLOBAIS - GRAFIX AIR';
    document.documentElement.classList.add('is-output');
    document.body.classList.add('is-output');
    return () => {
      document.documentElement.classList.remove('is-output');
      document.body.classList.remove('is-output');
    };
  }, []);

  // Fit and centre the 1920×1080 stage inside whatever space is available.
  useLayoutEffect(() => {
    const el = rootRef.current;
    const compute = () => {
      const w = el?.clientWidth || window.innerWidth;
      const h = el?.clientHeight || window.innerHeight;
      const k = Math.min(w / 1920, h / 1080);
      setScale(Number.isFinite(k) && k > 0 ? k : 1);
    };
    compute();
    const raf = window.requestAnimationFrame(compute);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(compute) : null;
    if (el && ro) ro.observe(el);
    window.addEventListener('resize', compute);
    window.addEventListener('orientationchange', compute);
    return () => {
      window.cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener('resize', compute);
      window.removeEventListener('orientationchange', compute);
    };
  }, []);

  useEffect(() => {
    const channel = createChannel('output', (msg) => {
      lastMessage.current = Date.now();
      setLinkUp(true);
      if (msg.type === 'ping') {
        // Answer the control panel watchdog immediately.
        channelRef.current?.post({ type: 'pong', at: Date.now() });
        return;
      }
      if (msg.type === 'program') {
        setProgram(msg.program);
        writeStoredProgram(msg.program);
      } else if (msg.type === 'sync') {
        setProgram(msg.program);
        setSettings(msg.settings);
        writeStoredProgram(msg.program);
        writeStoredSettings(msg.settings);
      } else if (msg.type === 'settings') {
        setSettings(msg.settings);
        writeStoredSettings(msg.settings);
      }
    });
    channelRef.current = channel;
    channel.post({ type: 'hello', role: 'output' });

    // Ask for the current state until the control page answers (covers either open order).
    const hello = window.setInterval(() => {
      if (Date.now() - lastMessage.current < 9000) return;
      channel.post({ type: 'hello', role: 'output' });
    }, 3000);

    const watchdog = window.setInterval(() => {
      if (Date.now() - lastMessage.current > 5200) setLinkUp(false);
    }, 1000);

    return () => {
      window.clearInterval(hello);
      window.clearInterval(watchdog);
      channel.close();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === 'd' || e.key === 'D') {
        setDiagnostics((v) => !v);
      } else if (e.key === 'h' || e.key === 'H') {
        setHintVisible((v) => !v);
      }
    };
    const onDbl = () => toggleFullscreen();
    window.addEventListener('keydown', onKey);
    window.addEventListener('dblclick', onDbl);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('dblclick', onDbl);
    };
  }, []);

  function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        void document.documentElement.requestFullscreen?.();
      } else {
        void document.exitFullscreen?.();
      }
    } catch {
      // fullscreen may be blocked until the user interacts with the page
    }
  }

  const background = keyBackground(settings);
  const mode = settings.outputMode;

  useEffect(() => {
    document.documentElement.style.background = background;
    document.body.style.background = background;
  }, [background]);

  return (
    <div className="output-root" ref={rootRef} style={{ background }} onClick={toggleFullscreen}>
      <div
        className="output-stage"
        style={{ width: 1920 * scale, height: 1080 * scale }}
      >
        <div
          className="output-stage-inner"
          style={{ width: 1920, height: 1080, transform: `scale(${scale})` }}
        >
          <Stage
            mode={mode}
            chroma={settings.chroma}
            safeArea={false}
            className="stage-output"
          >
            {program && (
              <Graphic
                key={`${program.revision}-${program.phase}`}
                spec={program.spec}
                ctx={program.ctx}
                phase={program.phase}
              />
            )}
          </Stage>
        </div>
      </div>

      {diagnostics && (
        <div className={`output-diag ${linkUp ? '' : 'is-offline'}`}>
          <span>OUTPUT · {mode.toUpperCase()}</span>
          <span>
            LINK <b>{linkUp ? 'ONLINE' : 'SEM SINAL'}</b>
          </span>
          <span>{program ? `NO AR · ${program.spec.name}` : 'SAÍDA LIMPA'}</span>
          <span>{new Date().toLocaleTimeString('pt-PT')}</span>
        </div>
      )}

      {hintVisible && !clean && (
        <div className="output-hint">
          OUTPUT 1920×1080 · clique ou F para ecrã inteiro · D diagnóstico · F undo
        </div>
      )}
    </div>
  );
}
