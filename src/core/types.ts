export type Category = 'news' | 'football' | 'custom';

export type GraphicKind =
  | 'breaking'
  | 'headline'
  | 'lowerThird'
  | 'liveReport'
  | 'fullWidth'
  | 'ticker'
  | 'newsAlert'
  | 'quote'
  | 'keyStat'
  | 'sponsor'
  | 'eventSlate'
  | 'matchScore'
  | 'scoreBug'
  | 'goal'
  | 'startingXI'
  | 'lineup'
  | 'matchStats'
  | 'playerProfile'
  | 'substitution'
  | 'fullTime'
  | 'leagueTable'
  | 'fixtures'
  | 'timeline'
  | 'matchPreview'
  | 'booking'
  | 'formGuide'
  | 'custom';

export type SportSide = 'home' | 'away';

export interface Player {
  id: string;
  name: string;
  number: number;
  position: string;
  photo?: string;
  starter?: boolean;
}

export interface Team {
  id: string;
  name: string;
  short: string;
  abbr: string;
  primary: string;
  secondary: string;
  logo?: string;
  formation: string;
  players: Player[];
}

export type MatchPeriod = 'PRE' | '1H' | 'HT' | '2H' | 'FT';

export type MatchEventType =
  | 'kickoff'
  | 'goal'
  | 'penalty'
  | 'ownGoal'
  | 'yellow'
  | 'red'
  | 'sub'
  | 'ht'
  | 'ft';

export interface MatchEvent {
  id: string;
  type: MatchEventType;
  minute: number;
  team: SportSide;
  player?: string;
  playerIn?: string;
  playerOut?: string;
  note?: string;
}

export interface MatchStats {
  possessionA: number;
  possessionB: number;
  shotsA: number;
  shotsB: number;
  onTargetA: number;
  onTargetB: number;
  cornersA: number;
  cornersB: number;
  foulsA: number;
  foulsB: number;
  yellowA: number;
  yellowB: number;
  redA: number;
  redB: number;
}

export interface TableRow {
  team: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  points: number;
  form?: string;
}

export interface Fixture {
  id: string;
  date: string;
  time: string;
  home: string;
  away: string;
  venue?: string;
}

export interface MatchClock {
  running: boolean;
  baseSeconds: number;
  startedAt: number;
}

export interface Match {
  id: string;
  competition: string;
  venue: string;
  homeId: string;
  awayId: string;
  homeScore: number;
  awayScore: number;
  period: MatchPeriod;
  clock: MatchClock;
  events: MatchEvent[];
  stats: MatchStats;
  table: TableRow[];
  fixtures: Fixture[];
  updatedAt: number;
}

/** Editable text/data fields carried by a graphic template. */
export interface GraphicFields {
  matchId?: string;
  side?: SportSide;
  title?: string;
  subtitle?: string;
  kicker?: string;
  name?: string;
  role?: string;
  location?: string;
  body?: string;
  ticker?: string;
  player?: string;
  playerOut?: string;
  playerIn?: string;
  number?: string;
  position?: string;
  competition?: string;
  venue?: string;
  note?: string;
  footer?: string;
  photo?: string;
  logo?: string;
  logoA?: string;
  logoB?: string;
  teamA?: string;
  teamB?: string;
  scoreA?: string;
  scoreB?: string;
  minute?: string;
}

export type FontId = 'sans' | 'condensed' | 'serif' | 'mono';

export interface GraphicStyle {
  accent: string;
  panel: string;
  ink: string;
  font: FontId;
  scale: number;
  x: number;
  y: number;
  animIn: number;
  animOut: number;
  hold: number;
}

export interface GraphicSpec {
  id: string;
  name: string;
  kind: GraphicKind;
  fields: GraphicFields;
  style: GraphicStyle;
}

export interface Template extends GraphicSpec {
  category: Category;
  favorite?: boolean;
  custom?: boolean;
  updatedAt: number;
}

export interface RenderContext {
  teams: Team[];
  matches: Match[];
}

export type Phase = 'in' | 'idle' | 'out';

export interface ProgramGraphic {
  spec: GraphicSpec;
  ctx: RenderContext;
  phase: Phase;
  live: boolean;
  revision: number;
  takenAt: number;
}

export interface Asset {
  id: string;
  name: string;
  data: string;
  createdAt: number;
}

export interface Shortcuts {
  take: string;
  clear: string;
  play: string;
  stop: string;
  next: string;
  digits: boolean;
}

export interface Settings {
  outputMode: 'green' | 'black' | 'transparent';
  chroma: string;
  safeArea: boolean;
  safeMargin: number;
  outputDiagnostics: boolean;
  fps: 50 | 60;
  shortcuts: Shortcuts;
  autoSave: boolean;
}

export interface LinkState {
  online: boolean;
  lastPongAt: number;
  lastHelloAt: number;
  supported: boolean;
}

export interface AppState {
  version: number;
  ready: boolean;
  storage: string;
  teams: Team[];
  matches: Match[];
  news: NewsItem[];
  templates: Template[];
  rundown: GraphicSpec[];
  assets: Asset[];
  preview: GraphicSpec;
  activeTemplateId: string | null;
  program: ProgramGraphic | null;
  lastProgram: ProgramGraphic | null;
  settings: Settings;
  safeOnAir: boolean;
  confirmClear: boolean;
  nextIndex: number;
  toast: { id: number; text: string; tone: 'ok' | 'warn' | 'error' } | null;
}

export interface NewsItem {
  id: string;
  label: string;
  kind: GraphicKind;
  fields: GraphicFields;
  style: GraphicStyle;
  createdAt: number;
  updatedAt: number;
}

export type PersistedState = Omit<AppState, 'ready' | 'storage' | 'toast' | 'program' | 'lastProgram'> & {
  program?: ProgramGraphic | null;
  lastProgram?: ProgramGraphic | null;
};
