import type {
  Match,
  Team,
  AppState,
  Settings,
  Template,
  MatchStats,
  GraphicFields,
  GraphicStyle,
} from './types';
import { BASE_STYLE, KINDS, makeSpec, uid } from './registry';
import type { GraphicKind } from './types';

const stats = (over: Partial<MatchStats> = {}): MatchStats => ({
  possessionA: 58,
  possessionB: 42,
  shotsA: 14,
  shotsB: 9,
  onTargetA: 6,
  onTargetB: 4,
  cornersA: 7,
  cornersB: 3,
  foulsA: 9,
  foulsB: 12,
  yellowA: 1,
  yellowB: 2,
  redA: 0,
  redB: 0,
  ...over,
});

const TABLE = [
  { team: 'Atlântico FC', played: 12, won: 9, drawn: 2, lost: 1, gf: 27, ga: 11, points: 29, form: 'WWWDW' },
  { team: 'Norte Unido', played: 12, won: 8, drawn: 2, lost: 2, gf: 24, ga: 13, points: 26, form: 'WLWWW' },
  { team: 'Estrela do Sul', played: 12, won: 7, drawn: 3, lost: 2, gf: 21, ga: 14, points: 24, form: 'DWWLD' },
  { team: 'Vila Real SC', played: 12, won: 6, drawn: 3, lost: 3, gf: 19, ga: 16, points: 21, form: 'WWLDW' },
  { team: 'Montijo Atlético', played: 12, won: 5, drawn: 4, lost: 3, gf: 17, ga: 15, points: 19, form: 'DWDLL' },
  { team: 'Ribeira SC', played: 12, won: 4, drawn: 4, lost: 4, gf: 15, ga: 17, points: 16, form: 'LDDWW' },
  { team: 'Serra Clube', played: 12, won: 3, drawn: 3, lost: 6, gf: 12, ga: 20, points: 12, form: 'LLDWL' },
  { team: 'Baía Unida', played: 12, won: 2, drawn: 3, lost: 7, gf: 10, ga: 23, points: 9, form: 'LLLDD' },
];

const FIXTURES = [
  { id: 'fx1', date: '06 DEZ', time: '20:30', home: 'Norte Unido', away: 'Vila Real SC', venue: 'Estádio do Norte' },
  { id: 'fx2', date: '07 DEZ', time: '18:00', home: 'Estrela do Sul', away: 'Atlântico FC', venue: 'Arena do Sul' },
  { id: 'fx3', date: '13 DEZ', time: '16:15', home: 'Atlântico FC', away: 'Montijo Atlético', venue: 'Estádio do Mar' },
  { id: 'fx4', date: '14 DEZ', time: '21:00', home: 'Ribeira SC', away: 'Norte Unido', venue: 'Campo da Ribeira' },
];

function player(name: string, number: number, position: string, starter = true) {
  return { id: uid(), name, number, position, starter };
}

const atlantico: Team = {
  id: 'team-atlantico',
  name: 'Atlântico FC',
  short: 'Atlântico',
  abbr: 'ATL',
  primary: '#1447F0',
  secondary: '#FFFFFF',
  logo: '/clubs/atlantico.svg',
  formation: '4-3-3',
  players: [
    player('G. Salgado', 1, 'GUARDA-REDES'),
    player('R. Viana', 2, 'DEFESA DIREITO'),
    player('M. Cabral', 3, 'DEFESA CENTRAL'),
    player('D. Antunes', 4, 'DEFESA CENTRAL'),
    player('P. Sequeira', 5, 'DEFESA ESQUERDO'),
    player('T. Nunes', 6, 'MÉDIO DEFENSIVO'),
    player('L. Braga', 8, 'MÉDIO CENTRO'),
    player('R. Matos', 10, 'MÉDIO OFENSIVO'),
    player('F. Lobo', 7, 'EXTREMO DIREITO'),
    player('A. Quintela', 9, 'AVANÇADO'),
    player('B. Tavares', 11, 'EXTREMO ESQUERDO'),
    player('H. Melo', 12, 'GUARDA-REDES', false),
    player('S. Aires', 13, 'DEFESA', false),
    player('J. Pires', 14, 'MÉDIO', false),
    player('N. Vaz', 16, 'MÉDIO OFENSIVO', false),
    player('E. Rocha', 17, 'AVANÇADO', false),
  ],
};

