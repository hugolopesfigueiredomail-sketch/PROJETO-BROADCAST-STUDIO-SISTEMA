import type { Match, MatchStats, SportSide, TableRow, Team } from './types';

export function uid(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function deepClone<T>(value: T): T {
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(value);
    } catch {
      // fall through to JSON
    }
  }
  return JSON.parse(JSON.stringify(value)) as T;
}

export function matchSeconds(match: Match, now = Date.now()): number {
  const { clock } = match;
  if (!clock.running) return clock.baseSeconds;
  const elapsed = Math.max(0, (now - clock.startedAt) / 1000);
  return clock.baseSeconds + elapsed;
}

export function matchMinute(match: Match, now = Date.now()): number {
  return Math.floor(matchSeconds(match, now) / 60);
}

export function minuteLabel(match: Match, now = Date.now()): string {
  if (match.period === 'HT') return 'INT';
  if (match.period === 'FT') return 'FT';
  if (match.period === 'PRE') return 'PRÉ';
  return `${clamp(matchMinute(match, now), 0, 130)}'`;
}

export function clockLabel(match: Match, now = Date.now()): string {
  const total = Math.floor(matchSeconds(match, now));
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function findTeam(teams: Team[], id: string): Team | undefined {
  return teams.find((t) => t.id === id);
}

export function teamOr(teams: Team[], id: string): Team {
  return (
    findTeam(teams, id) ?? {
      id: 'unknown',
      name: 'Equipa',
      short: 'Equipa',
      abbr: 'TBD',
      primary: '#2A2E36',
      secondary: '#FFFFFF',
      formation: '4-3-3',
      players: [],
    }
  );
}

export function findMatch(matches: Match[], id?: string): Match | undefined {
  if (!id) return matches[0];
  return matches.find((m) => m.id === id) ?? matches[0];
}

export function totalGoals(stats: MatchStats): number {
  return stats.shotsA + stats.shotsB;
}

export function gd(row: TableRow): number {
  return row.gf - row.ga;
}

export function sortedTable(rows: TableRow[]): TableRow[] {
  return [...rows].sort((a, b) => b.points - a.points || gd(b) - gd(a) || b.gf - a.gf);
}

export function matchEventsByMinute(match: Match) {
  return [...match.events].sort((a, b) => a.minute - b.minute);
}

/** Coordinates (percent of the pitch) for a formation, GK first. Home attacks upward. */
export function formationPositions(
  formation: string,
  side: SportSide,
): { x: number; y: number }[] {
  const lines = formation
    .split('-')
    .map((n) => parseInt(n, 10))
    .filter((n) => Number.isFinite(n) && n > 0)
    .slice(0, 4);
  const safeLines = lines.length ? lines : [4, 3, 3];
  const positions: { x: number; y: number }[] = [{ x: 50, y: side === 'home' ? 94 : 6 }];
  const depthCount = safeLines.length;
  // Each team is confined to its own half (home 54–84, away 16–46) so markers
  // from the two sides can never sit on top of each other.
  safeLines.forEach((count, lineIndex) => {
    const baseY = depthCount === 1 ? 70 : 84 - (lineIndex * 30) / Math.max(1, depthCount - 1);
    const y = clamp(baseY, 54, 86);
    for (let i = 0; i < count; i += 1) {
      const x = count === 1 ? 50 : 16 + (68 / (count - 1)) * i;
      positions.push({ x, y: side === 'home' ? y : 100 - y });
    }
  });
  // Guarantee 11 markers even when the formation string does not add up to 10.
  while (positions.length < 11) {
    positions.push({ x: 50, y: side === 'home' ? 60 : 40 });
  }
  return positions.slice(0, 11);
}

export function starterXI(team: Team): Team['players'] {
  const starters = team.players.filter((p) => p.starter !== false);
  return (starters.length >= 11 ? starters : team.players).slice(0, 11);
}

export function bench(team: Team): Team['players'] {
  const starters = starterXI(team);
  const ids = new Set(starters.map((p) => p.id));
  return team.players.filter((p) => !ids.has(p.id));
}

export function formatDate(d: Date): string {
  return d.toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function clockTime(d: Date): string {
  return d.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function shortAgo(ms: number): string {
  if (!ms) return '—';
  const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (s < 2) return 'agora';
  if (s < 60) return `há ${s}s`;
  const m = Math.round(s / 60);
  return `há ${m} min`;
}
