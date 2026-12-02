import { useSyncExternalStore } from 'react';
import type {
  AppState,
  Asset,
  GraphicFields,
  GraphicKind,
  GraphicSpec,
  GraphicStyle,
  Match,
  MatchEvent,
  MatchPeriod,
  NewsItem,
  PersistedState,
  ProgramGraphic,
  RenderContext,
  Settings,
  Team,
  Template,
} from './types';
import { BASE_STYLE, KINDS, makeSpec, normalizeSpec, uid } from './registry';
import { CLUB_LOGOS, DEFAULT_SETTINGS, buildDemoState } from './defaults';
import { loadPersisted, savePersisted, writeStoredProgram, writeStoredSettings } from './db';
import { createChannel, type BusMessage, type Channel } from './bus';
import { getLastMessageAt, getLink, markHello, markPong, setOffline, setSupported } from './link';
import { clamp, deepClone, findMatch, matchMinute, matchSeconds, uid as utilUid } from './util';

const VERSION = 8;

let state: AppState = {
  ...buildDemoState(),
  ready: false,
  storage: '—',
  program: null,
  lastProgram: null,
  toast: null,
};

const listeners = new Set<() => void>();
let channel: Channel | null = null;
let started = false;
let saveTimer: number | undefined;
let phaseTimer: number | undefined;
let holdTimer: number | undefined;
let toastTimer: number | undefined;
let toastSeq = 0;
let seq = 0;

export function getState(): AppState {
  return state;
}

export function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getState);
}

function emit() {
  listeners.forEach((l) => l());
}

function commit(
  patch: Partial<AppState> | ((s: AppState) => Partial<AppState>),
  opts: { save?: boolean; publish?: boolean; live?: boolean } = {},
) {
  const resolved = typeof patch === 'function' ? patch(state) : patch;
  let next: AppState = { ...state, ...resolved };
  let programChanged = next.program !== state.program;

  if (opts.live && next.program?.live && next.program.spec.fields.matchId) {
    const exists = next.matches.some((m) => m.id === next.program?.spec.fields.matchId);
    if (exists) {
      next = {
        ...next,
        program: {
          ...next.program,
          ctx: { teams: next.teams, matches: next.matches },
        },
      };
      programChanged = true;
    }
  }

  state = next;
  emit();
  if (opts.save !== false) scheduleSave();
  if (programChanged && opts.publish !== false) publishProgram();
}

function persistable(s: AppState): PersistedState {
  const {
    ready: _ready,
    storage: _storage,
    toast: _toast,
    program,
    lastProgram,
    ...rest
  } = s;
  return { ...rest, program: program ?? null, lastProgram: lastProgram ?? null };
}

function scheduleSave() {
  if (!state.ready) return;
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    void saveNow();
  }, 400);
}

export async function saveNow(): Promise<void> {
  try {
    const mode = await savePersisted(persistable(state));
    if (mode !== state.storage) commit({ storage: mode }, { save: false, publish: false });
  } catch (err) {
    console.error('[store] save failed', err);
    notify('Não foi possível guardar os dados', 'error');
  }
}

function publishProgram() {
  writeStoredProgram(state.program);
  channel?.post({ type: 'program', program: state.program, seq: ++seq });
}

function publishSettings() {
  writeStoredSettings(state.settings);
  channel?.post({ type: 'settings', settings: state.settings });
}

function postSync() {
  channel?.post({
    type: 'sync',
    program: state.program ? { ...state.program, phase: 'idle' } : null,
    settings: state.settings,
    seq: ++seq,
  });
}

function handleMessage(msg: BusMessage) {
  switch (msg.type) {
    case 'hello':
      markHello();
      postSync();
      break;
    case 'pong':
      markPong();
      break;
    case 'request-sync':
      postSync();
      break;
    default:
      break;
  }
}

function renderCtx(s: AppState = state): RenderContext {
  return { teams: deepClone(s.teams), matches: deepClone(s.matches) };
}

function startPhaseTimer(duration: number, revision: number, phase: 'in' | 'out') {
  window.clearTimeout(phaseTimer);
  phaseTimer = window.setTimeout(() => {
    const p = state.program;
    if (!p || p.revision !== revision) return;
    if (phase === 'in' && p.phase === 'in') {
      commit({ program: { ...p, phase: 'idle' } }, { save: false, live: false });
    }
    if (phase === 'out' && p.phase === 'out') {
      commit({ program: null }, { save: true, live: false });
    }
  }, Math.max(40, duration + 40));
}

