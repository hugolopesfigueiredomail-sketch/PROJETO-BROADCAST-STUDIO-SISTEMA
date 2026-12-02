import { useEffect, useMemo, useState } from 'react';
import {
  airSpec,
  cancelConfirm,
  clearAll,
  confirmClearNow,
  emergencyClear,
  loadSpec,
  moveRundown,
  nextRundown,
  removeRundown,
  replayProgram,
  requestClear,
  setProgramLive,
  setSafeOnAir,
  stopProgram,
  takePreview,
  updateSettings,
  useAppState,
} from '../core/store';
import { useLink } from '../core/link';
import { KINDS } from '../core/registry';
import { shortAgo } from '../core/util';
import { Button, Card, OnAirPill, SectionTitle, StatusPill, Toggle } from '../ui/components';
import { Monitor } from '../ui/Monitor';
import { Icon } from '../ui/icons';
import { openOutputWindow, outputUrl } from '../ui/output';
import { copyText } from '../ui/router';
import { notify } from '../core/store';

export function ControlPage() {
  const s = useAppState();
  const link = useLink();
  const [previewPhase, setPreviewPhase] = useState<'in' | 'idle'>('idle');
  const [animKey, setAnimKey] = useState(0);
  const ctx = useMemo(() => ({ teams: s.teams, matches: s.matches }), [s.teams, s.matches]);

  const shortcuts = s.settings.shortcuts;
  const mode = s.settings.outputMode;

  function animatePreview() {
    setPreviewPhase('in');
    setAnimKey((k) => k + 1);
    window.setTimeout(() => setPreviewPhase('idle'), s.preview.style.animIn + 80);
  }

  useEffect(() => {
    return () => {
      setPreviewPhase('idle');
    };
  }, []);

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Broadcast control</span>
          <h2>Controlo de emissão</h2>
          <p>
            Preview e Program separados. Teclado: {shortcuts.take === 'Space' ? 'ESPAÇO' : shortcuts.take} para
            TAKE, ESC para CLEAR. Atalhos desativados enquanto escreve.
          </p>
        </div>
        <div className="row">
          <OnAirPill live={!!s.program} />
          <StatusPill online={link.online} label={link.online ? 'OUTPUT ONLINE' : 'OUTPUT OFFLINE'} />
        </div>
      </div>

      <div className="control-grid">
        <Monitor
          spec={s.preview}
          ctx={ctx}
          label="PREVIEW"
          safeArea={s.settings.safeArea}
          safeMargin={s.settings.safeMargin}
          phase={previewPhase}
          monitorKey={animKey}
          right={<span className="badge">{KINDS[s.preview.kind].label}</span>}
          foot={
            <>
              <span>{s.preview.name}</span>
              <span>{(s.preview.style.animIn / 1000).toFixed(2)}s entrada</span>
            </>
          }
        />
        <Monitor
          spec={s.program?.spec}
          ctx={s.program?.ctx ?? ctx}
          label="PROGRAM"
          tone="program"
          phase={s.program?.phase ?? 'idle'}
          monitorKey={s.program?.revision}
          empty="SAÍDA LIMPA"
          right={s.program ? <span className="badge badge-red">AO VIVO</span> : <span className="badge">OFF AIR</span>}
          foot={
            <>
              <span>{s.program ? s.program.spec.name : 'Sem grafismo'}</span>
              <span>{s.program ? shortAgo(s.program.takenAt) : '—'}</span>
            </>
          }
        />
      </div>

      <div className="grid-2" style={{ marginTop: 16 }}>
        <Card>
          <SectionTitle title="Transporte" eyebrow="Saída" />
          <div className="transport-panel">
            <div className="transport-main">
              <Button variant="primary" size="xl" icon="take" onClick={takePreview} className="btn-take">
                TAKE
              </Button>
              <Button size="xl" icon="clear" onClick={requestClear} className="btn-clear">
                CLEAR
              </Button>
            </div>
            <div className="transport-sub">
              <Button icon="play" onClick={replayProgram} title="Reproduzir animação de entrada">
                PLAY
              </Button>
              <Button icon="stop" onClick={stopProgram} title="Animação de saída">
                STOP
              </Button>
              <Button icon="next" onClick={nextRundown} title="Carregar próximo da grelha no preview">
                NEXT
              </Button>
              <Button icon="take" onClick={() => clearAll(true)} title="Cortar imediatamente a saída">
                CUT
              </Button>
            </div>
            <div className="row">
              <Button size="sm" icon="play" variant="ghost" onClick={animatePreview}>
                Animação de preview
              </Button>
              <Button
                size="sm"
                variant="ghost"
                icon="edit"
                onClick={() => {
                  loadSpec(s.preview);
                  notify('Preview recarregado a partir do grafismo atual');
                }}
              >
                Recarregar preview
              </Button>
            </div>
            <hr className="sep" />
            <Toggle
              checked={s.safeOnAir}
              onChange={setSafeOnAir}
              label="SAFE ON AIR"
              description="Protege o grafismo ativo: CLEAR pede confirmação explícita. Emergência continua disponível."
              danger
            />
            <div className="emergency">
              <div>
                <b>Paragem de emergência</b>
                <span>Remove todos os grafismos no instante, sem animação.</span>
              </div>
              <Button variant="danger" icon="alert" onClick={emergencyClear}>
                EMERGENCY CLEAR
              </Button>
            </div>
            {s.program && (
              <Toggle
                checked={s.program.live}
                onChange={setProgramLive}
                label="Dados em direto"
                description="Atualiza resultado e cronómetro do grafismo no ar. O texto e o estilo nunca são alterados."
              />
            )}
          </div>
        </Card>

        <Card>
          <SectionTitle title="Ligação OUTPUT" eyebrow="Watchdog" />
          <div className="kv">
            <div className="kv-row">
              <span>Estado</span>
              <StatusPill online={link.online} label={link.online ? 'LIGADO' : 'DESLIGADO'} />
            </div>
            <div className="kv-row">
              <span>Último sinal</span>
              <b>{link.lastPongAt ? shortAgo(link.lastPongAt) : 'sem sinal'}</b>
            </div>
            <div className="kv-row">
              <span>Transporte</span>
              <b>{link.supported ? 'BroadcastChannel + localStorage' : 'localStorage'}</b>
            </div>
            <div className="kv-row">
              <span>Modo de saída</span>
              <b>{mode === 'green' ? 'Chroma key' : mode === 'black' ? 'Luma key' : 'Transparente'}</b>
            </div>
            <div className="kv-row">
              <span>FPS de referência</span>
              <b>{s.settings.fps}</b>
            </div>
          </div>

          <div className="row" style={{ marginTop: 12 }}>
            <Button size="sm" icon="output" onClick={openOutputWindow}>
              Abrir OUTPUT
            </Button>
            <Button
              size="sm"
              variant="ghost"
              icon="link"
              onClick={async () => {
                const ok = await copyText(outputUrl());
                notify(ok ? 'URL do OUTPUT copiado' : 'Não foi possível copiar', ok ? 'ok' : 'warn');
              }}
            >
              Copiar endereço
            </Button>
          </div>

          <div className="row" style={{ marginTop: 12 }}>
            {(
              [
                ['green', 'Chroma verde'],
                ['black', 'Luma preto'],
                ['transparent', 'Transparente'],
              ] as [typeof mode, string][]
            ).map(([value, label]) => (
              <Button
                key={value}
                size="sm"
                active={mode === value}
                onClick={() => updateSettings({ outputMode: value })}
              >
                {label}
              </Button>
            ))}
          </div>

          {s.program && !link.online && (
            <div className="notice is-warn" style={{ marginTop: 12 }}>
              <Icon name="alert" size={16} />
              <span>
                <strong>Sem comunicação com a OUTPUT.</strong> O grafismo mantém-se na última frame
                válida; não são enviados elementos corrompidos.
              </span>
            </div>
          )}
          {!s.program && (
            <div className="notice" style={{ marginTop: 12 }}>
              <Icon name="broadcast" size={16} />
              <span>
                Abra a página OUTPUT no monitor ligado à ATEM e mantenha-a em ecrã inteiro antes de
                entrar em emissão.
              </span>
            </div>
          )}
        </Card>
      </div>

      <div className="grid-2" style={{ marginTop: 16 }}>
        <Card>
          <SectionTitle
            title="Grelha de emissão"
            eyebrow={`${s.rundown.length} grafismos`}
            right={s.rundown.length > 0 ? <span className="badge">NEXT · {s.nextIndex + 1}</span> : undefined}
          />
          {s.rundown.length === 0 ? (
            <div className="empty">
              <b>Grelha vazia</b>
              <p>Adicione grafismos a partir do editor ou dos módulos de notícias e futebol.</p>
            </div>
          ) : (
            <div className="rundown-list">
              {s.rundown.map((item, i) => (
                <div key={item.id} className={`rundown-item ${i === s.nextIndex ? 'is-next' : ''}`}>
                  <span className="rundown-index">{String(i + 1).padStart(2, '0')}</span>
                  <button className="rundown-name" onClick={() => loadSpec(item)}>
                    <b>{item.name}</b>
                    <span>{KINDS[item.kind].label}</span>
                  </button>
                  <div className="rundown-tools">
                    <button className="icon-btn" title="Subir" onClick={() => moveRundown(item.id, -1)}>
                      <Icon name="arrowUp" size={14} />
                    </button>
                    <button className="icon-btn" title="Descer" onClick={() => moveRundown(item.id, 1)}>
                      <Icon name="arrowDown" size={14} />
                    </button>
                    <button className="icon-btn is-danger" title="Remover" onClick={() => removeRundown(item.id)}>
                      <Icon name="trash" size={14} />
                    </button>
                    <Button size="sm" variant="primary" onClick={() => airSpec(item)}>
                      TAKE
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <SectionTitle title="Atalhos de teclado" eyebrow="Operação" />
          <div className="shortcut-grid">
            <div className="shortcut">
              <span>TAKE</span>
              <kbd>ESPAÇO</kbd>
            </div>
            <div className="shortcut">
              <span>CLEAR</span>
              <kbd>ESC</kbd>
            </div>
            <div className="shortcut">
              <span>PLAY</span>
              <kbd>{shortcuts.play.replace('Key', '')}</kbd>
            </div>
            <div className="shortcut">
              <span>STOP</span>
              <kbd>{shortcuts.stop.replace('Key', '')}</kbd>
            </div>
            <div className="shortcut">
              <span>NEXT</span>
              <kbd>{shortcuts.next.replace('Key', '')}</kbd>
            </div>
            <div className="shortcut">
              <span>Templates 1–9</span>
              <kbd>1…9</kbd>
            </div>
            <div className="shortcut">
              <span>Confirmar</span>
              <kbd>ENTER</kbd>
            </div>
            <div className="shortcut">
              <span>Emergência</span>
              <kbd>CTRL+ALT+X</kbd>
            </div>
          </div>
          <p className="field-hint" style={{ marginTop: 10 }}>
            Os atalhos ficam inativos quando o cursor está num campo de texto. Configure-os em
            Definições.
          </p>
          <div className="row" style={{ marginTop: 10 }}>
            <Button size="sm" variant="ghost" onClick={() => window.location.assign('#/settings')}>
              Configurar atalhos
            </Button>
          </div>
        </Card>
      </div>

    </>
  );
}
