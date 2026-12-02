import { useEffect, useRef, useState } from 'react';
import {
  downloadFile,
  exportData,
  importData,
  notify,
  resetAll,
  updateSettings,
  useAppState,
} from '../core/store';
import type { Shortcuts } from '../core/types';
import { Button, Card, ColorInput, Field, Range, SectionTitle, Select, Toggle } from '../ui/components';
import { Icon } from '../ui/icons';
import { copyText } from '../ui/router';
import { openOutputWindow, outputUrl } from '../ui/output';

const KEY_LABELS: Record<string, string> = {
  Space: 'ESPAÇO',
  Escape: 'ESC',
  Enter: 'ENTER',
  NumpadEnter: 'ENTER',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  Tab: 'TAB',
  Backspace: '⌫',
  Delete: 'DEL',
  Home: 'HOME',
  End: 'END',
  PageUp: 'PGUP',
  PageDown: 'PGDN',
  Semicolon: ';',
  Comma: ',',
  Period: '.',
  Slash: '/',
};

function keyLabel(code: string): string {
  if (KEY_LABELS[code]) return KEY_LABELS[code];
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return `NUM ${code.slice(6)}`;
  return code.toUpperCase();
}

function ShortcutRecorder({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (code: string) => void;
}) {
  const [recording, setRecording] = useState(false);

  useEffect(() => {
    if (!recording) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setRecording(false);
        return;
      }
      onChange(e.code);
      setRecording(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [recording, onChange]);

  return (
    <div className="row-between">
      <span style={{ fontSize: 12.5 }}>{label}</span>
      <button
        className={`key-record ${recording ? 'is-recording' : ''}`}
        onClick={() => setRecording(true)}
        title="Clique e prima a tecla pretendida"
      >
        {recording ? 'PRIMA UMA TECLA…' : keyLabel(value)}
      </button>
    </div>
  );
}

export function SettingsPage() {
  const s = useAppState();
  const importRef = useRef<HTMLInputElement>(null);
  const sc = s.settings.shortcuts;

  function setShortcut(key: keyof Shortcuts, code: string) {
    if (key === 'digits') return;
    const duplicate = (Object.keys(sc) as (keyof Shortcuts)[]).find(
      (k) => k !== key && k !== 'digits' && sc[k] === code,
    );
    if (duplicate) {
      notify('Essa tecla já está atribuída a outro comando', 'warn');
      return;
    }
    updateSettings({ shortcuts: { ...sc, [key]: code } });
  }

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Sistema</span>
          <h2>Definições</h2>
          <p>Saída, atalhos, armazenamento e preparação para a mesa de mistura.</p>
        </div>
        <div className="row">
          <Button icon="output" onClick={openOutputWindow}>
            Abrir OUTPUT
          </Button>
          <Button
            variant="ghost"
            icon="link"
            onClick={async () => {
              const ok = await copyText(outputUrl());
              notify(ok ? 'URL copiado' : 'Não foi possível copiar', ok ? 'ok' : 'warn');
            }}
          >
            Copiar URL
          </Button>
        </div>
      </div>

      <div className="settings-grid">
        <div className="stack">
          <Card>
            <SectionTitle
              title="Saída gráfica"
              eyebrow="OUTPUT"
              hint="O HDMI do computador não transporta transparência alfa real. Escolha o fundo adequado ao keyer da ATEM."
            />
            <div className="row" style={{ marginBottom: 14 }}>
              {(
                [
                  ['green', 'Chroma verde'],
                  ['black', 'Luma preto'],
                  ['transparent', 'Transparente (Navegador/NDI)'],
                ] as const
              ).map(([value, label]) => (
                <Button
                  key={value}
                  active={s.settings.outputMode === value}
                  onClick={() => updateSettings({ outputMode: value })}
                >
                  {label}
                </Button>
              ))}
            </div>

            <div className="form-grid">
              <Field label="Cor de chroma" hint="Verde padrão de broadcast: #00B140.">
                <ColorInput
                  value={s.settings.chroma}
                  onChange={(chroma) => updateSettings({ chroma })}
                  presets={['#00B140', '#00FF00', '#000000', '#0000FF']}
                />
              </Field>
              <Field label="Frames por segundo">
                <Select
                  value={String(s.settings.fps) as '50' | '60'}
                  onChange={(fps) => updateSettings({ fps: Number(fps) as 50 | 60 })}
                  options={[
                    { value: '50', label: '50 fps (PAL)' },
                    { value: '60', label: '60 fps (NTSC)' },
                  ]}
                />
              </Field>
            </div>

            <hr className="sep" />
            <Toggle
              checked={s.settings.safeArea}
              onChange={(safeArea) => updateSettings({ safeArea })}
              label="Guias de área segura no preview"
              description="Mostra a margem de segurança televisiva apenas no preview, nunca na saída."
            />
            <Field label="Margem de segurança">
              <Range
                value={s.settings.safeMargin}
                onChange={(safeMargin) => updateSettings({ safeMargin })}
                min={2}
                max={10}
                suffix=" %"
              />
            </Field>
            <Toggle
              checked={s.settings.outputDiagnostics}
              onChange={(outputDiagnostics) => updateSettings({ outputDiagnostics })}
              label="Diagnóstico na OUTPUT"
              description="Mostra ligação e estado no canto da saída. Desligado durante a emissão."
            />
          </Card>

          <Card>
            <SectionTitle
              title="Atalhos de teclado"
              eyebrow="Operação"
              hint="Funcionam apenas fora de campos de texto. ESC nunca é apanhado dentro do editor."
            />
            <div className="stack" style={{ gap: 10 }}>
              <ShortcutRecorder label="TAKE" value={sc.take} onChange={(code) => setShortcut('take', code)} />
              <ShortcutRecorder label="CLEAR" value={sc.clear} onChange={(code) => setShortcut('clear', code)} />
              <ShortcutRecorder label="PLAY" value={sc.play} onChange={(code) => setShortcut('play', code)} />
              <ShortcutRecorder label="STOP" value={sc.stop} onChange={(code) => setShortcut('stop', code)} />
              <ShortcutRecorder label="NEXT" value={sc.next} onChange={(code) => setShortcut('next', code)} />
              <Toggle
                checked={sc.digits}
                onChange={(digits) => updateSettings({ shortcuts: { ...sc, digits } })}
                label="Teclas 1–9 carregam templates"
                description="Carrega para o preview o template na posição correspondente da biblioteca."
              />
            </div>
          </Card>
        </div>

        <div className="stack">
          <Card>
            <SectionTitle
              title="ATEM Mini"
              eyebrow="Integração"
              hint="Ligação recomendada: OUTPUT em fullscreen no monitor HDMI."
            />
            <div className="step-list">
              <div className="step">
                <div>
                  <b>1. Abra a OUTPUT no monitor HDMI</b>
                  Ligue o computador à ATEM Mini por HDMI e abra a página OUTPUT no ecrã secundário.
                </div>
              </div>
              <div className="step">
                <div>
                  <b>2. Ecrã inteiro e cursor oculto</b>
                  Prima F ou clique para entrar em fullscreen. O cursor desaparece automaticamente.
                </div>
              </div>
              <div className="step">
                <div>
                  <b>3. Escolha o fundo</b>
                  Use fundo verde para chroma key. Na ATEM, ative o keyer e faça a amostragem do verde.
                </div>
              </div>
              <div className="step">
                <div>
                  <b>4. Ajuste o keyer</b>
                  Ajuste pré-corte e corte até o fundo desaparecer sem comer as bordas dos grafismos.
                </div>
              </div>
              <div className="step">
                <div>
                  <b>5. Opere no portátil</b>
                  Mantenha esta janela no computador. A OUTPUT continua a receber grafismos já carregados
                  mesmo sem internet.
                </div>
              </div>
            </div>
            <div className="notice" style={{ marginTop: 14 }}>
              <Icon name="alert" size={16} />
              <span>
                <strong>Sem transparência alfa por HDMI.</strong> O browser envia vídeo opaco. Para fill e
                key separados seria necessária uma saída profissional (SDI/NDI); com a ATEM Mini use chroma
                ou luma key.
              </span>
            </div>
          </Card>

          <Card>
            <SectionTitle
              title="Dados e armazenamento"
              eyebrow="Local"
              hint="Tudo é guardado neste browser com autosave. Faça cópias de segurança antes de emissões importantes."
            />
            <div className="kv" style={{ marginBottom: 12 }}>
              <div className="kv-row">
                <span>Armazenamento ativo</span>
                <b>{s.storage}</b>
              </div>
              <div className="kv-row">
                <span>Templates</span>
                <b>{s.templates.length}</b>
              </div>
              <div className="kv-row">
                <span>Notícias</span>
                <b>{s.news.length}</b>
              </div>
              <div className="kv-row">
                <span>Jogos</span>
                <b>{s.matches.length}</b>
              </div>
              <div className="kv-row">
                <span>Versão de dados</span>
                <b>v{s.version}</b>
              </div>
            </div>
            <div className="row">
              <Button
                icon="download"
                onClick={() =>
                  downloadFile(
                    `grafix-air-${new Date().toISOString().slice(0, 10)}.json`,
                    exportData(),
                  )
                }
              >
                Exportar configuração
              </Button>
              <input
                ref={importRef}
                type="file"
                accept="application/json,.json"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = () => importData(String(reader.result));
                    reader.readAsText(file);
                  }
                  e.currentTarget.value = '';
                }}
              />
              <Button icon="upload" onClick={() => importRef.current?.click()}>
                Importar
              </Button>
              <Button
                variant="outline-danger"
                icon="trash"
                onClick={() => {
                  if (window.confirm('Repor os dados de demonstração? Os templates e notícias atuais serão substituídos.')) {
                    resetAll();
                  }
                }}
              >
                Repor demonstração
              </Button>
            </div>
          </Card>

          <Card>
            <SectionTitle title="Fiabilidade" eyebrow="Emissão" />
            <div className="kv">
              <div className="kv-row">
                <span>Watchdog OUTPUT</span>
                <b>4,2 s sem sinal</b>
              </div>
              <div className="kv-row">
                <span>Autosave</span>
                <b>Após cada alteração</b>
              </div>
              <div className="kv-row">
                <span>Comunicação</span>
                <b>Local (BroadcastChannel)</b>
              </div>
              <div className="kv-row">
                <span>Dependência de internet</span>
                <b>Nenhuma</b>
              </div>
            </div>
            <p className="field-hint" style={{ marginTop: 10 }}>
              Em emissão real, use a versão compilada (build) servida localmente, sem ferramentas de
              desenvolvimento, para evitar recarregamentos automáticos.
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}