function scheduleHold() {
  window.clearTimeout(holdTimer);
  const p = state.program;
  if (!p || !p.spec.style.hold || p.spec.style.hold <= 0) return;
  holdTimer = window.setTimeout(() => {
    if (state.program?.revision === p.revision) clearAll(false);
  }, p.spec.style.hold * 1000);
}

/** Restore persisted data, start the local bus and the output watchdog. */
export async function initStore(): Promise<void> {
  if (started) return;
  started = true;
  const reset = buildDemoState();
  const base: AppState = {
    ...reset,
    version: VERSION,
    ready: true,
    storage: 'IndexedDB',
    program: null,
    lastProgram: null,
    toast: null,
  };

  let merged = base;
  try {
    const res = await loadPersisted();
    merged = mergeLoaded(base, res.state);
    merged = { ...merged, storage: res.mode, ready: true };
  } catch (err) {
    console.error('[store] load failed', err);
    merged = { ...base, storage: 'Memória (sem armazenamento)' };
  }

  state = merged;
  try {
    channel = createChannel('control', handleMessage);
    setSupported(channel.broadcastChannel);
  } catch (err) {
    console.error('[store] channel failed', err);
    setSupported(false);
  }

  emit();
  publishSettings();
  if (state.program) {
    commit({ program: { ...state.program, phase: 'idle' } }, { save: true, publish: true });
  }

  window.setInterval(() => {
    channel?.post({ type: 'ping', at: Date.now() });
    const link = getLink();
    if (link.online && Date.now() - getLastMessageAt() > 4200) setOffline();
  }, 1000);

  window.addEventListener('beforeunload', () => {
    try {
      if (state.program) writeStoredProgram(state.program);
    } catch {
      // ignore
    }
  });

  scheduleSave();
}

function mergeLoaded(base: AppState, raw: unknown): AppState {
  if (!raw || typeof raw !== 'object') return base;
  const data = raw as Record<string, unknown>;
  const next: AppState = { ...base };

  if (Array.isArray(data.teams)) next.teams = data.teams as Team[];
  if (Array.isArray(data.matches)) {
    next.matches = (data.matches as Match[]).map((m) => ({
      ...m,
      clock: { ...(m.clock ?? {}), running: false, startedAt: 0 },
      events: Array.isArray(m.events) ? m.events : [],
      stats: m.stats ?? base.matches[0].stats,
      table: Array.isArray(m.table) ? m.table : base.matches[0].table,
      fixtures: Array.isArray(m.fixtures) ? m.fixtures : base.matches[0].fixtures,
    }));
  }
  if (Array.isArray(data.news)) next.news = data.news as NewsItem[];
  if (Array.isArray(data.templates)) {
    const templates = (data.templates as unknown[])
      .map((t) => {
        const spec = normalizeSpec(t, 'custom');
        if (!spec) return null;
        const rawT = t as Partial<Template>;
        return {
          ...spec,
          category: rawT.category ?? KINDS[spec.kind].category,
          favorite: !!rawT.favorite,
          custom: !!rawT.custom,
          updatedAt: rawT.updatedAt ?? Date.now(),
        } as Template;
      })
      .filter((t): t is Template => !!t);
    next.templates = templates.length ? templates : base.templates;

    // Upgrades get the newly shipped templates once, matched by name so the
    // user's own edits, deletions and duplicates are left untouched.
    const storedVersion = typeof data.version === 'number' ? data.version : 0;
    if (storedVersion < VERSION) {
      const known = new Set(next.templates.map((t) => t.name.trim().toLowerCase()));
      const additions = base.templates.filter((t) => !known.has(t.name.trim().toLowerCase()));
      if (additions.length) next.templates = [...additions, ...next.templates];

      // Football templates saved before the match picker existed had no match
      // attached, so their thumbnails showed the "sem jogo" placeholder.
      const fallbackMatch = next.matches[0]?.id;
      if (fallbackMatch) {
        next.templates = next.templates.map((t) =>
          KINDS[t.kind].category === 'football' && !t.fields.matchId
            ? { ...t, fields: { ...t.fields, matchId: fallbackMatch } }
            : t,
        );
      }

      // Give the stock clubs their crests, without touching uploaded ones.
      next.teams = next.teams.map((t) =>
        !t.logo && CLUB_LOGOS[t.id] ? { ...t, logo: CLUB_LOGOS[t.id] } : t,
      );
    }
  }
  if (Array.isArray(data.rundown)) {
    next.rundown = (data.rundown as unknown[])
      .map((s) => normalizeSpec(s))
      .filter((s): s is GraphicSpec => !!s);
  }
  if (Array.isArray(data.assets)) next.assets = data.assets as Asset[];
  if (data.settings && typeof data.settings === 'object') {
    const rawSettings = data.settings as Partial<Settings>;
    next.settings = {
      ...DEFAULT_SETTINGS,
      ...rawSettings,
      shortcuts: { ...DEFAULT_SETTINGS.shortcuts, ...(rawSettings.shortcuts ?? {}) },
    };
  }
  const preview = normalizeSpec(data.preview, 'lowerThird');
  if (preview) next.preview = preview;
  if (typeof data.activeTemplateId === 'string' || data.activeTemplateId === null) {
    next.activeTemplateId = data.activeTemplateId as string | null;
  }
  if (typeof data.safeOnAir === 'boolean') next.safeOnAir = data.safeOnAir;
  if (typeof data.nextIndex === 'number') next.nextIndex = data.nextIndex;
  const programRaw = data.program as ProgramGraphic | null | undefined;
  if (programRaw && programRaw.spec) {
    const spec = normalizeSpec(programRaw.spec);
    if (spec) {
      next.program = {
        spec,
        ctx: {
          teams: (programRaw.ctx?.teams as Team[]) ?? next.teams,
          matches: (programRaw.ctx?.matches as Match[]) ?? next.matches,
        },
        phase: 'idle',
        live: programRaw.live !== false,
        revision: (programRaw.revision ?? 0) + 1,
        takenAt: programRaw.takenAt ?? Date.now(),
      };
    }
  }
  if (data.lastProgram && (data.lastProgram as ProgramGraphic).spec) {
    const last = data.lastProgram as ProgramGraphic;
    const spec = normalizeSpec(last.spec);
    if (spec) next.lastProgram = { ...last, spec, phase: 'idle' };
  }
  return next;
}

