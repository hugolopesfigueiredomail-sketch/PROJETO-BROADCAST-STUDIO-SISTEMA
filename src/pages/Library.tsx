import { useRef, useState } from 'react';
import {
  addAsset,
  addNewsToRundown,
  deleteAsset,
  deleteNews,
  downloadFile,
  exportData,
  importData,
  loadNewsToPreview,
  notify,
  updatePreviewField,
  useAppState,
} from '../core/store';
import { KINDS } from '../core/registry';
import { Button, Card, EmptyState, SectionTitle, Tabs } from '../ui/components';
import { Icon } from '../ui/icons';
import { readImage } from '../ui/image';

type Tab = 'media' | 'news' | 'teams';

export function LibraryPage() {
  const s = useAppState();
  const [tab, setTab] = useState<Tab>('media');
  const uploadRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Conteúdos</span>
          <h2>Biblioteca</h2>
          <p>
            Imagens, notícias e equipas ficam guardadas localmente neste computador. Nenhum ficheiro
            sai do browser.
          </p>
        </div>
        <div className="row">
          <input
            ref={uploadRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              files.forEach((file) => readImage(file, (data) => addAsset(file.name.slice(0, 40), data)));
              e.currentTarget.value = '';
            }}
          />
          <Button icon="upload" onClick={() => uploadRef.current?.click()}>
            Carregar imagem
          </Button>
        </div>
      </div>

      <Card>
        <div className="row-between" style={{ marginBottom: 16 }}>
          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              { value: 'media', label: `Imagens (${s.assets.length})` },
              { value: 'news', label: `Notícias (${s.news.length})` },
              { value: 'teams', label: `Equipas (${s.teams.length})` },
            ]}
          />
          <span className="hint" style={{ color: 'var(--muted-2)', fontSize: 11 }}>
            Armazenamento: {s.storage}
          </span>
        </div>

        {tab === 'media' &&
          (s.assets.length === 0 ? (
            <EmptyState
              icon="image"
              title="Sem imagens"
              hint="Carregue logótipos de clubes, fotografias de jogadores ou marcas da estação."
              action={
                <Button size="sm" icon="upload" onClick={() => uploadRef.current?.click()}>
                  Carregar imagem
                </Button>
              }
            />
          ) : (
            <div className="asset-grid">
              {s.assets.map((asset) => (
                <div className="asset-card" key={asset.id}>
                  <div className="asset-preview">
                    <img src={asset.data} alt={asset.name} />
                  </div>
                  <div className="asset-foot">
                    <span title={asset.name}>{asset.name}</span>
                    <button
                      className="icon-btn"
                      title="Usar como logótipo no preview"
                      onClick={() => {
                        const supports =
                          s.preview.fields.logo !== undefined ||
                          ['lowerThird', 'liveReport', 'custom'].includes(s.preview.kind);
                        if (!supports) {
                          notify('Este template não tem campo de logótipo', 'warn');
                          return;
                        }
                        updatePreviewField('logo', asset.data);
                        notify('Logótipo aplicado ao preview');
                      }}
                    >
                      <Icon name="edit" size={14} />
                    </button>
                    <button
                      className="icon-btn is-danger"
                      title="Eliminar imagem"
                      onClick={() => deleteAsset(asset.id)}
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ))}

        {tab === 'news' &&
          (s.news.length === 0 ? (
            <EmptyState icon="news" title="Sem notícias guardadas" hint="Guarde notícias a partir do módulo Notícias." />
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
                  <button className="icon-btn is-danger" onClick={() => deleteNews(item.id)} title="Eliminar">
                    <Icon name="trash" size={15} />
                  </button>
                </div>
              ))}
            </div>
          ))}

        {tab === 'teams' && (
          <div className="asset-grid">
            {s.teams.map((team) => (
              <div className="asset-card" key={team.id}>
                <div className="asset-preview" style={{ background: `radial-gradient(circle at 50% 40%, ${team.primary}33, #0c0f14 70%)` }}>
                  {team.logo ? (
                    <img src={team.logo} alt={team.name} />
                  ) : (
                    <span style={{ fontSize: 26, fontWeight: 800, letterSpacing: '0.06em' }}>{team.abbr}</span>
                  )}
                </div>
                <div className="asset-foot">
                  <span title={team.name}>{team.name}</span>
                  <span className="mini-label">{team.players.length} jog.</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="grid-2" style={{ marginTop: 16 }}>
        <Card>
          <SectionTitle
            title="Cópia de segurança"
            eyebrow="Dados locais"
            hint="Exporta templates, notícias, equipas, jogos e definições num único ficheiro JSON."
          />
          <div className="row">
            <Button
              icon="download"
              onClick={() => downloadFile(`grafix-air-${new Date().toISOString().slice(0, 10)}.json`, exportData())}
            >
              Exportar tudo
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
          </div>
        </Card>
        <Card>
          <SectionTitle title="Capacidade" eyebrow="Sessão" />
          <div className="kv">
            <div className="kv-row">
              <span>Imagens</span>
              <b>{s.assets.length}</b>
            </div>
            <div className="kv-row">
              <span>Templates</span>
              <b>{s.templates.length}</b>
            </div>
            <div className="kv-row">
              <span>Armazenamento</span>
              <b>{s.storage}</b>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}
