import { useMemo, useState } from 'react';
import type {
  GraphicKind,
  GraphicSpec,
  Match,
  MatchEventType,
  MatchPeriod,
  Player,
  SportSide,
  Team,
} from '../core/types';
import { FOOTBALL_KINDS, KINDS, makeSpec } from '../core/registry';
import {
  addEvent,
  addFixture,
  adjustScore,
  airSpec,
  clockAdjust,
  clockPause,
  clockReset,
  clockStart,
  createMatch,
  deleteEvent,
  deleteMatch,
  deleteTeam,
  loadSpec,
  notify,
  patchMatch,
  removeFixture,
  requestClear,
  setPeriod,
  setClockMinute,
  setScore,
  takePreview,
  updateMatch,
  updateTable,
  upsertTeam,
  useAppState,
} from '../core/store';
import { useNow } from '../graphics/useNow';
import { clockLabel, matchMinute, minuteLabel, teamOr, uid } from '../core/util';
import { Graphic } from '../graphics/Graphic';
import { ScaleBox, Stage } from '../graphics/Stage';
import { Button, Card, ColorInput, Field, NumberInput, SectionTitle, Select, Tabs, TextInput } from '../ui/components';
import { Monitor } from '../ui/Monitor';
import { EditorModal } from '../ui/Editor';
import { readImage } from '../ui/image';
import { Icon } from '../ui/icons';

function buildFootballSpec(kind: GraphicKind, match: Match, teams: Team[]): GraphicSpec {
  const home = teamOr(teams, match.homeId);
  const lastGoal = [...match.events].reverse().find((e) => e.type === 'goal' || e.type === 'penalty');
  const spec = makeSpec(kind, { matchId: match.id }, {}, KINDS[kind].label);
  if (kind === 'goal') {
    spec.name = 'Goal';
    spec.fields.player = lastGoal?.player ?? home.players[9]?.name ?? '';
    spec.fields.note = lastGoal?.note ?? '';
  }
  if (kind === 'playerProfile') {
    const p = home.players.find((x) => x.number === 10) ?? home.players[7] ?? home.players[0];
    spec.name = 'Player Profile';
    spec.fields.side = 'home';
    spec.fields.name = p?.name ?? '';
    spec.fields.number = p ? String(p.number) : '';
    spec.fields.position = p?.position ?? '';
    spec.fields.photo = p?.photo;
  }
  if (kind === 'substitution') {
    const bench = home.players.filter((p) => p.starter === false);
    spec.name = 'Substitution';
    spec.fields.playerOut = home.players[10]?.name ?? '';
    spec.fields.playerIn = bench[0]?.name ?? '';
  }
  return spec;
}

function MatchClock({ match }: { match: Match }) {
  const now = useNow(1000, match.clock.running);
  return (
    <div className="clock-display">
      <b>{clockLabel(match, now)}</b>
      <span>
        {minuteLabel(match, now)} · {match.period}
      </span>
      {match.clock.running && <span className="badge badge-red">A CORRER</span>}
    </div>
  );
}

const PERIODS: { value: MatchPeriod; label: string }[] = [
  { value: 'PRE', label: 'Pré-jogo' },
  { value: '1H', label: '1.ª parte' },
  { value: 'HT', label: 'Intervalo' },
  { value: '2H', label: '2.ª parte' },
  { value: 'FT', label: 'Final' },
];

const EVENT_TYPES: { value: MatchEventType; label: string }[] = [
  { value: 'goal', label: 'Golo' },
  { value: 'penalty', label: 'Golo (penálti)' },
  { value: 'ownGoal', label: 'Auto-golo' },
  { value: 'yellow', label: 'Cartão amarelo' },
  { value: 'red', label: 'Cartão vermelho' },
  { value: 'sub', label: 'Substituição' },
  { value: 'ht', label: 'Intervalo' },
  { value: 'ft', label: 'Final' },
];

const STAT_FIELDS: { base: string; label: string }[] = [
  { base: 'possession', label: 'Posse de bola (%)' },
  { base: 'shots', label: 'Remates' },
  { base: 'onTarget', label: 'Remates à baliza' },
  { base: 'corners', label: 'Cantos' },
  { base: 'fouls', label: 'Faltas' },
  { base: 'yellow', label: 'Cartões amarelos' },
  { base: 'red', label: 'Cartões vermelhos' },
];