const norte: Team = {
  id: 'team-norte',
  name: 'Norte Unido',
  short: 'Norte',
  abbr: 'NOR',
  primary: '#E11D2E',
  secondary: '#0B0C0F',
  logo: '/clubs/norte.svg',
  formation: '4-2-3-1',
  players: [
    player('V. Bastos', 1, 'GUARDA-REDES'),
    player('A. Leite', 2, 'DEFESA DIREITO'),
    player('C. Moura', 3, 'DEFESA CENTRAL'),
    player('R. Amaral', 4, 'DEFESA CENTRAL'),
    player('F. Pinto', 5, 'DEFESA ESQUERDO'),
    player('J. Sá', 6, 'MÉDIO DEFENSIVO'),
    player('D. Faria', 8, 'MÉDIO CENTRO'),
    player('M. Couto', 10, 'MÉDIO OFENSIVO'),
    player('I. Neves', 7, 'EXTREMO DIREITO'),
    player('S. Beja', 11, 'EXTREMO ESQUERDO'),
    player('R. Lemos', 9, 'AVANÇADO'),
    player('P. Dinis', 12, 'GUARDA-REDES', false),
    player('B. Serra', 14, 'MÉDIO', false),
    player('L. Pinho', 15, 'DEFESA', false),
    player('F. Alves', 18, 'AVANÇADO', false),
  ],
};

const estrela: Team = {
  id: 'team-estrela',
  name: 'Estrela do Sul',
  short: 'Estrela',
  abbr: 'ESU',
  primary: '#FFC247',
  secondary: '#12141A',
  logo: '/clubs/estrela.svg',
  formation: '3-5-2',
  players: [
    player('L. Costa', 1, 'GUARDA-REDES'),
    player('P. Gil', 2, 'DEFESA CENTRAL'),
    player('V. Reis', 3, 'DEFESA CENTRAL'),
    player('B. Mata', 4, 'DEFESA CENTRAL'),
    player('H. Lopes', 5, 'ALA ESQUERDO'),
    player('N. Serra', 6, 'MÉDIO CENTRO'),
    player('A. Cordeiro', 7, 'MÉDIO CENTRO'),
    player('J. Vale', 8, 'MÉDIO OFENSIVO'),
    player('G. Rocha', 10, 'ALA DIREITO'),
    player('T. Bastos', 9, 'AVANÇADO'),
    player('F. Sena', 11, 'AVANÇADO'),
    player('M. Duro', 12, 'GUARDA-REDES', false),
    player('C. Pina', 14, 'DEFESA', false),
    player('R. Brito', 16, 'MÉDIO', false),
    player('S. Luz', 19, 'AVANÇADO', false),
  ],
};

const vilaReal: Team = {
  id: 'team-vilareal',
  name: 'Vila Real SC',
  short: 'Vila Real',
  abbr: 'VRS',
  primary: '#22C07A',
  secondary: '#0B0C0F',
  logo: '/clubs/vilareal.svg',
  formation: '4-4-2',
  players: [
    player('D. Pires', 1, 'GUARDA-REDES'),
    player('M. Veloso', 2, 'DEFESA DIREITO'),
    player('J. Cardoso', 3, 'DEFESA CENTRAL'),
    player('A. Nunes', 4, 'DEFESA CENTRAL'),
    player('P. Dias', 5, 'DEFESA ESQUERDO'),
    player('P. Freitas', 6, 'MÉDIO DIREITO'),
    player('R. Gomes', 8, 'MÉDIO CENTRO'),
    player('S. Lobo', 7, 'MÉDIO CENTRO'),
    player('T. Maia', 11, 'MÉDIO ESQUERDO'),
    player('L. Barros', 9, 'AVANÇADO'),
    player('V. Teixeira', 10, 'AVANÇADO'),
    player('A. Sousa', 12, 'GUARDA-REDES', false),
    player('F. Rino', 15, 'DEFESA', false),
    player('K. Melo', 17, 'MÉDIO', false),
  ],
};