/* ------------------------------------------------------------------ */
/* Notifications                                                       */
/* ------------------------------------------------------------------ */

export function notify(text: string, tone: 'ok' | 'warn' | 'error' = 'ok') {
  toastSeq += 1;
  const toast = { id: toastSeq, text, tone };
  commit({ toast }, { save: false, publish: false });
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    commit({ toast: null }, { save: false, publish: false });
  }, 3600);
}

export function dismissToast() {
  window.clearTimeout(toastTimer);
  commit({ toast: null }, { save: false, publish: false });
}

/* ------------------------------------------------------------------ */
/* Preview + program                                                   */
/* ------------------------------------------------------------------ */

export function loadSpec(spec: GraphicSpec, templateId: string | null = null) {
  const next = { ...deepClone(spec), id: utilUid() };
  commit({ preview: next, activeTemplateId: templateId });
}

export function loadTemplate(t: Template) {
  loadSpec(t, t.id);
  notify(`Template no preview: ${t.name}`);
}

export function loadNewsToPreview(item: NewsItem) {
  loadSpec(
    { id: utilUid(), name: item.label, kind: item.kind, fields: item.fields, style: item.style },
    null,
  );
  notify(`Notícia carregada no preview: ${item.label}`);
}

export function updatePreviewField(key: keyof GraphicFields, value: string | undefined) {
  commit((s) => ({
    preview: { ...s.preview, fields: { ...s.preview.fields, [key]: value } },
  }));
}

export function updatePreviewFields(patch: Partial<GraphicFields>) {
  commit((s) => ({ preview: { ...s.preview, fields: { ...s.preview.fields, ...patch } } }));
}

export function updatePreviewStyle(patch: Partial<GraphicStyle>) {
  commit((s) => ({ preview: { ...s.preview, style: { ...s.preview.style, ...patch } } }));
}

export function updatePreviewName(name: string) {
  commit((s) => ({ preview: { ...s.preview, name } }));
}

