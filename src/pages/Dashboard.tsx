import { useMemo } from 'react';
import {
  airSpec,
  clearAll,
  loadSpec,
  requestClear,
  selectRundown,
  takePreview,
  useAppState,
} from '../core/store';
import { useLink } from '../core/link';
import { KINDS } from '../core/registry';
import { shortAgo } from '../core/util';
import { useRealClock } from '../graphics/useNow';
import { Button, Card, OnAirPill, SectionTitle, StatusPill } from '../ui/components';
import { Monitor } from '../ui/Monitor';
import { Icon } from '../ui/icons';
import { navigate } from '../ui/router';
import { openOutputWindow, outputUrl } from '../ui/output';

export function DashboardPage() {
  const s = useAppState();
  const link = useLink();
  const now = useRealClock();
  const ctx = useMemo(() => ({ teams: s.teams, matches: s.matches }), [s.teams, s.matches]);
  const program = s.program;
  const modeLabel =
    s.settings.outputMode === 'green'
      ? `Chroma key · ${s.settings.chroma}`
      : s.settings.outputMode === 'black'
        ? 'Luma key · preto'
        : 'Fundo transparente';

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">CONTEÚDOS GLOBAIS - GRAFIX AIR</span>
          <h2>Centro de controlo</h2>
          <p>
            Todo o grafismo é preparado em PREVIEW e só entra em emissão com TAKE. A página OUTPUT
            mantém-se intacta enquanto edita.
          </p>
        </div>
        <div className="row">
          <OnAirPill live={!!program} />
          {s.safeOnAir && <span className="badge badge-amber">SAFE ON AIR</span>}
          <Button icon="output" onClick={openOutputWindow}>
            Abrir OUTPUT
          </Button>
        </div>
      </div>

      <div className="dash-top">
        <div className="dash-program">
          <div className="row-between" style={{ marginBottom: 12 }}>
            <div>
              <span className="eyebrow">Program · saída</span>
              <h3 style={{ fontSize: 16 }}>{program ? program.spec.name : 'Saída limpa'}</h3>
            </div>
            <div className="row">
              {program && <span className="badge badge-red">{KINDS[program.spec.kind].label}</span>}
              <OnAirPill live={!!program} />
            </div>
          </div>

          <Monitor
            spec={program?.spec}
            ctx={program?.ctx ?? ctx}
            label="PROGRAM"
            tone="program"
            phase={program?.phase ?? 'idle'}
            monitorKey={program?.revision}
            safeArea={s.settings.safeArea}
            safeMargin={s.settings.safeMargin}
            empty="SAÍDA LIMPA"
            right={program ? <span className="badge badge-red">AO VIVO</span> : <span className="badge">OFF AIR</span>}
            foot={
              <>
                <span>
                  {program ? (
                    <>
                      No ar <b>{shortAgo(program.takenAt)}</b>
                    </>
                  ) : (
                    <b>Nenhum grafismo na saída</b>
                  )}
                </span>
                <span>{program?.live ? 'Dados em direto' : 'Dados congelados'}</span>
              </>
            }
          />

          <div className="transport">
            <Button variant="primary" size="xl" icon="take" onClick={takePreview} className="btn-take">
              TAKE
            </Button>
            <Button size="xl" icon="clear" onClick={() => requestClear()} className="btn-clear">
              CUT TO CLEAR
            </Button>
          </div>

          {program && !link.online && (
            <div className="notice is-warn" style={{ marginTop: 12 }}>
              <Icon name="alert" size={16} />
              <span>
                <strong>OUTPUT não detetado.</strong> O grafismo atual permanece estável na última
                frame recebida. Abra a página OUTPUT e verifique o cabo HDMI.
              </span>
            </div>
          )}
        </div>

        <div className="dash-side">
          <Card>
            <SectionTitle title="Preview" eyebrow="Preparação" />
            <Monitor
              spec={s.preview}
              ctx={ctx}
              label="PREVIEW"
              safeArea={s.settings.safeArea}
              safeMargin={s.settings.safeMargin}
              foot={
                <>
                  <span>{s.preview.name}</span>
                  <span>{KINDS[s.preview.kind].label}</span>
                </>
              }
            />
            <div className="row" style={{ marginTop: 12 }}>
              <Button size="sm" onClick={() => navigate('templates')} icon="edit">
                Editar no editor
              </Button>
              <Button size="sm" variant="primary" icon="take" onClick={takePreview}>
                TAKE
              </Button>
            </div>
          </Card>

          <Card>
            <div className="kv">
              <div className="kv-row">
                <span>OUTPUT</span>
                <StatusPill online={link.online} label={link.online ? 'LIGADO' : 'DESLIGADO'} />
              </div>
              <div className="kv-row">
                <span>Último no ar</span>
                <b>{s.lastProgram ? s.lastProgram.spec.name : '—'}</b>
              </div>
              <div className="kv-row">
                <span>Modo de saída</span>
                <b>{modeLabel}</b>
              </div>
              <div className="kv-row">
                <span>SAFE ON AIR</span>
                <b style={{ color: s.safeOnAir ? 'var(--amber)' : undefined }}>
                  {s.safeOnAir ? 'ATIVO' : 'Inativo'}
                </b>
              </div>
              <div className="kv-row">
                <span>Armazenamento</span>
                <b>{s.storage}</b>
              </div>
            </div>
            <div className="row" style={{ marginTop: 12 }}>
              <Button size="sm" icon="output" onClick={openOutputWindow}>
                Janela OUTPUT
              </Button>
              <Button
                size="sm"
                variant="ghost"
                icon="link"
                onClick={() => navigator.clipboard?.writeText(outputUrl())}
              >
                Copiar URL
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: 16 }}>
        <Card>
          <SectionTitle
            title="Próximos na grelha"
            eyebrow="Rundown"
            right={
              <Button size="sm" variant="ghost" onClick={() => navigate('control')}>
                Controlo completo
              </Button>
            }
          />
          {s.rundown.length === 0 ? (
            <div className="empty">
              <b>Grelha vazia</b>
              <p>Adicione grafismos a partir do editor ou do módulo de notícias.</p>
            </div>
          ) : (
            <div className="rundown-list">
              {s.rundown.slice(0, 5).map((item, i) => (
                <div
                  key={item.id}
                  className={`rundown-item ${i === s.nextIndex ? 'is-next' : ''}`}
                >
                  <span className="rundown-index">{String(i + 1).padStart(2, '0')}</span>
                  <button className="rundown-name" onClick={() => selectRundown(i)}>
                    <b>{item.name}</b>
                    <span>{KINDS[item.kind].label}</span>
                  </button>
                  <Button size="sm" variant="ghost" onClick={() => loadSpec(item)}>
                    PREVIEW
                  </Button>
                  <Button size="sm" variant="primary" onClick={() => airSpec(item)}>
                    TAKE
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="stack">
          <Card>
            <SectionTitle title="Acesso rápido" eyebrow="Módulos" />
            <div className="dash-quick">
              <button className="quick-card" onClick={() => navigate('news')}>
                <span className="quick-icon">
                  <Icon name="news" size={17} />
                </span>
                <b>Notícias</b>
                <span>Breaking, lower thirds, tickers e alertas.</span>
              </button>
              <button className="quick-card" onClick={() => navigate('football')}>
                <span className="quick-icon">
                  <Icon name="football" size={17} />
                </span>
                <b>Futebol</b>
                <span>Marcadores, golos, onzes, estatísticas e tabelas.</span>
              </button>
            </div>
          </Card>

          <Card>
            <div className="kv">
              <div className="kv-row">
                <span>Templates guardados</span>
                <b>{s.templates.length}</b>
              </div>
              <div className="kv-row">
                <span>Notícias na biblioteca</span>
                <b>{s.news.length}</b>
              </div>
              <div className="kv-row">
                <span>Jogos preparados</span>
                <b>{s.matches.length}</b>
              </div>
              <div className="kv-row">
                <span>Hora local</span>
                <b className="mono">{now.toLocaleTimeString('pt-PT')}</b>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