/** Crests shipped with the demo clubs; used to backfill older saved teams. */
export const CLUB_LOGOS: Record<string, string> = {
  'team-atlantico': '/clubs/atlantico.svg',
  'team-norte': '/clubs/norte.svg',
  'team-estrela': '/clubs/estrela.svg',
  'team-vilareal': '/clubs/vilareal.svg',
};

const LIVE_MATCH: Match = {
  id: 'match-demo',
  competition: 'LIGA ATLÂNTICA · JORNADA 12',
  venue: 'ESTÁDIO DO MAR · LISBOA',
  homeId: atlantico.id,
  awayId: norte.id,
  homeScore: 2,
  awayScore: 1,
  period: '2H',
  clock: { running: false, baseSeconds: 67 * 60, startedAt: 0 },
  events: [
    { id: uid(), type: 'kickoff', minute: 0, team: 'home' },
    { id: uid(), type: 'goal', minute: 12, team: 'home', player: 'R. Matos', note: 'Assistência: L. Braga' },
    { id: uid(), type: 'yellow', minute: 34, team: 'away', player: 'J. Sá' },
    { id: uid(), type: 'goal', minute: 41, team: 'away', player: 'D. Faria' },
    { id: uid(), type: 'ht', minute: 45, team: 'home', note: '1-1 ao intervalo' },
    { id: uid(), type: 'goal', minute: 58, team: 'home', player: 'T. Nunes', note: 'Remate de fora da área' },
    { id: uid(), type: 'sub', minute: 64, team: 'home', playerOut: 'B. Tavares', playerIn: 'N. Vaz' },
    { id: uid(), type: 'yellow', minute: 66, team: 'home', player: 'T. Nunes' },
  ],
  stats: stats(),
  table: TABLE,
  fixtures: FIXTURES,
  updatedAt: Date.now(),
};

const NEXT_MATCH: Match = {
  id: 'match-cup',
  competition: 'TAÇA ATLÂNTICA · QUARTOS',
  venue: 'ARENA DO SUL · FARO',
  homeId: estrela.id,
  awayId: vilaReal.id,
  homeScore: 0,
  awayScore: 0,
  period: 'PRE',
  clock: { running: false, baseSeconds: 0, startedAt: 0 },
  events: [],
  stats: stats({ possessionA: 50, possessionB: 50, shotsA: 0, shotsB: 0, onTargetA: 0, onTargetB: 0, cornersA: 0, cornersB: 0, foulsA: 0, foulsB: 0, yellowA: 0, yellowB: 0 }),
  table: TABLE,
  fixtures: FIXTURES,
  updatedAt: Date.now(),
};

function templateFrom(
  kind: GraphicKind,
  name: string,
  fields: Partial<GraphicFields> = {},
  style: Partial<GraphicStyle> = {},
): Template {
  const meta = KINDS[kind];
  const withMatch = meta.category === 'football' ? { matchId: 'match-demo', ...fields } : fields;
  const spec = makeSpec(kind, withMatch, style, name);
  return {
    ...spec,
    category: KINDS[kind].category,
    favorite: ['breaking', 'lowerThird', 'matchScore', 'goal'].includes(kind),
    updatedAt: Date.now(),
  };
}