function buildProgram(spec: GraphicSpec, revision: number, phase: 'in' | 'idle'): ProgramGraphic {
  return {
    spec: deepClone(spec),
    ctx: renderCtx(),
    phase,
    live: true,
    revision,
    takenAt: Date.now(),
  };
}

/** Put a spec on air immediately (used by TAKE on cards, rundown and preview). */
export function airSpec(spec: GraphicSpec, opts: { previewCopy?: boolean } = {}) {
  const revision = (state.program?.revision ?? 0) + 1;
  const program = buildProgram(spec, revision, 'in');
  commit({
    program,
    lastProgram: state.program ?? state.lastProgram,
    preview: opts.previewCopy === false ? state.preview : deepClone(spec),
  });
  startPhaseTimer(program.spec.style.animIn, revision, 'in');
  scheduleHold();
  notify(`No ar: ${program.spec.name}`);
}

export function takePreview() {
  airSpec({ ...deepClone(state.preview), id: utilUid() });
}

export function replayProgram() {
  if (!state.program) {
    notify('Nada no ar para reproduzir', 'warn');
    return;
  }
  const revision = state.program.revision + 1;
  commit({ program: { ...state.program, phase: 'in', revision } });
  startPhaseTimer(state.program.spec.style.animIn, revision, 'in');
  notify('Animação de entrada reproduzida');
}

/** Animate the live graphic out and remove it. */
export function clearAll(cut = false) {
  window.clearTimeout(holdTimer);
  const program = state.program;
  if (!program) {
    notify('Saída já limpa', 'warn');
    return;
  }
  window.clearTimeout(phaseTimer);
  if (cut || program.phase === 'out') {
    commit({ program: null, lastProgram: program });
    return;
  }
  commit({ program: { ...program, phase: 'out' }, lastProgram: program });
  startPhaseTimer(program.spec.style.animOut, program.revision, 'out');
}

export function stopProgram() {
  clearAll(false);
}

/** CLEAR with the SAFE ON AIR confirmation step. */
export function requestClear() {
  if (!state.program) {
    notify('A saída já está limpa', 'warn');
    return;
  }
  if (state.safeOnAir) {
    commit({ confirmClear: true });
    return;
  }
  clearAll(false);
}

export function confirmClearNow() {
  commit({ confirmClear: false });
  clearAll(false);
}

export function cancelConfirm() {
  commit({ confirmClear: false });
}

export function emergencyClear() {
  window.clearTimeout(phaseTimer);
  window.clearTimeout(holdTimer);
  const program = state.program;
  if (!program) {
    notify('A saída já está limpa', 'warn');
    return;
  }
  commit({ program: null, lastProgram: program });
  notify('EMERGÊNCIA · todos os grafismos removidos', 'warn');
}

export function setProgramLive(live: boolean) {
  commit((s) => (s.program ? { program: { ...s.program, live } } : {}));
  notify(live ? 'Dados em direto ligados ao grafismo' : 'Dados em direto congelados', 'warn');
}

export function setSafeOnAir(value: boolean) {
  commit({ safeOnAir: value });
  notify(
    value
      ? 'SAFE ON AIR ativo · CLEAR pede confirmação'
      : 'SAFE ON AIR desligado',
    value ? 'warn' : 'ok',
  );
}

export function selectRundown(index: number) {
  const item = state.rundown[index];
  if (!item) return;
  commit({ nextIndex: index });
  loadSpec(item, null);
}

export function nextRundown() {
  if (!state.rundown.length) {
    notify('A grelha está vazia', 'warn');
    return;
  }
  const index = state.nextIndex % state.rundown.length;
  const item = state.rundown[index];
  commit({ nextIndex: (index + 1) % state.rundown.length });
  loadSpec(item, null);
  notify(`NEXT: ${item.name}`);
}

export function addPreviewToRundown() {
  const item: GraphicSpec = { ...deepClone(state.preview), id: utilUid(), name: state.preview.name };
  commit((s) => ({ rundown: [...s.rundown, item] }));
  notify('Adicionado à grelha de emissão');
}

export function removeRundown(id: string) {
  commit((s) => ({
    rundown: s.rundown.filter((r) => r.id !== id),
    nextIndex: Math.max(0, Math.min(s.nextIndex, s.rundown.length - 2)),
  }));
}

