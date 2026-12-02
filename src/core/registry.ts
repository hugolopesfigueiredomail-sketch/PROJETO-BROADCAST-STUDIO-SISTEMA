import type {
  Category,
  FontId,
  GraphicFields,
  GraphicKind,
  GraphicSpec,
  GraphicStyle,
} from './types';

export const BASE_STYLE: GraphicStyle = {
  accent: '#E11D2E',
  panel: '#0B0C0F',
  ink: '#FFFFFF',
  font: 'sans',
  scale: 1,
  x: 0,
  y: 0,
  animIn: 420,
  animOut: 280,
  hold: 0,
};

export const FONTS: { id: FontId; label: string; stack: string }[] = [
  {
    id: 'sans',
    label: 'Grotesk',
    stack: '"Inter Tight", "Segoe UI", system-ui, -apple-system, sans-serif',
  },
  {
    id: 'condensed',
    label: 'Condensada',
    stack: '"Bahnschrift SemiCondensed", "Bahnschrift", "Arial Narrow", "Roboto Condensed", sans-serif',
  },
  { id: 'serif', label: 'Editorial', stack: 'Georgia, "Times New Roman", serif' },
  { id: 'mono', label: 'Mono', stack: '"Cascadia Mono", Consolas, "Roboto Mono", monospace' },
];

export function fontStack(id: FontId): string {
  return (FONTS.find((f) => f.id === id) ?? FONTS[0]).stack;
}

export type AnimId = 'slide' | 'wipe' | 'pop' | 'drop' | 'rise';

type FieldKey = keyof GraphicFields;

export interface FieldMeta {
  label: string;
  max: number;
  multiline?: boolean;
  placeholder?: string;
}

export const FIELD_META: Partial<Record<FieldKey, FieldMeta>> = {
  kicker: { label: 'Etiqueta (tag)', max: 32, placeholder: 'BREAKING NEWS' },
  title: { label: 'Título', max: 90, placeholder: 'Título principal do grafismo' },
  subtitle: { label: 'Subtítulo', max: 120, placeholder: 'Linha de apoio (opcional)' },
  body: { label: 'Texto', max: 220, multiline: true, placeholder: 'Texto adicional' },
  ticker: { label: 'Texto contínuo', max: 400, multiline: true, placeholder: 'Notícias em contínuo…' },
  name: { label: 'Nome', max: 44, placeholder: 'MARIANA COELHO' },
  role: { label: 'Cargo / função', max: 56, placeholder: 'MINISTRA DO AMBIENTE' },
  location: { label: 'Localização', max: 56, placeholder: 'LISBOA' },
  player: { label: 'Jogador', max: 34, placeholder: 'R. MATOS' },
  playerOut: { label: 'Sai', max: 34, placeholder: 'Jogador que sai' },
  playerIn: { label: 'Entra', max: 34, placeholder: 'Jogador que entra' },
  number: { label: 'Número', max: 3, placeholder: '10' },
  position: { label: 'Posição', max: 30, placeholder: 'MÉDIO OFENSIVO' },
  competition: { label: 'Competição', max: 44, placeholder: 'LIGA ATLÂNTICA' },
  venue: { label: 'Estádio', max: 56, placeholder: 'Estádio do Mar' },
  note: { label: 'Nota', max: 80, placeholder: 'Assistência: L. Braga' },
  footer: { label: 'Rodapé', max: 44, placeholder: 'ALPIARÇA · PORTUGAL' },
  teamA: { label: 'Equipa A', max: 30 },
  teamB: { label: 'Equipa B', max: 30 },
  minute: { label: 'Minuto', max: 8, placeholder: '67' },
};

export interface KindMeta {
  kind: GraphicKind;
  label: string;
  description: string;
  category: Category;
  anim: AnimId;
  fields: FieldKey[];
  defaults: GraphicFields;
  style?: Partial<GraphicStyle>;
}

const NEWS_FIELDS: FieldKey[] = ['kicker', 'title', 'subtitle'];