export const DEFAULT_TEMPLATES: Template[] = [
  templateFrom('breaking', 'Breaking News'),
  templateFrom('headline', 'Headline — Economia', {
    title: 'BOLSA NACIONAL FECHA NO VALOR MAIS ALTO DO ANO',
    subtitle: 'Índice ganha 2,4% na sessão de hoje',
  }),
  templateFrom('lowerThird', 'Lower Third — Convidado'),
  templateFrom('liveReport', 'Live Report — Jornalista'),
  templateFrom('fullWidth', 'Full Width — Especial'),
  templateFrom('ticker', 'Ticker — Notícias'),
  templateFrom('newsAlert', 'News Alert — Meteorologia', {
    kicker: 'ALERTA',
    title: 'ALERTA METEOROLÓGICO',
    subtitle: 'Vento forte no litoral até às 23h',
  }, { accent: '#FFB020' }),
  templateFrom('matchScore', 'Match Score — Liga'),
  templateFrom('goal', 'Goal — Marcador'),
  templateFrom('startingXI', 'Starting XI'),
  templateFrom('lineup', 'Line-up — Formação'),
  templateFrom('matchStats', 'Match Stats'),
  templateFrom('playerProfile', 'Player Profile'),
  templateFrom('substitution', 'Substitution'),
  templateFrom('fullTime', 'Full Time'),
  templateFrom('leagueTable', 'League Table'),
  templateFrom('fixtures', 'Fixtures'),
  templateFrom('timeline', 'Match Timeline'),
  templateFrom('custom', 'Cartão Personalizado'),
  // Novos grafismos e variantes editoriais
  templateFrom(
    'lowerThird',
    'Lower Third — Comentador',
    { name: 'PEDRO ALVES', role: 'COMENTADOR DESPORTIVO', location: 'ESTÚDIO 2' },
    { accent: '#3B82F6', font: 'condensed' },
  ),
  templateFrom(
    'lowerThird',
    'Lower Third — Repórter',
    { name: 'ANA RIBEIRO', role: 'REPÓRTER', location: 'BRUXELAS' },
    { accent: '#22C07A' },
  ),
  templateFrom(
    'breaking',
    'Breaking — Economia',
    {
      kicker: 'BREAKING NEWS',
      title: 'INFLAÇÃO DESCE PELO TERCEIRO MÊS CONSECUTIVO',
      subtitle: 'Taxa homóloga fixa-se nos 2,4%',
    },
    { accent: '#FFB020' },
  ),
  templateFrom(
    'headline',
    'Headline — Política',
    {
      kicker: 'POLÍTICA',
      title: 'PARLAMENTO APROVA ORÇAMENTO PARA 2027',
      subtitle: 'Documento segue agora para promulgação',
    },
    { accent: '#3B82F6' },
  ),
  templateFrom(
    'fullWidth',
    'Full Width — Análise',
    {
      kicker: 'ANÁLISE',
      title: 'O QUE MUDA COM O NOVO PLANO CLIMÁTICO',
      subtitle: 'Especialista explica as medidas em vigor',
    },
    { accent: '#FF5A1F', font: 'serif' },
  ),
  templateFrom(
    'ticker',
    'Ticker — Desporto',
    {
      kicker: 'DESPORTO',
      ticker:
        'Atlântico FC vence clássico por 3–1  ·  Liga dos Campeões sorteia oitavos na sexta-feira  ·  Seleção anuncia convocados para o duelo de março  ·  Final da Taça marcada para o Estádio Nacional',
    },
    { accent: '#22C07A' },
  ),
  templateFrom('quote', 'Citação — Análise', {
    name: 'MIGUEL TORRES',
    role: 'ANALISTA POLÍTICO',
    body: 'A prioridade tem de ser proteger quem vive nas zonas costeiras. O resto é negociação.',
  }, { accent: '#A855F7' }),
  templateFrom('keyStat', 'Dado em Destaque — Inflação', {
    kicker: 'INFLAÇÃO · NOVEMBRO',
    title: '2,4%',
    subtitle: 'TAXA HOMÓLOGA',
    body: 'Fonte: INE · Dados provisórios',
  }, { accent: '#FFB020' }),
  templateFrom('sponsor', 'Patrocínio — Parceiro', {
    kicker: 'COM O APOIO DE',
    title: 'ATLÂNTICO ENERGIA',
    subtitle: 'Parceiro oficial da emissão',
  }),
  templateFrom('matchPreview', 'Pré-jogo — Liga', { note: 'SÁBADO · 20:30' }),
  templateFrom('matchPreview', 'Pré-jogo — Taça', {
    matchId: 'match-cup',
    note: 'QUARTAS · 18:00',
  }),
  templateFrom('booking', 'Cartão — Amarelo', {
    side: 'home',
    player: 'T. Nunes',
    number: '6',
    note: 'FALTA TÁTICA',
    kicker: 'AMARELO',
  }),
  templateFrom('booking', 'Cartão — Vermelho', {
    side: 'away',
    player: 'J. Sá',
    number: '6',
    note: 'FALTA GRAVE',
    kicker: 'VERMELHO',
  }),
  templateFrom('formGuide', 'Form Guide — Liga'),
  templateFrom('matchScore', 'Match Score — Taça', { matchId: 'match-cup' }),
  templateFrom('scoreBug', 'Score Bug — Topo Esquerdo', {
    competition: 'LIGA ATLÂNTICA · JORNADA 12',
  }),
  templateFrom(
    'eventSlate',
    'Assembleia Municipal de Alpiarça',
    {
      kicker: 'ASSEMBLEIA MUNICIPAL DE',
      title: 'ALPIARÇA',
      subtitle: 'A SESSÃO COMEÇA DENTRO DE MOMENTOS',
      body: 'Assembleia Municipal 2025–2029 · Sessão ordinária',
      note: 'MUNICÍPIO DE ALPIARÇA',
      footer: 'ALPIARÇA · PORTUGAL',
      logo: '/alpiarca-logo.png',
    },
    { accent: '#C9A227', animIn: 640, animOut: 380 },
  ),
];