export function moveRundown(id: string, dir: -1 | 1) {
  commit((s) => {
    const index = s.rundown.findIndex((r) => r.id === id);
    if (index < 0) return {};
    const target = index + dir;
    if (target < 0 || target >= s.rundown.length) return {};
    const rundown = [...s.rundown];
    const [item] = rundown.splice(index, 1);
    rundown.splice(target, 0, item);
    return { rundown };
  });
}

/* ------------------------------------------------------------------ */
/* Templates                                                           */
/* ------------------------------------------------------------------ */

export function savePreviewAsTemplate(asNew = false) {
  const spec = state.preview;
  const activeId = state.activeTemplateId;
  if (activeId && !asNew) {
    commit((s) => ({
      templates: s.templates.map((t) =>
        t.id === activeId
          ? {
              ...t,
              name: spec.name,
              kind: spec.kind,
              fields: deepClone(spec.fields),
              style: deepClone(spec.style),
              category: KINDS[spec.kind].category,
              updatedAt: Date.now(),
            }
          : t,
      ),
    }));
    notify('Template atualizado');
    return;
  }
  const t: Template = {
    ...deepClone(spec),
    id: uid(),
    category: KINDS[spec.kind].category,
    custom: true,
    updatedAt: Date.now(),
  };
  commit((s) => ({ templates: [t, ...s.templates], activeTemplateId: t.id, preview: { ...spec, name: t.name } }));
  notify(asNew ? 'Guardado como novo template' : 'Template guardado na biblioteca');
}

export function addTemplate(t: Template) {
  commit((s) => ({
    templates: [t, ...s.templates],
    activeTemplateId: t.id,
    preview: { ...deepClone(t), id: utilUid() },
  }));
  notify('Template criado');
}

export function duplicateTemplate(id: string) {
  const source = state.templates.find((t) => t.id === id);
  if (!source) return;
  const copy: Template = {
    ...deepClone(source),
    id: utilUid(),
    name: `${source.name} (cópia)`,
    custom: true,
    favorite: false,
    updatedAt: Date.now(),
  };
  commit((s) => ({ templates: [copy, ...s.templates] }));
  notify('Template duplicado');
}

export function deleteTemplate(id: string) {
  commit((s) => ({
    templates: s.templates.filter((t) => t.id !== id),
    activeTemplateId: s.activeTemplateId === id ? null : s.activeTemplateId,
  }));
  notify('Template eliminado');
}

export function toggleFavorite(id: string) {
  commit((s) => ({
    templates: s.templates.map((t) => (t.id === id ? { ...t, favorite: !t.favorite } : t)),
  }));
}

export function exportTemplate(t: Template | GraphicSpec): string {
  return JSON.stringify(
    { app: 'broadcast-studio', type: 'template', exportedAt: new Date().toISOString(), template: t },
    null,
    2,
  );
}