export const KINDS: Record<GraphicKind, KindMeta> = {
  breaking: {
    kind: 'breaking',
    label: 'Breaking News',
    description: 'Faixa vermelha com headline de última hora.',
    category: 'news',
    anim: 'wipe',
    fields: ['kicker', 'title', 'subtitle'],
    defaults: {
      kicker: 'BREAKING NEWS',
      title: 'GOVERNO APROVA PLANO DE EMERGÊNCIA CLIMÁTICA',
      subtitle: 'Medidas entram em vigor a 1 de janeiro',
    },
  },
  headline: {
    kind: 'headline',
    label: 'Headline',
    description: 'Barra inferior com título e subtítulo.',
    category: 'news',
    anim: 'slide',
    fields: ['kicker', 'title', 'subtitle'],
    defaults: {
      kicker: 'ÚLTIMA HORA',
      title: 'BOLSA NACIONAL FECHA NO VALOR MAIS ALTO DO ANO',
      subtitle: 'Índice ganha 2,4% na sessão de hoje',
    },
  },
  lowerThird: {
    kind: 'lowerThird',
    label: 'Lower Third',
    description: 'Identificação de convidados, jornalistas e entrevistados.',
    category: 'news',
    anim: 'slide',
    fields: ['name', 'role', 'location', 'logo'],
    defaults: {
      name: 'MARIANA COELHO',
      role: 'MINISTRA DO AMBIENTE',
      location: 'LISBOA',
    },
  },
  liveReport: {
    kind: 'liveReport',
    label: 'Live Report',
    description: 'Reportagem em direto com jornalista e localização.',
    category: 'news',
    anim: 'slide',
    fields: ['name', 'role', 'location', 'logo'],
    defaults: {
      name: 'JOÃO SERRA',
      role: 'JORNALISTA',
      location: 'PORTO',
    },
  },
  fullWidth: {
    kind: 'fullWidth',
    label: 'Full Width Headline',
    description: 'Barra horizontal de grande dimensão.',
    category: 'news',
    anim: 'wipe',
    fields: ['kicker', 'title', 'subtitle'],
    style: { scale: 1 },
    defaults: {
      kicker: 'ESPECIAL',
      title: 'CIMEIRA EUROPEIA ADIADA PARA MARÇO',
      subtitle: 'Decisão anunciada ao início da noite',
    },
  },
  ticker: {
    kind: 'ticker',
    label: 'News Ticker',
    description: 'Barra inferior com texto contínuo de notícias.',
    category: 'news',
    anim: 'rise',
    fields: ['kicker', 'ticker'],
    defaults: {
      kicker: 'NOTÍCIAS',
      ticker:
        'Plano de emergência climática aprovado em Conselho de Ministros  ·  Bolsa nacional fecha no valor mais alto do ano  ·  Cimeira europeia adiada para março  ·  Novo troço de metro abre ao público na próxima segunda-feira',
    },
    style: { scale: 1 },
  },
  newsAlert: {
    kind: 'newsAlert',
    label: 'News Alert',
    description: 'Alerta curto e de forte impacto visual.',
    category: 'news',
    anim: 'pop',
    fields: ['kicker', 'title', 'subtitle'],
    defaults: {
      kicker: 'ALERTA',
      title: 'ALERTA METEOROLÓGICO',
      subtitle: 'Vento forte no litoral até às 23h',
    },
  },
  quote: {
    kind: 'quote',
    label: 'Citação',
    description: 'Citação editorial com autor, cargo e logótipo.',
    category: 'news',
    anim: 'rise',
    fields: ['name', 'role', 'body', 'logo'],
    defaults: {
      name: 'MIGUEL TORRES',
      role: 'ANALISTA POLÍTICO',
      body: 'A prioridade tem de ser proteger quem vive nas zonas costeiras. O resto é negociação.',
    },
  },
  keyStat: {
    kind: 'keyStat',
    label: 'Dado em Destaque',
    description: 'Número grande com etiqueta, contexto e fonte.',
    category: 'news',
    anim: 'pop',
    fields: ['kicker', 'title', 'subtitle', 'body'],
    defaults: {
      kicker: 'INFLAÇÃO · NOVEMBRO',
      title: '2,4%',
      subtitle: 'TAXA HOMÓLOGA',
      body: 'Fonte: INE · Dados provisórios',
    },
  },
  sponsor: {
    kind: 'sponsor',
    label: 'Patrocínio',
    description: 'Faixa de patrocinador ou parceiro com logótipo.',
    category: 'news',
    anim: 'wipe',
    fields: ['logo', 'kicker', 'title', 'subtitle'],
    defaults: {
      kicker: 'COM O APOIO DE',
      title: 'ATLÂNTICO ENERGIA',
      subtitle: 'Parceiro oficial da emissão',
    },
  },
  eventSlate: {
    kind: 'eventSlate',
    label: 'Ecrã de Espera',
    description: 'Ecrã cheio para eventos, sessões e momentos antes do início.',
    category: 'news',
    anim: 'wipe',
    fields: ['kicker', 'title', 'subtitle', 'body', 'note', 'footer', 'logo'],
    defaults: {
      kicker: 'ASSEMBLEIA MUNICIPAL DE',
      title: 'ALPIARÇA',
      subtitle: 'A SESSÃO COMEÇA DENTRO DE MOMENTOS',
      body: 'Sessão ordinária · Ordem de trabalhos disponível no Município',
      note: 'CÂMARA MUNICIPAL DE ALPIARÇA',
      footer: 'ALPIARÇA · PORTUGAL',
    },
    style: { animIn: 640, animOut: 380 },
  },
  matchScore: {
    kind: 'matchScore',
    label: 'Match Score',
    description: 'Marcador com equipas, logótipos, resultado e minuto.',
    category: 'football',
    anim: 'drop',
    fields: ['matchId'],
    defaults: {},
  },
  scoreBug: {
    kind: 'scoreBug',
    label: 'Score Bug',
    description: 'Marcador compacto fixo no canto superior esquerdo.',
    category: 'football',
    anim: 'drop',
    fields: ['matchId', 'competition'],
    defaults: {},
  },
  goal: {
    kind: 'goal',
    label: 'Goal',
    description: 'Grafismo de golo com marcador, minuto e resultado.',
    category: 'football',
    anim: 'pop',
    fields: ['matchId', 'player', 'note'],
    defaults: { player: 'R. MATOS', note: 'Assistência: L. Braga' },
  },
  startingXI: {
    kind: 'startingXI',
    label: 'Starting XI',
    description: 'Onze inicial das duas equipas.',
    category: 'football',
    anim: 'wipe',
    fields: ['matchId'],
    defaults: {},
  },
  lineup: {
    kind: 'lineup',
    label: 'Line-up',
    description: 'Formação tática posicionada num campo.',
    category: 'football',
    anim: 'wipe',
    fields: ['matchId'],
    defaults: {},
  },
  matchStats: {
    kind: 'matchStats',
    label: 'Match Stats',
    description: 'Posse, remates, cantos e cartões.',
    category: 'football',
    anim: 'slide',
    fields: ['matchId'],
    defaults: {},
  },
  playerProfile: {
    kind: 'playerProfile',
    label: 'Player Profile',
    description: 'Jogador com fotografia, número e posição.',
    category: 'football',
    anim: 'pop',
    fields: ['matchId', 'side', 'name', 'number', 'position', 'photo'],
    defaults: { side: 'home', name: 'R. MATOS', number: '10', position: 'MÉDIO OFENSIVO' },
  },
  substitution: {
    kind: 'substitution',
    label: 'Substitution',
    description: 'Jogador que entra e jogador que sai.',
    category: 'football',
    anim: 'slide',
    fields: ['matchId', 'side', 'playerOut', 'playerIn'],
    defaults: { playerOut: 'B. TAVARES', playerIn: 'N. VAZ' },
  },
  fullTime: {
    kind: 'fullTime',
    label: 'Full Time',
    description: 'Resultado final com indicação FT.',
    category: 'football',
    anim: 'pop',
    fields: ['matchId'],
    defaults: {},
  },
  leagueTable: {
    kind: 'leagueTable',
    label: 'League Table',
    description: 'Classificação com pontos e diferença de golos.',
    category: 'football',
    anim: 'slide',
    fields: ['matchId'],
    defaults: {},
  },
  fixtures: {
    kind: 'fixtures',
    label: 'Fixtures',
    description: 'Próximos jogos, datas e horas.',
    category: 'football',
    anim: 'slide',
    fields: ['matchId'],
    defaults: {},
  },
  timeline: {
    kind: 'timeline',
    label: 'Match Timeline',
    description: 'Cronologia de golos, cartões e substituições.',
    category: 'football',
    anim: 'rise',
    fields: ['matchId'],
    defaults: {},
  },
  matchPreview: {
    kind: 'matchPreview',
    label: 'Pré-jogo',
    description: 'Apresentação do jogo com equipas, estádio e hora.',
    category: 'football',
    anim: 'drop',
    fields: ['matchId', 'competition', 'venue', 'note'],
    defaults: { note: 'SÁBADO · 20:30' },
  },
  booking: {
    kind: 'booking',
    label: 'Cartão',
    description: 'Cartão amarelo ou vermelho com jogador e minuto.',
    category: 'football',
    anim: 'pop',
    fields: ['matchId', 'side', 'player', 'number', 'note', 'kicker'],
    defaults: {
      side: 'home',
      player: 'T. NUNES',
      number: '6',
      note: 'FALTA TÁTICA',
      kicker: 'AMARELO',
    },
  },
  formGuide: {
    kind: 'formGuide',
    label: 'Form Guide',
    description: 'Forma recente das equipas da classificação.',
    category: 'football',
    anim: 'slide',
    fields: ['matchId', 'competition'],
    defaults: {},
  },
  custom: {
    kind: 'custom',
    label: 'Personalizado',
    description: 'Cartão de texto configurável com cor e logótipo.',
    category: 'custom',
    anim: 'rise',
    fields: ['kicker', 'title', 'subtitle', 'body', 'logo'],
    defaults: {
      kicker: 'PERSONALIZADO',
      title: 'TÍTULO DO GRAFISMO',
      subtitle: 'Subtítulo opcional',
    },
  },
};

