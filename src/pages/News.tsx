import { useEffect, useMemo } from 'react';
import {
  addNewsToRundown,
  addPreviewToRundown,
  airSpec,
  deleteNews,
  loadNewsToPreview,
  loadSpec,
  saveNewsFromPreview,
  savePreviewAsTemplate,
  requestClear,
  takePreview,
  updatePreviewField,
  updatePreviewStyle,
  useAppState,
} from '../core/store';
import { FIELD_META, KINDS, NEWS_KINDS, makeSpec } from '../core/registry';
import type { GraphicKind } from '../core/types';
import { Button, Card, Field, SectionTitle, TextArea, TextInput } from '../ui/components';
import { Monitor } from '../ui/Monitor';
import { Icon } from '../ui/icons';

const TAGS = [
  'BREAKING NEWS',
  'ÚLTIMA HORA',
  'ECONOMIA',
  'POLÍTICA',
  'INTERNACIONAL',
  'DESPORTO',
  'CULTURA',
  'METEOROLOGIA',
];

const ACCENTS = ['#E11D2E', '#FF5A1F', '#FFB020', '#22C07A', '#3B82F6', '#FFFFFF'];
const SKIP = ['matchId', 'side', 'photo', 'logo', 'logoA', 'logoB'];

export function NewsPage() {
  const s = useAppState();
  const spec = s.preview;
  const meta = KINDS[spec.kind];
  const ctx = useMemo(() => ({ teams: s.teams, matches: s.matches }), [s.teams, s.matches]);

  useEffect(() => {
    if (!NEWS_KINDS.includes(spec.kind)) {
      loadSpec(makeSpec('lowerThird'), null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function chooseKind(kind: GraphicKind) {
    loadSpec(makeSpec(kind), null);
  }

  const textFields = meta.fields.filter((k) => FIELD_META[k] && !SKIP.includes(k as string));
  const label = spec.fields.title || spec.fields.name || meta.label;

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Editorial</span>
          <h2>Notícias</h2>
          <p>
            Templates informativos de televisão. Escreva, confirme os limites de caracteres e veja o
            resultado antes de colocar no ar.
          </p>
        </div>
        <div className="row">
          <Button icon="clear" onClick={requestClear}>
            CLEAR
          </Button>
          <Button variant="primary" icon="take" onClick={takePreview}>
            TAKE
          </Button>
        </div>
      </div>

      <div className="news-layout">
        <div className="stack">
          <Card>
            <SectionTitle
              title="Template"
              eyebrow="Grafismo"
              hint="Escolher um template recarrega o preview com os valores de origem."
            />
            <div className="kind-chips">
              {NEWS_KINDS.map((kind) => (
                <button
                  key={kind}
                  className={`chip ${spec.kind === kind ? 'is-active' : ''}`}
                  onClick={() => chooseKind(kind)}
                >
                  {KINDS[kind].label}
                </button>
              ))}
            </div>

            <hr className="sep" />

            <div className="form-grid">
              {textFields.map((key) => {
                const f = FIELD_META[key]!;
                const value = spec.fields[key] ?? '';
                return (
                  <Field
                    key={key}
                    label={f.label}
                    className={f.multiline ? 'span-2' : undefined}
                    count={value.length}
                    max={f.max}
                  >
                    {f.multiline ? (
                      <TextArea
                        value={value}
                        onChange={(v) => updatePreviewField(key, v)}
                        maxLength={f.max}
                        placeholder={f.placeholder}
                        rows={3}
                      />
                    ) : (
                      <TextInput
                        value={value}
                        onChange={(v) => updatePreviewField(key, v)}
                        maxLength={f.max}
                        placeholder={f.placeholder}
                      />
                    )}
                  </Field>
                );
              })}
            </div>

            <hr className="sep" />

            <div className="form-grid">
              <Field label="Categoria editorial" hint="Define a etiqueta apresentada no grafismo.">
                <div className="chips">
                  {TAGS.map((tag) => (
                    <button
                      key={tag}
                      className={`chip ${spec.fields.kicker === tag ? 'is-active' : ''}`}
                      onClick={() => updatePreviewField('kicker', tag)}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="Cor editorial">
                <div className="color-presets">
                  {ACCENTS.map((color) => (
                    <button
                      key={color}
                      className={`preset-dot ${spec.style.accent.toLowerCase() === color.toLowerCase() ? 'is-on' : ''}`}
                      style={{ background: color, width: 24, height: 24 }}
                      onClick={() => updatePreviewStyle({ accent: color })}
                      aria-label={`Cor ${color}`}
                    />
                  ))}
                  <input
                    type="color"
                    value={spec.style.accent}
                    onChange={(e) => updatePreviewStyle({ accent: e.target.value })}
                    style={{ width: 30, height: 26, background: 'transparent', border: 0 }}
                    aria-label="Cor personalizada"
                  />
                </div>
              </Field>
            </div>
          </Card>

          <Card>
            <SectionTitle
              title="Notícias preparadas"
              eyebrow="Biblioteca"
              hint="Guardar mantém o conteúdo para reutilizar em qualquer emissão."
            />
            {s.news.length === 0 ? (
              <div className="empty">
                <b>Sem notícias guardadas</b>
                <p>Prepare uma notícia acima e clique em Guardar notícia.</p>
              </div>
            ) : (
              <div className="news-list">
                {s.news.map((item) => (
                  <div className="news-item" key={item.id}>
                    <span className="rundown-index" style={{ background: item.style.accent, color: '#fff' }}>
                      {item.fields.kicker?.slice(0, 2).toUpperCase() || 'N'}
                    </span>
                    <div className="news-item-body">
                      <b>{item.label}</b>
                      <span>{KINDS[item.kind].label}</span>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => loadNewsToPreview(item)}>
                      PREVIEW
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => addNewsToRundown(item.id)}>
                      GRELHA
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon="trash"
                      onClick={() => deleteNews(item.id)}
                      title="Eliminar notícia"
                    />
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="news-editor-preview">
          <Card>
            <SectionTitle
              title="Preview em tempo real"
              eyebrow="1920 × 1080"
              right={<span className="badge">{meta.label}</span>}
            />
            <Monitor
              spec={spec}
              ctx={ctx}
              label="PREVIEW"
              safeArea={s.settings.safeArea}
              safeMargin={s.settings.safeMargin}
              foot={
                <>
                  <span>{label}</span>
                  <span>{spec.fields.name ? 'Identificação' : 'Editorial'}</span>
                </>
              }
            />
            <div className="stack" style={{ marginTop: 12 }}>
              <div className="row">
                <Button variant="primary" icon="take" onClick={takePreview} full>
                  COLOCAR NO AR
                </Button>
              </div>
              <div className="row">
                <Button
                  size="sm"
                  icon="save"
                  onClick={() => saveNewsFromPreview(String(label))}
                >
                  Guardar notícia
                </Button>
                <Button size="sm" icon="next" onClick={addPreviewToRundown}>
                  Adicionar à grelha
                </Button>
                <Button size="sm" icon="templates" onClick={() => savePreviewAsTemplate(true)}>
                  Guardar template
                </Button>
              </div>
              <p className="field-hint">
                O TAKE envia uma cópia. Continuar a escrever no preview não altera o que está no ar.
              </p>
            </div>
          </Card>

          <Card>
            <SectionTitle title="Grelha de emissão" eyebrow="Ordem" />
            {s.rundown.length === 0 ? (
              <div className="empty">
                <b>Grelha vazia</b>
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
                    <button
                      className="icon-btn"
                      title="Enviar para o ar"
                      onClick={() => airSpec(item)}
                    >
                      <Icon name="take" size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
