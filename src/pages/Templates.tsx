import { memo, useMemo, useRef, useState } from 'react';
import type { GraphicSpec, RenderContext, Template } from '../core/types';
import {
  addTemplate,
  airSpec,
  deleteTemplate,
  downloadFile,
  duplicateTemplate,
  exportTemplate,
  importTemplate,
  loadTemplate,
  takePreview,
  toggleFavorite,
  useAppState,
} from '../core/store';
import { KINDS, makeSpec } from '../core/registry';
import { Graphic } from '../graphics/Graphic';
import { ScaleBox, Stage } from '../graphics/Stage';
import { Button, Card, SectionTitle, TextInput } from '../ui/components';
import { Icon } from '../ui/icons';
import { EditorModal } from '../ui/Editor';

const Thumb = memo(function Thumb({ spec, ctx }: { spec: GraphicSpec; ctx: RenderContext }) {
  return (
    <ScaleBox>
      <Stage mode="preview">
        <Graphic spec={spec} ctx={ctx} phase="idle" />
      </Stage>
    </ScaleBox>
  );
});

type Filter = 'all' | 'news' | 'football' | 'custom' | 'fav';

export function TemplatesPage() {
  const s = useAppState();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);
  const ctx = useMemo(() => ({ teams: s.teams, matches: s.matches }), [s.teams, s.matches]);

  const templates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return s.templates.filter((t) => {
      if (filter === 'fav' && !t.favorite) return false;
      if (filter !== 'all' && filter !== 'fav' && t.category !== filter) return false;
      if (q && !`${t.name} ${KINDS[t.kind].label}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [s.templates, filter, query]);

  function edit(template: Template) {
    loadTemplate(template);
    setEditing(true);
  }

  function createCustom() {
    const template: Template = {
      ...makeSpec('custom', {}, {}, 'Novo grafismo'),
      category: 'custom',
      custom: true,
      updatedAt: Date.now(),
    };
    addTemplate(template);
    setEditing(true);
  }

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Biblioteca gráfica</span>
          <h2>Templates</h2>
          <p>
            Todos os grafismos disponíveis, organizados por categoria. Editar nunca afeta o que está
            no ar.
          </p>
        </div>
        <div className="row">
          <input
            ref={importRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                const reader = new FileReader();
                reader.onload = () => importTemplate(String(reader.result));
                reader.readAsText(file);
              }
              e.currentTarget.value = '';
            }}
          />
          <Button icon="upload" onClick={() => importRef.current?.click()}>
            Importar
          </Button>
          <Button icon="plus" variant="primary" onClick={createCustom}>
            Novo template
          </Button>
        </div>
      </div>

      <Card>
        <div className="row-between" style={{ marginBottom: 16, gap: 16 }}>
          <div className="chips">
            {(
              [
                ['all', 'Todos'],
                ['news', 'Notícias'],
                ['football', 'Futebol'],
                ['custom', 'Personalizados'],
                ['fav', 'Favoritos'],
              ] as [Filter, string][]
            ).map(([value, label]) => (
              <button
                key={value}
                className={`chip ${filter === value ? 'is-active' : ''}`}
                onClick={() => setFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <div style={{ width: 260 }}>
            <TextInput value={query} onChange={setQuery} placeholder="Procurar template…" />
          </div>
        </div>

        {templates.length === 0 ? (
          <div className="empty">
            <b>Sem templates neste filtro</b>
            <p>Crie um novo template ou limpe a pesquisa.</p>
          </div>
        ) : (
          <div className="thumb-grid">
            {templates.map((t) => (
              <article className="thumb-card" key={t.id}>
                <Thumb spec={t} ctx={ctx} />
                <div className="thumb-meta">
                  <div style={{ minWidth: 0 }}>
                    <b>{t.name}</b>
                    <span>
                      {KINDS[t.kind].label} · {t.category === 'news' ? 'Notícias' : t.category === 'football' ? 'Futebol' : 'Personalizado'}
                    </span>
                  </div>
                  <button
                    className={`icon-btn ${t.favorite ? 'is-starred' : ''}`}
                    title="Favorito"
                    onClick={() => toggleFavorite(t.id)}
                  >
                    <Icon name="star" size={15} />
                  </button>
                </div>
                <div className="thumb-actions">
                  <Button size="sm" onClick={() => edit(t)}>
                    EDIT
                  </Button>
                  <Button size="sm" onClick={() => loadTemplate(t)}>
                    PREVIEW
                  </Button>
                  <Button size="sm" variant="primary" onClick={() => airSpec(t)}>
                    TAKE
                  </Button>
                  <span className="spacer" />
                  <button
                    className="icon-btn"
                    title="Duplicar"
                    onClick={() => duplicateTemplate(t.id)}
                  >
                    <Icon name="copy" size={15} />
                  </button>
                  <button
                    className="icon-btn"
                    title="Exportar template"
                    onClick={() =>
                      downloadFile(
                        `${t.name.toLowerCase().replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'template'}.json`,
                        exportTemplate(t),
                      )
                    }
                  >
                    <Icon name="download" size={15} />
                  </button>
                  <button
                    className="icon-btn is-danger"
                    title="Eliminar"
                    onClick={() => {
                      if (window.confirm(`Eliminar o template "${t.name}"?`)) deleteTemplate(t.id);
                    }}
                  >
                    <Icon name="trash" size={15} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </Card>

      <div className="grid-2" style={{ marginTop: 16 }}>
        <Card>
          <SectionTitle
            title="Editor de templates"
            eyebrow="Composição"
            right={
              <Button size="sm" variant="primary" icon="take" onClick={takePreview}>
                TAKE
              </Button>
            }
          />
          <p className="hint" style={{ color: 'var(--muted-2)', fontSize: 12 }}>
            Abra qualquer template em EDIT para alterar texto, cores, tipografia, tamanho, posição,
            logótipos, imagens e tempos de animação. As alterações são guardadas localmente e podem ser
            exportadas em JSON.
          </p>
        </Card>
        <Card>
          <SectionTitle title="Resumo da biblioteca" eyebrow="Estado" />
          <div className="kv">
            <div className="kv-row">
              <span>Total</span>
              <b>{s.templates.length}</b>
            </div>
            <div className="kv-row">
              <span>Favoritos</span>
              <b>{s.templates.filter((t) => t.favorite).length}</b>
            </div>
            <div className="kv-row">
              <span>Personalizados</span>
              <b>{s.templates.filter((t) => t.custom).length}</b>
            </div>
          </div>
        </Card>
      </div>

      {editing && <EditorModal onClose={() => setEditing(false)} />}
    </>
  );
}