export const KIND_LIST: KindMeta[] = Object.values(KINDS);

export const NEWS_KINDS: GraphicKind[] = [
  'breaking',
  'headline',
  'lowerThird',
  'liveReport',
  'fullWidth',
  'ticker',
  'newsAlert',
  'quote',
  'keyStat',
  'sponsor',
  'eventSlate',
];

export const FOOTBALL_KINDS: GraphicKind[] = [
  'matchScore',
  'scoreBug',
  'goal',
  'startingXI',
  'lineup',
  'matchStats',
  'playerProfile',
  'substitution',
  'fullTime',
  'leagueTable',
  'fixtures',
  'timeline',
  'matchPreview',
  'booking',
  'formGuide',
];

export function isFootballKind(kind: GraphicKind): boolean {
  return FOOTBALL_KINDS.includes(kind);
}

export function defaultFields(kind: GraphicKind): GraphicFields {
  return { ...KINDS[kind].defaults };
}

export function makeSpec(
  kind: GraphicKind,
  fields: Partial<GraphicFields> = {},
  style: Partial<GraphicStyle> = {},
  name?: string,
): GraphicSpec {
  return {
    id: uid(),
    name: name ?? KINDS[kind].label,
    kind,
    fields: { ...KINDS[kind].defaults, ...fields },
    style: { ...BASE_STYLE, ...KINDS[kind].style, ...style },
  };
}

export function normalizeSpec(input: unknown, fallbackKind: GraphicKind = 'custom'): GraphicSpec | null {
  if (!input || typeof input !== 'object') return null;
  const raw = input as Partial<GraphicSpec>;
  const kind = (raw.kind && KINDS[raw.kind] ? raw.kind : fallbackKind) as GraphicKind;
  const meta = KINDS[kind];
  return {
    id: typeof raw.id === 'string' ? raw.id : uid(),
    name: typeof raw.name === 'string' && raw.name ? raw.name : meta.label,
    kind,
    fields: { ...meta.defaults, ...(raw.fields && typeof raw.fields === 'object' ? raw.fields : {}) },
    style: { ...BASE_STYLE, ...meta.style, ...(raw.style && typeof raw.style === 'object' ? raw.style : {}) },
  };
}

export function uid(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export { NEWS_FIELDS };
