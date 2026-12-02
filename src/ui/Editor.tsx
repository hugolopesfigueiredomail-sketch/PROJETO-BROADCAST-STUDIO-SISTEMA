import { useState } from 'react';
import {
  FIELD_META,
  KINDS,
  fontStack,
  isFootballKind,
} from '../core/registry';
import {
  savePreviewAsTemplate,
  takePreview,
  updatePreviewField,
  updatePreviewFields,
  updatePreviewName,
  updatePreviewStyle,
  useAppState,
} from '../core/store';
import { findMatch, teamOr } from '../core/util';
import { Graphic } from '../graphics/Graphic';
import { ScaleBox, Stage } from '../graphics/Stage';
import { Button, ColorInput, Field, Modal, Range, Select, Tabs, TextArea, TextInput } from './components';
import { readImage } from './image';

const ACCENTS = ['#E11D2E', '#FF5A1F', '#FFB020', '#22C07A', '#3B82F6', '#A855F7', '#FFFFFF'];
const PANELS = ['#0B0C0F', '#101318', '#151A22', '#1B2430', '#0A1A12', '#1A0E12'];
const SKIP_FIELDS = ['matchId', 'side', 'photo', 'logo', 'logoA', 'logoB'];

export function GraphicEditor({ onClose }: { onClose?: () => void }) {
  const s = useAppState();
  const spec = s.preview;
  const meta = KINDS[spec.kind];
  const [tab, setTab] = useState<'content' | 'style'>('content');
  const [previewPhase, setPreviewPhase] = useState<'in' | 'out' | 'idle'>('idle');
  const [animKey, setAnimKey] = useState(0);
  const match = findMatch(s.matches, spec.fields.matchId);
  const ctx = { teams: s.teams, matches: s.matches };

  const squads = match
    ? [
        { side: 'home' as const, team: teamOr(s.teams, match.homeId) },
        { side: 'away' as const, team: teamOr(s.teams, match.awayId) },
      ]
    : [];

  const textFields = meta.fields.filter(
    (key) =>
      FIELD_META[key] &&
      !SKIP_FIELDS.includes(key as string) &&
      !(spec.kind === 'booking' && (key === 'player' || key === 'number' || key === 'kicker')),
  );
  const imageField = meta.fields.includes('photo')
    ? ('photo' as const)
    : meta.fields.includes('logo')
      ? ('logo' as const)
      : null;

  const bookingPlayers = squads.flatMap((sq) =>
    sq.team.players.map((p) => ({ ...p, side: sq.side })),
  );
  const bookingOptions = [
    { value: '', label: '— escolher —' },
    ...(spec.fields.player && !bookingPlayers.some((p) => p.name === spec.fields.player)
      ? [{ value: spec.fields.player, label: spec.fields.player }]
      : []),
    ...bookingPlayers.map((p) => ({
      value: p.name,
      label: `${squads.find((sq) => sq.side === p.side)?.team.abbr ?? ''} · ${p.number} ${p.name}`,
    })),
  ];

  function playPreview() {
    setPreviewPhase('in');
    setAnimKey((k) => k + 1);
    window.setTimeout(() => setPreviewPhase('idle'), spec.style.animIn + 80);
  }

  function playOut() {
    setPreviewPhase('out');
    setAnimKey((k) => k + 1);
    window.setTimeout(() => setPreviewPhase('idle'), spec.style.animOut + 80);
  }

  return (
    <div className="editor-grid">
      <div className="stack">
        <div className="row-between">
          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              { value: 'content', label: 'Conteúdo' },
              { value: 'style', label: 'Estilo e animação' },
            ]}
          />
          <span className="badge">{meta.label}</span>
        </div>

        {tab === 'content' ? (
          <div className="stack">
            <Field label="Nome do template" hint="Usado na biblioteca e na grelha de emissão.">
              <TextInput value={spec.name} onChange={updatePreviewName} maxLength={60} />
            </Field>

            {(isFootballKind(spec.kind) || spec.fields.matchId) && (
              <Field label="Jogo" hint="Os dados do jogo alimentam este grafismo em direto.">
                <Select
                  value={spec.fields.matchId ?? ''}
                  onChange={(id) => updatePreviewField('matchId', id || undefined)}
                  options={[
                    { value: '', label: '— sem jogo —' },
                    ...s.matches.map((m) => {
                      const home = teamOr(s.teams, m.homeId);
                      const away = teamOr(s.teams, m.awayId);
                      return { value: m.id, label: `${home.name} vs ${away.name} · ${m.competition}` };
                    }),
                  ]}
                />
              </Field>
            )}

            {spec.kind === 'playerProfile' && (
              <div className="form-grid">
                <Field label="Equipa">
                  <Select
                    value={spec.fields.side ?? 'home'}
                    onChange={(side) => updatePreviewField('side', side)}
                    options={[
                      { value: 'home' as const, label: 'Casa' },
                      { value: 'away' as const, label: 'Fora' },
                    ]}
                  />
                </Field>
                <Field label="Escolher jogador">
                  <Select
                    value={spec.fields.name ?? ''}
                    onChange={(name) => {
                      const found = squads
                        .flatMap((sq) =>
                          sq.team.players.map((p) => ({ ...p, side: sq.side })),
                        )
                        .find((p) => p.name === name);
                      updatePreviewFields({
                        name,
                        number: found ? String(found.number) : spec.fields.number,
                        position: found?.position ?? spec.fields.position,
                        photo: found?.photo ?? spec.fields.photo,
                        side: found?.side ?? spec.fields.side,
                      });
                    }}
                    options={[
                      { value: '', label: '— escolher —' },
                      ...squads.flatMap((sq) =>
                        sq.team.players.map((p) => ({
                          value: p.name,
                          label: `${sq.team.abbr} · ${p.number} ${p.name} (${p.position})`,
                        })),
                      ),
                    ]}
                  />
                </Field>
                <Field label="Nome" className="span-2">
                  <TextInput
                    value={spec.fields.name ?? ''}
                    onChange={(v) => updatePreviewField('name', v)}
                    maxLength={FIELD_META.name?.max}
                  />
                </Field>
              </div>
            )}

            {spec.kind === 'substitution' && (
              <div className="form-grid">
                <Field label="Equipa">
                  <Select
                    value={spec.fields.side ?? 'home'}
                    onChange={(side) => updatePreviewField('side', side)}
                    options={[
                      { value: 'home' as const, label: 'Casa' },
                      { value: 'away' as const, label: 'Fora' },
                    ]}
                  />
                </Field>
                <Field label="Jogador que sai">
                  <Select
                    value={spec.fields.playerOut ?? ''}
                    onChange={(v) => updatePreviewField('playerOut', v)}
                    options={[
                      { value: '', label: '— escolher —' },
                      ...squads.flatMap((sq) =>
                        sq.team.players.map((p) => ({ value: p.name, label: `${sq.team.abbr} · ${p.name}` })),
                      ),
                    ]}
                  />
                </Field>
                <Field label="Jogador que entra">
                  <Select
                    value={spec.fields.playerIn ?? ''}
                    onChange={(v) => updatePreviewField('playerIn', v)}
                    options={[
                      { value: '', label: '— escolher —' },
                      ...squads.flatMap((sq) =>
                        sq.team.players.map((p) => ({ value: p.name, label: `${sq.team.abbr} · ${p.name}` })),
                      ),
                    ]}
                  />
                </Field>
              </div>
            )}

            {spec.kind === 'booking' && (
              <div className="form-grid">
                <Field label="Equipa">
                  <Select
                    value={spec.fields.side ?? 'home'}
                    onChange={(side) => updatePreviewField('side', side)}
                    options={[
                      { value: 'home' as const, label: 'Casa' },
                      { value: 'away' as const, label: 'Fora' },
                    ]}
                  />
                </Field>
                <Field label="Cartão">
                  <Select
                    value={spec.fields.kicker ?? 'AMARELO'}
                    onChange={(v) => updatePreviewField('kicker', v)}
                    options={[
                      { value: 'AMARELO', label: 'Amarelo' },
                      { value: 'VERMELHO', label: 'Vermelho' },
                    ]}
                  />
                </Field>
                <Field label="Jogador" className="span-2">
                  <Select
                    value={spec.fields.player ?? ''}
                    onChange={(name) => {
                      const found = bookingPlayers.find((p) => p.name === name);
                      updatePreviewFields({
                        player: name,
                        number: found ? String(found.number) : spec.fields.number,
                        side: found?.side ?? spec.fields.side,
                      });
                    }}
                    options={bookingOptions}
                  />
                </Field>
              </div>
            )}

            <div className="form-grid">
              {textFields.map((key) => {
                const fmeta = FIELD_META[key]!;
                return (
                  <Field
                    key={key}
                    label={fmeta.label}
                    className={fmeta.multiline ? 'span-2' : undefined}
                    max={fmeta.max}
                    count={(spec.fields[key] ?? '').length}
                  >
                    {fmeta.multiline ? (
                      <TextArea
                        value={spec.fields[key] ?? ''}
                        onChange={(v) => updatePreviewField(key, v)}
                        placeholder={fmeta.placeholder}
                        maxLength={fmeta.max}
                        rows={3}
                      />
                    ) : (
                      <TextInput
                        value={spec.fields[key] ?? ''}
                        onChange={(v) => updatePreviewField(key, v)}
                        placeholder={fmeta.placeholder}
                        maxLength={fmeta.max}
                      />
                    )}
                  </Field>
                );
              })}
            </div>

            {imageField && (
              <Field
                label={imageField === 'photo' ? 'Fotografia' : 'Logótipo'}
                hint="PNG com fundo transparente funciona melhor. Máximo 3 MB."
              >
                <div className="row">
                  <label className="btn btn-sm">
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) readImage(file, (data) => updatePreviewField(imageField, data));
                        e.currentTarget.value = '';
                      }}
                    />
                    Carregar imagem
                  </label>
                  {spec.fields[imageField] ? (
                    <>
                      <img
                        src={spec.fields[imageField]}
                        alt=""
                        style={{ height: 34, maxWidth: 90, objectFit: 'contain' }}
                      />
                      <Button size="sm" variant="ghost" onClick={() => updatePreviewField(imageField, undefined)}>
                        Remover
                      </Button>
                    </>
                  ) : (
                    <span className="field-hint">Sem imagem</span>
                  )}
                </div>
              </Field>
            )}
          </div>
        ) : (
          <div className="stack">
            <div className="form-block">
              <h4>Cor editorial</h4>
              <ColorInput
                value={spec.style.accent}
                onChange={(v) => updatePreviewStyle({ accent: v })}
                presets={ACCENTS}
              />
              <h4>Fundo dos painéis</h4>
              <ColorInput
                value={spec.style.panel}
                onChange={(v) => updatePreviewStyle({ panel: v })}
                presets={PANELS}
              />
            </div>

            <div className="form-block">
              <h4>Tipografia e escala</h4>
              <Field label="Família tipográfica">
                <Select
                  value={spec.style.font}
                  onChange={(font) => updatePreviewStyle({ font })}
                  options={[
                    { value: 'sans' as const, label: 'Grotesk (padrão)' },
                    { value: 'condensed' as const, label: 'Condensada desportiva' },
                    { value: 'serif' as const, label: 'Editorial serif' },
                    { value: 'mono' as const, label: 'Mono' },
                  ]}
                />
              </Field>
              <Field label="Tamanho do texto">
                <Range
                  value={spec.style.scale}
                  onChange={(v) => updatePreviewStyle({ scale: v })}
                  min={0.7}
                  max={1.4}
                  step={0.01}
                  suffix="×"
                />
              </Field>
              <div className="row-between">
                <span className="field-hint">Amostra tipográfica</span>
                <span style={{ fontFamily: fontStack(spec.style.font), fontWeight: 800, fontSize: 13 }}>
                  DIRETO · 0123
                </span>
              </div>
            </div>

            <div className="form-block">
              <h4>Posição no ecrã</h4>
              <Field label="Horizontal">
                <Range value={spec.style.x} onChange={(v) => updatePreviewStyle({ x: v })} min={-400} max={400} suffix=" px" />
              </Field>
              <Field label="Vertical">
                <Range value={spec.style.y} onChange={(v) => updatePreviewStyle({ y: v })} min={-400} max={400} suffix=" px" />
              </Field>
              <Button size="sm" variant="ghost" onClick={() => updatePreviewStyle({ x: 0, y: 0 })}>
                Repor posição
              </Button>
            </div>

            <div className="form-block">
              <h4>Animação</h4>
              <Field label="Entrada">
                <Range value={spec.style.animIn} onChange={(v) => updatePreviewStyle({ animIn: v })} min={80} max={1600} step={20} suffix=" ms" />
              </Field>
              <Field label="Saída">
                <Range value={spec.style.animOut} onChange={(v) => updatePreviewStyle({ animOut: v })} min={80} max={1600} step={20} suffix=" ms" />
              </Field>
              <Field label="Saída automática" hint="0 = o grafismo fica no ar até CLEAR.">
                <Range value={spec.style.hold} onChange={(v) => updatePreviewStyle({ hold: v })} min={0} max={30} suffix=" s" />
              </Field>
              <div className="row">
                <Button size="sm" icon="play" onClick={playPreview}>
                  Ver entrada
                </Button>
                <Button size="sm" icon="stop" onClick={playOut}>
                  Ver saída
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="editor-preview">
        <div className="monitor is-program">
          <div className="monitor-head">
            <span className="monitor-label">PREVIEW</span>
            <span className="badge">{meta.label}</span>
          </div>
          <ScaleBox className="monitor-screen">
            <Stage mode="preview" safeArea={s.settings.safeArea} safeMargin={s.settings.safeMargin}>
              <Graphic
                key={`${animKey}-${spec.id}`}
                spec={spec}
                ctx={ctx}
                phase={previewPhase}
              />
            </Stage>
          </ScaleBox>
          <div className="monitor-foot">
            <span>{spec.style.hold > 0 ? `Saída automática ${spec.style.hold}s` : 'Sai apenas com CLEAR'}</span>
            <span>{(spec.style.animIn / 1000).toFixed(2)}s in</span>
          </div>
        </div>
        <div className="editor-actions">
          <Button variant="primary" icon="take" onClick={takePreview} title="Colocar no ar">
            TAKE
          </Button>
          <Button
            icon="save"
            onClick={() => savePreviewAsTemplate(false)}
            title="Guardar no template ativo ou criar novo"
          >
            Guardar
          </Button>
          <Button onClick={() => savePreviewAsTemplate(true)}>Guardar como novo</Button>
          {onClose && (
            <Button variant="ghost" onClick={onClose}>
              Fechar
            </Button>
          )}
        </div>
        <p className="field-hint">
          O preview nunca altera o grafismo que está no ar. Só TAKE o coloca em emissão.
        </p>
      </div>
    </div>
  );
}

export function EditorModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal
      title="Composição e estilo"
      subtitle="Edite à vontade — a emissão em curso não é afetada."
      onClose={onClose}
      wide
    >
      <GraphicEditor onClose={onClose} />
    </Modal>
  );
}