export const DEFAULT_SETTINGS: Settings = {
  outputMode: 'green',
  chroma: '#00B140',
  safeArea: true,
  safeMargin: 5,
  outputDiagnostics: false,
  fps: 50,
  shortcuts: {
    take: 'Space',
    clear: 'Escape',
    play: 'KeyP',
    stop: 'KeyS',
    next: 'KeyN',
    digits: true,
  },
  autoSave: true,
};

export function buildDemoState(): Omit<AppState, 'ready' | 'storage' | 'toast' | 'program' | 'lastProgram'> {
  const preview = makeSpec('lowerThird', DEFAULT_TEMPLATES[2].fields, DEFAULT_TEMPLATES[2].style, 'Lower Third — Convidado');
  return {
    version: 3,
    teams: [atlantico, norte, estrela, vilaReal],
    matches: [LIVE_MATCH, NEXT_MATCH],
    news: [
      {
        id: uid(),
        label: 'Breaking — Cimeira climática',
        kind: 'breaking',
        fields: {
          kicker: 'BREAKING NEWS',
          title: 'GOVERNO APROVA PLANO DE EMERGÊNCIA CLIMÁTICA',
          subtitle: 'Medidas entram em vigor a 1 de janeiro',
        },
        style: { ...BASE_STYLE },
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      {
        id: uid(),
        label: 'Headline — Mercados',
        kind: 'headline',
        fields: {
          kicker: 'ÚLTIMA HORA',
          title: 'BOLSA NACIONAL FECHA NO VALOR MAIS ALTO DO ANO',
          subtitle: 'Índice ganha 2,4% na sessão de hoje',
        },
        style: { ...BASE_STYLE },
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      {
        id: uid(),
        label: 'Lower Third — Ministra do Ambiente',
        kind: 'lowerThird',
        fields: { name: 'MARIANA COELHO', role: 'MINISTRA DO AMBIENTE', location: 'LISBOA' },
        style: { ...BASE_STYLE },
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      {
        id: uid(),
        label: 'Live — Porto',
        kind: 'liveReport',
        fields: { name: 'JOÃO SERRA', role: 'JORNALISTA', location: 'PORTO' },
        style: { ...BASE_STYLE },
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    ],
    templates: DEFAULT_TEMPLATES,
    rundown: [
      { ...preview, id: uid(), name: 'Lower Third — Convidado' },
      { ...makeSpec('matchScore', { matchId: 'match-demo' }, {}, 'Match Score — Atlântico x Norte'), id: uid() },
      { ...makeSpec('breaking', {}, {}, 'Breaking — Plano climático'), id: uid() },
    ],
    assets: [],
    preview,
    activeTemplateId: DEFAULT_TEMPLATES[2].id,
    settings: { ...DEFAULT_SETTINGS },
    safeOnAir: false,
    confirmClear: false,
    nextIndex: 0,
  };
}