type DataTab = 'equipas' | 'eventos' | 'stats' | 'tabela' | 'jogos';

export function FootballPage() {
  const s = useAppState();
  const [editMatchId, setEditMatchId] = useState<string>('');
  const [dataTab, setDataTab] = useState<DataTab>('equipas');
  const [editingGraphic, setEditingGraphic] = useState(false);
  const [teamId, setTeamId] = useState<string>('');
  const [ev, setEv] = useState({
    type: 'goal' as MatchEventType,
    minute: 0,
    team: 'home' as SportSide,
    player: '',
    out: '',
  });

  const match = s.matches.find((m) => m.id === editMatchId) ?? s.matches[0];
  const ctx = useMemo(() => ({ teams: s.teams, matches: s.matches }), [s.teams, s.matches]);

  const cards = useMemo(
    () =>
      match
        ? FOOTBALL_KINDS.map((kind) => ({ kind, spec: buildFootballSpec(kind, match, s.teams) }))
        : [],
    [match, s.teams],
  );

  if (!match) {
    return (
      <Card>
        <SectionTitle title="Sem jogos" hint="Crie um jogo para começar." />
      </Card>
    );
  }

  const home = teamOr(s.teams, match.homeId);
  const away = teamOr(s.teams, match.awayId);
  const team = s.teams.find((t) => t.id === teamId) ?? s.teams[0];

  function setStat(key: string, side: 'A' | 'B', value: number) {
    if (!match) return;
    updateMatch(match.id, (m) => ({
      ...m,
      stats: { ...m.stats, [`${key}${side}`]: Math.max(0, value) } as Match['stats'],
    }));
  }

  function patchFixture(fixtureId: string, patch: Partial<Match['fixtures'][number]>) {
    updateMatch(match.id, (m) => ({
      ...m,
      fixtures: m.fixtures.map((f) => (f.id === fixtureId ? { ...f, ...patch } : f)),
    }));
  }

  function addPlayer() {
    if (!team) return;
    const nextNumber = team.players.reduce((max, p) => Math.max(max, p.number), 0) + 1;
    const player: Player = {
      id: uid(),
      name: 'Novo jogador',
      number: nextNumber,
      position: 'MÉDIO',
      starter: false,
    };
    upsertTeam({ ...team, players: [...team.players, player] });
  }

  function updatePlayer(id: string, patch: Partial<Player>) {
    if (!team) return;
    upsertTeam({
      ...team,
      players: team.players.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    });
  }

  function removePlayer(id: string) {
    if (!team) return;
    upsertTeam({ ...team, players: team.players.filter((p) => p.id !== id) });
  }

  function createNewMatch() {
    const id = createMatch(
      s.teams[0]?.id ?? '',
      s.teams[1]?.id ?? s.teams[0]?.id ?? '',
      'NOVO JOGO',
      'ESTÁDIO',
    );
    setEditMatchId(id);
  }

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Desporto</span>
          <h2>Futebol</h2>
          <p>
            Prepare o jogo completo antes da emissão e opere todos os grafismos a partir deste painel.
            O cronómetro e o resultado alimentam os grafismos em direto.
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

      <Card style={{ marginBottom: 16 }}>
        <div className="row-between" style={{ marginBottom: 14, gap: 12 }}>
          <div className="row" style={{ gap: 8 }}>
            <Select
              value={match.id}
              onChange={setEditMatchId}
              options={s.matches.map((m) => ({
                value: m.id,
                label: `${teamOr(s.teams, m.homeId).name} vs ${teamOr(s.teams, m.awayId).name}`,
              }))}
            />
            <Button size="sm" icon="plus" onClick={createNewMatch}>
              Novo jogo
            </Button>
            <Button
              size="sm"
              variant="ghost"
              icon="trash"
              onClick={() => {
                if (window.confirm('Eliminar este jogo?')) deleteMatch(match.id);
              }}
            >
              Eliminar
            </Button>
          </div>
          <span className="badge badge-red">{match.competition || 'JOGO'}</span>
        </div>

        <div className="scoreboard">
          <div className="score-side">
            <TeamBadge team={home} />
            <div style={{ minWidth: 0 }}>
              <b>{home.name}</b>
              <span>{home.formation} · CASA</span>
            </div>
          </div>

          <div className="score-center">
            <button className="icon-btn" onClick={() => adjustScore(match.id, 'home', -1)} title="Menos um golo">
              −
            </button>
            <input
              className="score-num"
              value={match.homeScore}
              inputMode="numeric"
              onChange={(e) => setScore(match.id, Number(e.target.value) || 0, match.awayScore)}
              aria-label="Golos da equipa da casa"
            />
            <span className="score-dash">–</span>
            <input
              className="score-num"
              value={match.awayScore}
              inputMode="numeric"
              onChange={(e) => setScore(match.id, match.homeScore, Number(e.target.value) || 0)}
              aria-label="Golos da equipa de fora"
            />
            <button className="icon-btn" onClick={() => adjustScore(match.id, 'away', 1)} title="Mais um golo">
              +
            </button>
          </div>

          <div className="score-side is-away">
            <div style={{ minWidth: 0 }}>
              <b>{away.name}</b>
              <span>FORA · {away.formation}</span>
            </div>
            <TeamBadge team={away} />
          </div>
        </div>

        <div className="row-between" style={{ marginTop: 14, gap: 14, flexWrap: 'wrap' }}>
          <div className="row" style={{ gap: 10 }}>
            <MatchClock match={match} />
            <Button
              size="sm"
              icon={match.clock.running ? 'stop' : 'play'}
              variant={match.clock.running ? 'outline-danger' : 'success'}
              onClick={() => (match.clock.running ? clockPause(match.id) : clockStart(match.id))}
            >
              {match.clock.running ? 'Pausar' : 'Iniciar'}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => clockAdjust(match.id, -60)}>
              −1'
            </Button>
            <Button size="sm" variant="ghost" onClick={() => clockAdjust(match.id, 60)}>
              +1'
            </Button>
            <Button size="sm" variant="ghost" icon="refresh" onClick={() => clockReset(match.id)}>
              Reset
            </Button>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <div style={{ width: 86 }} title="Minuto de jogo">
              <NumberInput
                value={matchMinute(match)}
                min={0}
                max={130}
                onChange={(minute) => setClockMinute(match.id, minute)}
              />
            </div>
            <Select
              value={match.period}
              onChange={(p) => setPeriod(match.id, p)}
              options={PERIODS}
            />
            <div style={{ width: 230 }}>
              <TextInput
                value={match.competition}
                onChange={(v) => patchMatch(match.id, { competition: v })}
                placeholder="Competição"
                maxLength={48}
              />
            </div>
            <div style={{ width: 240 }}>
              <TextInput
                value={match.venue}
                onChange={(v) => patchMatch(match.id, { venue: v })}
                placeholder="Estádio"
                maxLength={56}
              />
            </div>
          </div>
        </div>
      </Card>

      <div className="football-layout">
        <Card>
          <SectionTitle
            title="Grafismos do jogo"
            eyebrow="11 templates"
            hint="Cada grafismo usa os dados do jogo selecionado."
            right={
              <Button size="sm" variant="ghost" onClick={() => setEditingGraphic(true)}>
                Editar preview
              </Button>
            }
          />
          <div className="graphic-mini-grid">
            {cards.map(({ kind, spec }) => (
              <div className="mini-card" key={kind}>
                <ScaleBox>
                  <Stage mode="preview">
                    <Graphic spec={spec} ctx={ctx} phase="idle" />
                  </Stage>
                </ScaleBox>
                <div className="mini-actions">
                  <span className="mini-label" style={{ flex: 1, alignSelf: 'center' }}>
                    {KINDS[kind].label}
                  </span>
                </div>
                <div className="mini-actions" style={{ paddingTop: 0 }}>
                  <Button size="sm" onClick={() => loadSpec(spec)}>
                    PREVIEW
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    icon="edit"
                    title="Editar este grafismo"
                    onClick={() => {
                      loadSpec(spec);
                      setEditingGraphic(true);
                    }}
                  />
                  <Button size="sm" variant="primary" onClick={() => airSpec(spec)}>
                    TAKE
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="stack">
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
              <Button variant="primary" icon="take" onClick={takePreview} full>
                COLOCAR NO AR
              </Button>
            </div>
            <p className="field-hint" style={{ marginTop: 8 }}>
              Resultado {match.homeScore}–{match.awayScore} · {minuteLabel(match)}
            </p>
          </Card>

          <Card>
            <SectionTitle title="Dados do jogo" eyebrow="Edição" />
            <Tabs
              value={dataTab}
              onChange={setDataTab}
              items={[
                { value: 'equipas', label: 'Equipas' },
                { value: 'eventos', label: 'Eventos' },
                { value: 'stats', label: 'Estatísticas' },
                { value: 'tabela', label: 'Tabela' },
                { value: 'jogos', label: 'Jogos' },
              ]}
            />
            <div className="tab-panel">
              {dataTab === 'equipas' && team && (
                <div className="stack">
                  <div className="row" style={{ gap: 8 }}>
                    <Select
                      value={team.id}
                      onChange={setTeamId}
                      options={s.teams.map((t) => ({ value: t.id, label: t.name }))}
                    />
                    <Button
                      size="sm"
                      icon="plus"
                      onClick={() => {
                        const newTeam: Team = {
                          id: uid(),
                          name: 'Nova equipa',
                          short: 'Nova',
                          abbr: 'NVA',
                          primary: '#3B82F6',
                          secondary: '#FFFFFF',
                          formation: '4-3-3',
                          players: [],
                        };
                        upsertTeam(newTeam);
                        setTeamId(newTeam.id);
                      }}
                    >
                      Nova
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon="trash"
                      onClick={() => {
                        if (s.teams.length > 1 && window.confirm('Eliminar esta equipa?')) deleteTeam(team.id);
                      }}
                    />
                  </div>

                  <div className="form-grid">
                    <Field label="Nome">
                      <TextInput value={team.name} onChange={(v) => upsertTeam({ ...team, name: v })} maxLength={40} />
                    </Field>
                    <Field label="Nome curto">
                      <TextInput value={team.short} onChange={(v) => upsertTeam({ ...team, short: v })} maxLength={20} />
                    </Field>
                    <Field label="Abreviatura">
                      <TextInput value={team.abbr} onChange={(v) => upsertTeam({ ...team, abbr: v.toUpperCase().slice(0, 4) })} maxLength={4} />
                    </Field>
                    <Field label="Formação">
                      <Select
                        value={team.formation}
                        onChange={(v) => upsertTeam({ ...team, formation: v })}
                        options={['4-3-3', '4-4-2', '4-2-3-1', '3-5-2', '3-4-3', '5-3-2'].map((f) => ({ value: f, label: f }))}
                      />
                    </Field>
                    <Field label="Cor principal">
                      <ColorInput value={team.primary} onChange={(v) => upsertTeam({ ...team, primary: v })} />
                    </Field>
                    <Field label="Cor secundária">
                      <ColorInput value={team.secondary} onChange={(v) => upsertTeam({ ...team, secondary: v })} />
                    </Field>
                  </div>

                  <div className="row">
                    <label className="team-logo-edit" title="Carregar logótipo">
                      {team.logo ? <img src={team.logo} alt="" /> : <Icon name="image" size={18} />}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) readImage(file, (data) => upsertTeam({ ...team, logo: data }), 2);
                          e.currentTarget.value = '';
                        }}
                      />
                    </label>
                    <span className="mini-label">Logótipo do clube</span>
                    {team.logo && (
                      <Button size="sm" variant="ghost" onClick={() => upsertTeam({ ...team, logo: undefined })}>
                        Remover
                      </Button>
                    )}
                    <span className="spacer" />
                    <Button size="sm" icon="plus" onClick={addPlayer}>
                      Jogador
                    </Button>
                  </div>

                  <div className="squad-head mini-label">
                    <span>Nº</span>
                    <span>Nome</span>
                    <span>Posição</span>
                    <span>XI</span>
                    <span />
                  </div>
                  <div className="stack" style={{ gap: 6 }}>
                    {team.players.map((p) => (
                      <div className="squad-row" key={p.id}>
                        <NumberInput
                          value={p.number}
                          min={0}
                          max={99}
                          onChange={(v) => updatePlayer(p.id, { number: v })}
                        />
                        <TextInput value={p.name} onChange={(v) => updatePlayer(p.id, { name: v })} maxLength={28} />
                        <TextInput value={p.position} onChange={(v) => updatePlayer(p.id, { position: v.toUpperCase() })} maxLength={24} />
                        <button
                          className={`chip ${p.starter !== false ? 'is-active' : ''}`}
                          style={{ padding: '4px 0', fontSize: 9.5 }}
                          onClick={() => updatePlayer(p.id, { starter: p.starter === false })}
                          title="Titular"
                        >
                          {p.starter !== false ? 'XI' : '—'}
                        </button>
                        <button className="icon-btn is-danger" onClick={() => removePlayer(p.id)} title="Remover">
                          <Icon name="trash" size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {dataTab === 'eventos' && (
                <div className="stack">
                  <div className="form-grid">
                    <Field label="Tipo">
                      <Select value={ev.type} onChange={(type) => setEv({ ...ev, type })} options={EVENT_TYPES} />
                    </Field>
                    <Field label="Minuto">
                      <NumberInput
                        value={ev.minute}
                        min={0}
                        max={130}
                        onChange={(minute) => setEv({ ...ev, minute })}
                      />
                    </Field>
                    <Field label="Equipa">
                      <Select
                        value={ev.team}
                        onChange={(teamSide) => setEv({ ...ev, team: teamSide })}
                        options={[
                          { value: 'home' as const, label: home.abbr },
                          { value: 'away' as const, label: away.abbr },
                        ]}
                      />
                    </Field>
                    <Field label={ev.type === 'sub' ? 'Entra' : 'Jogador'}>
                      <TextInput value={ev.player} onChange={(v) => setEv({ ...ev, player: v })} maxLength={30} />
                    </Field>
                    {ev.type === 'sub' && (
                      <Field label="Sai">
                        <TextInput value={ev.out} onChange={(v) => setEv({ ...ev, out: v })} maxLength={30} />
                      </Field>
                    )}
                  </div>
                  <Button
                    size="sm"
                    icon="plus"
                    onClick={() => {
                      const minute = ev.minute > 0 ? ev.minute : matchMinute(match);
                      if (ev.type === 'sub') {
                        addEvent(match.id, {
                          type: 'sub',
                          minute,
                          team: ev.team,
                          playerIn: ev.player || 'Jogador',
                          playerOut: ev.out || 'Jogador',
                        });
                      } else {
                        addEvent(match.id, { type: ev.type, minute, team: ev.team, player: ev.player });
                      }
                      notify('Evento adicionado');
                      setEv({ ...ev, player: '', out: '', minute: 0 });
                    }}
                  >
                    Adicionar evento
                  </Button>
                  <div className="stack" style={{ gap: 6 }}>
                    {[...match.events].sort((a, b) => a.minute - b.minute).map((e) => (
                      <div className="rundown-item" key={e.id}>
                        <span className="rundown-index">{e.minute}'</span>
                        <div className="news-item-body">
                          <b>{e.player || e.playerIn || EVENT_TYPES.find((t) => t.value === e.type)?.label}</b>
                          <span>
                            {EVENT_TYPES.find((t) => t.value === e.type)?.label} ·{' '}
                            {e.team === 'home' ? home.abbr : away.abbr}
                          </span>
                        </div>
                        <button className="icon-btn is-danger" onClick={() => deleteEvent(match.id, e.id)}>
                          <Icon name="trash" size={14} />
                        </button>
                      </div>
                    ))}
                    {match.events.length === 0 && <p className="field-hint">Sem eventos registados.</p>}
                  </div>
                </div>
              )}

              {dataTab === 'stats' && (
                <div className="form-grid">
                  {STAT_FIELDS.map(({ base, label }) => {
                    const keyA = `${base}A` as keyof Match['stats'];
                    const keyB = `${base}B` as keyof Match['stats'];
                    return (
                      <Field key={base} label={label}>
                        <div className="row" style={{ gap: 6 }}>
                          <NumberInput value={Number(match.stats[keyA]) || 0} onChange={(v) => setStat(base, 'A', v)} />
                          <span className="mini-label">vs</span>
                          <NumberInput value={Number(match.stats[keyB]) || 0} onChange={(v) => setStat(base, 'B', v)} />
                        </div>
                      </Field>
                    );
                  })}
                </div>
              )}

              {dataTab === 'tabela' && (
                <div className="stack">
                  <table className="table data-table">
                    <thead>
                      <tr>
                        <th>Equipa</th>
                        <th>J</th>
                        <th>V</th>
                        <th>E</th>
                        <th>D</th>
                        <th>GM</th>
                        <th>GS</th>
                        <th>Pts</th>
                      </tr>
                    </thead>
                    <tbody>
                      {match.table.map((row, i) => (
                        <tr key={`${row.team}-${i}`}>
                          <td>
                            <input
                              value={row.team}
                              onChange={(e) =>
                                updateTable(
                                  match.id,
                                  match.table.map((r, idx) => (idx === i ? { ...r, team: e.target.value } : r)),
                                )
                              }
                            />
                          </td>
                          {(['played', 'won', 'drawn', 'lost', 'gf', 'ga', 'points'] as const).map((field) => (
                            <td className="num" key={field}>
                              <input
                                value={row[field]}
                                inputMode="numeric"
                                onChange={(e) =>
                                  updateTable(
                                    match.id,
                                    match.table.map((r, idx) =>
                                      idx === i ? { ...r, [field]: Number(e.target.value) || 0 } : r,
                                    ),
                                  )
                                }
                              />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="field-hint">A classificação é partilhada pelos grafismos League Table.</p>
                </div>
              )}

              {dataTab === 'jogos' && (
                <div className="stack">
                  {match.fixtures.map((f) => (
                    <div className="row" key={f.id} style={{ gap: 6 }}>
                      <div style={{ width: 84 }}>
                        <TextInput value={f.date} onChange={(v) => patchFixture(f.id, { date: v })} maxLength={12} />
                      </div>
                      <div style={{ width: 68 }}>
                        <TextInput value={f.time} onChange={(v) => patchFixture(f.id, { time: v })} maxLength={6} />
                      </div>
                      <div style={{ flex: 1, minWidth: 90 }}>
                        <TextInput value={f.home} onChange={(v) => patchFixture(f.id, { home: v })} maxLength={30} />
                      </div>
                      <span className="mini-label">vs</span>
                      <div style={{ flex: 1, minWidth: 90 }}>
                        <TextInput value={f.away} onChange={(v) => patchFixture(f.id, { away: v })} maxLength={30} />
                      </div>
                      <button className="icon-btn is-danger" onClick={() => removeFixture(match.id, f.id)}>
                        <Icon name="trash" size={14} />
                      </button>
                    </div>
                  ))}
                  <Button
                    size="sm"
                    icon="plus"
                    onClick={() =>
                      addFixture(match.id, {
                        date: 'DATA',
                        time: '00:00',
                        home: home.name,
                        away: away.name,
                        venue: match.venue,
                      })
                    }
                  >
                    Adicionar jogo
                  </Button>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      {editingGraphic && <EditorModal onClose={() => setEditingGraphic(false)} />}
    </>
  );
}

function TeamBadge({ team }: { team: Team }) {
  return team.logo ? (
    <img src={team.logo} alt="" style={{ width: 38, height: 38, objectFit: 'contain', flex: '0 0 auto' }} />
  ) : (
    <span
      style={{
        width: 38,
        height: 38,
        borderRadius: 7,
        background: team.primary,
        color: team.secondary,
        display: 'grid',
        placeItems: 'center',
        fontSize: 11,
        fontWeight: 800,
        flex: '0 0 auto',
      }}
    >
      {team.abbr}
    </span>
  );
}