export function importTemplate(text: string): boolean {
  try {
    const data = JSON.parse(text) as { template?: unknown };
    const spec = normalizeSpec(data.template ?? data, 'custom');
    if (!spec) throw new Error('template inválido');
    const t: Template = {
      ...spec,
      name: `${spec.name} (importado)`,
      category: KINDS[spec.kind].category,
      custom: true,
      updatedAt: Date.now(),
    };
    commit((s) => ({ templates: [t, ...s.templates] }));
    notify('Template importado');
    return true;
  } catch (err) {
    console.error('[import]', err);
    notify('Ficheiro de template inválido', 'error');
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* News                                                                */
/* ------------------------------------------------------------------ */

export function saveNewsFromPreview(label?: string) {
  const item: NewsItem = {
    id: utilUid(),
    label: label || state.preview.name,
    kind: state.preview.kind,
    fields: deepClone(state.preview.fields),
    style: deepClone(state.preview.style),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  commit((s) => ({ news: [item, ...s.news] }));
  notify('Notícia guardada na biblioteca');
}

export function updateNews(id: string, patch: Partial<NewsItem>) {
  commit((s) => ({
    news: s.news.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n)),
  }));
}

export function deleteNews(id: string) {
  commit((s) => ({ news: s.news.filter((n) => n.id !== id) }));
  notify('Notícia removida');
}

export function addNewsToRundown(id: string) {
  const item = state.news.find((n) => n.id === id);
  if (!item) return;
  const spec: GraphicSpec = {
    id: utilUid(),
    name: item.label,
    kind: item.kind,
    fields: deepClone(item.fields),
    style: deepClone(item.style),
  };
  commit((s) => ({ rundown: [...s.rundown, spec] }));
  notify('Notícia adicionada à grelha');
}

/* ------------------------------------------------------------------ */
/* Football                                                            */
/* ------------------------------------------------------------------ */

export function upsertTeam(team: Team) {
  commit(
    (s) => ({
      teams: s.teams.some((t) => t.id === team.id)
        ? s.teams.map((t) => (t.id === team.id ? team : t))
        : [...s.teams, team],
    }),
    { live: true },
  );
  notify('Equipa guardada');
}

export function deleteTeam(id: string) {
  if (state.teams.length <= 1) {
    notify('É necessária pelo menos uma equipa', 'warn');
    return;
  }
  commit({ teams: state.teams.filter((t) => t.id !== id) }, { live: true });
  notify('Equipa eliminada');
}

export function upsertMatch(match: Match) {
  commit(
    (s) => ({
      matches: s.matches.some((m) => m.id === match.id)
        ? s.matches.map((m) => (m.id === match.id ? match : m))
        : [...s.matches, match],
    }),
    { live: true },
  );
}

export function createMatch(homeId: string, awayId: string, competition = 'NOVO JOGO', venue = ''): string {
  const match: Match = {
    id: utilUid(),
    competition,
    venue,
    homeId,
    awayId,
    homeScore: 0,
    awayScore: 0,
    period: 'PRE',
    clock: { running: false, baseSeconds: 0, startedAt: 0 },
    events: [],
    stats: {
      possessionA: 50,
      possessionB: 50,
      shotsA: 0,
      shotsB: 0,
      onTargetA: 0,
      onTargetB: 0,
      cornersA: 0,
      cornersB: 0,
      foulsA: 0,
      foulsB: 0,
      yellowA: 0,
      yellowB: 0,
      redA: 0,
      redB: 0,
    },
    table: state.matches[0]?.table ?? [],
    fixtures: state.matches[0]?.fixtures ?? [],
    updatedAt: Date.now(),
  };
  commit((s) => ({ matches: [...s.matches, match] }), { live: true });
  notify('Jogo criado');
  return match.id;
}

export function deleteMatch(id: string) {
  if (state.matches.length <= 1) {
    notify('É necessário pelo menos um jogo', 'warn');
    return;
  }
  commit({ matches: state.matches.filter((m) => m.id !== id) }, { live: true });
  notify('Jogo eliminado');
}

export function updateMatch(id: string, updater: (m: Match) => Match) {
  commit(
    (s) => ({
      matches: s.matches.map((m) =>
        m.id === id ? { ...updater(m), updatedAt: Date.now() } : m,
      ),
    }),
    { live: true },
  );
}

export function patchMatch(id: string, patch: Partial<Match>) {
  updateMatch(id, (m) => ({ ...m, ...patch }));
}

export function setScore(id: string, home: number, away: number) {
  updateMatch(id, (m) => ({
    ...m,
    homeScore: clamp(home, 0, 99),
    awayScore: clamp(away, 0, 99),
  }));
}

export function adjustScore(id: string, side: 'home' | 'away', delta: number) {
  updateMatch(id, (m) => ({
    ...m,
    homeScore: clamp(side === 'home' ? m.homeScore + delta : m.homeScore, 0, 99),
    awayScore: clamp(side === 'away' ? m.awayScore + delta : m.awayScore, 0, 99),
  }));
}

export function clockStart(id: string) {
  updateMatch(id, (m) => {
    if (m.clock.running) return m;
    const period: MatchPeriod = m.period === 'PRE' ? '1H' : m.period === 'FT' ? '2H' : m.period;
    return { ...m, period, clock: { running: true, baseSeconds: m.clock.baseSeconds, startedAt: Date.now() } };
  });
}

export function clockPause(id: string) {
  updateMatch(id, (m) => ({
    ...m,
    clock: { running: false, baseSeconds: Math.round(matchSeconds(m)), startedAt: 0 },
  }));
}

export function clockReset(id: string) {
  updateMatch(id, (m) => ({ ...m, clock: { running: false, baseSeconds: 0, startedAt: 0 } }));
}

export function setClockMinute(id: string, minute: number) {
  updateMatch(id, (m) => ({
    ...m,
    clock: {
      running: m.clock.running,
      baseSeconds: Math.max(0, Math.round(minute)) * 60,
      startedAt: m.clock.running ? Date.now() : 0,
    },
  }));
}

export function clockAdjust(id: string, deltaSeconds: number) {
  updateMatch(id, (m) => {
    const base = Math.round(matchSeconds(m)) + deltaSeconds;
    return {
      ...m,
      clock: m.clock.running
        ? { running: true, baseSeconds: Math.max(0, base), startedAt: Date.now() }
        : { running: false, baseSeconds: Math.max(0, base), startedAt: 0 },
    };
  });
}

export function setPeriod(id: string, period: MatchPeriod) {
  updateMatch(id, (m) => ({
    ...m,
    period,
    clock:
      period === 'FT' || period === 'HT'
        ? { running: false, baseSeconds: Math.round(matchSeconds(m)), startedAt: 0 }
        : m.clock,
  }));
}

export function addEvent(id: string, event: Omit<MatchEvent, 'id'>) {
  let created = '';
  updateMatch(id, (m) => {
    created = utilUid();
    return { ...m, events: [...m.events, { ...event, id: created }] };
  });
  return created;
}

export function deleteEvent(matchId: string, eventId: string) {
  updateMatch(matchId, (m) => ({ ...m, events: m.events.filter((e) => e.id !== eventId) }));
}

export function addFixture(matchId: string, fixture: { date: string; time: string; home: string; away: string; venue?: string }) {
  updateMatch(matchId, (m) => ({
    ...m,
    fixtures: [...m.fixtures, { ...fixture, id: utilUid() }],
  }));
}

export function removeFixture(matchId: string, fixtureId: string) {
  updateMatch(matchId, (m) => ({ ...m, fixtures: m.fixtures.filter((f) => f.id !== fixtureId) }));
}

export function updateTable(matchId: string, rows: Match['table']) {
  updateMatch(matchId, (m) => ({ ...m, table: rows }));
}

/* ------------------------------------------------------------------ */
/* Assets, settings, export                                            */
/* ------------------------------------------------------------------ */

export function addAsset(name: string, data: string) {
  const asset: Asset = { id: utilUid(), name, data, createdAt: Date.now() };
  commit((s) => ({ assets: [asset, ...s.assets] }));
  notify('Imagem adicionada à biblioteca');
  return asset.id;
}

export function deleteAsset(id: string) {
  commit((s) => ({ assets: s.assets.filter((a) => a.id !== id) }));
}

export function updateSettings(patch: Partial<Settings>) {
  commit((s) => ({ settings: { ...s.settings, ...patch } }));
  publishSettings();
}

export function setOutputMode(mode: Settings['outputMode']) {
  updateSettings({ outputMode: mode });
}

export function exportData(): string {
  return JSON.stringify(
    { app: 'broadcast-studio', type: 'backup', exportedAt: new Date().toISOString(), ...persistable(state) },
    null,
    2,
  );
}

export function importData(text: string): boolean {
  try {
    const data = JSON.parse(text) as Record<string, unknown>;
    if (data.type === 'template' || data.template) return importTemplate(text);
    if (data.app !== 'broadcast-studio') throw new Error('formato desconhecido');
    const merged = mergeLoaded(state, data);
    commit({
      teams: merged.teams,
      matches: merged.matches,
      news: merged.news,
      templates: merged.templates,
      rundown: merged.rundown,
      assets: merged.assets,
      settings: merged.settings,
      preview: merged.preview,
      safeOnAir: merged.safeOnAir,
    });
    publishSettings();
    notify('Configuração importada');
    return true;
  } catch (err) {
    console.error('[import]', err);
    notify('Ficheiro de importação inválido', 'error');
    return false;
  }
}

export function resetAll() {
  const demo = buildDemoState();
  commit({
    ...demo,
    program: null,
    lastProgram: null,
    safeOnAir: false,
    confirmClear: false,
    storage: state.storage,
  });
  notify('Dados repostos para a demonstração', 'warn');
}

export function downloadFile(filename: string, content: string, type = 'application/json') {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Convenience helpers used by editors. */
export function previewMatch(): Match | undefined {
  return findMatch(state.matches, state.preview.fields.matchId);
}

export function previewMinute(): number {
  const match = previewMatch();
  return match ? matchMinute(match) : 0;
}

export { makeSpec, BASE_STYLE, KINDS, uid };
