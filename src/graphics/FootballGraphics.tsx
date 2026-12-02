import type { GraphicFields, Match, Team } from '../core/types';
import { clockLabel, formationPositions, minuteLabel, starterXI, teamOr } from '../core/util';
import { useNow } from './useNow';
import { MissingMatch, TeamLogo, goalSide, type RendererProps } from './rendererTypes';

function teamOf(match: Match, side: 'home' | 'away', home: Team, away: Team): Team {
  return side === 'home' ? home : away;
}

export function ScoreBug({ fields, match, home, away }: RendererProps) {
  const now = useNow(1000, !!match?.clock.running);
  if (!match || !home || !away) return <MissingMatch />;
  return (
    <div className="g-sb">
      <div className="g-sb-comp">{fields.competition || match.competition}</div>
      <div className="g-sb-main">
        <div className="g-sb-team">
          <TeamLogo team={home} size={38} />
          <b>{home.abbr}</b>
        </div>
        <div className="g-sb-score">
          <b>{match.homeScore}</b>
          <em>–</em>
          <b>{match.awayScore}</b>
        </div>
        <div className="g-sb-team g-sb-team-r">
          <b>{away.abbr}</b>
          <TeamLogo team={away} size={38} />
        </div>
        <div className="g-sb-min">
          <b>{clockLabel(match, now)}</b>
          <span>
            {match.period === 'HT'
              ? 'INTERVALO'
              : match.period === 'FT'
                ? 'FINAL'
                : match.period === 'PRE'
                  ? 'PRÉ-JOGO'
                  : match.period}
          </span>
        </div>
      </div>
    </div>
  );
}

export function MatchScore({ fields, match, home, away }: RendererProps) {
  const now = useNow(1000, !!match?.clock.running);
  if (!match || !home || !away) return <MissingMatch />;
  return (
    <div className="g-ms">
      <div className="g-ms-top">
        <span className="g-ms-comp">{fields.competition || match.competition}</span>
        {match.venue && <span className="g-ms-venue">{match.venue}</span>}
      </div>
      <div className="g-ms-main">
        <div className="g-ms-side">
          <TeamLogo team={home} size={62} />
          <div className="g-ms-names">
            <b>{home.short}</b>
            <span>{home.name}</span>
          </div>
          <span className="g-ms-colour" style={{ background: home.primary }} />
        </div>
        <div className="g-ms-score">
          <b>{match.homeScore}</b>
          <em>–</em>
          <b>{match.awayScore}</b>
        </div>
        <div className="g-ms-side g-ms-side-r">
          <span className="g-ms-colour" style={{ background: away.primary }} />
          <div className="g-ms-names">
            <b>{away.short}</b>
            <span>{away.name}</span>
          </div>
          <TeamLogo team={away} size={62} />
        </div>
        <div className="g-ms-min">{minuteLabel(match, now)}</div>
      </div>
    </div>
  );
}

export function Goal({ fields, match, home, away }: RendererProps) {
  const now = useNow(1000, !!match?.clock.running);
  if (!match || !home || !away) return <MissingMatch />;
  const side = goalSide(match);
  const scoring = teamOf(match, side, home, away);
  const mainPlayer = fields.player || match.events.filter((e) => e.type === 'goal' && e.team === side).slice(-1)[0]?.player || 'MARCADOR';
  return (
    <div className="g-goal" style={{ ['--team' as string]: scoring.primary }}>
      <div className="g-goal-flare" />
      <div className="g-goal-word">GOAL</div>
      <div className="g-goal-team">
        <TeamLogo team={scoring} size={54} />
        <span>{scoring.name}</span>
        <b>{minuteLabel(match, now)}</b>
      </div>
      <div className="g-goal-player">{mainPlayer}</div>
      {fields.note && <div className="g-goal-note">{fields.note}</div>}
      <div className="g-goal-score">
        <span>{home.abbr}</span>
        <b>{match.homeScore} – {match.awayScore}</b>
        <span>{away.abbr}</span>
      </div>
    </div>
  );
}

function XIList({ team, label }: { team: Team; label: string }) {
  const players = starterXI(team);
  return (
    <div className="g-xi-col">
      <div className="g-xi-head">
        <TeamLogo team={team} size={46} />
        <div>
          <b>{team.name}</b>
          <span>{label} · {team.formation}</span>
        </div>
      </div>
      <ul className="g-xi-list">
        {players.map((p) => (
          <li key={p.id}>
            <i style={{ background: team.primary, color: team.secondary }}>{p.number}</i>
            <b>{p.name}</b>
            <span>{p.position}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function StartingXI({ match, home, away }: RendererProps) {
  if (!match || !home || !away) return <MissingMatch />;
  return (
    <div className="g-xi">
      <div className="g-xi-top">
        <span className="g-xi-comp">{match.competition}</span>
        <span className="g-xi-title">STARTING XI</span>
        <span className="g-xi-comp g-xi-comp-r">{match.venue}</span>
      </div>
      <div className="g-xi-grid">
        <XIList team={home} label="CASA" />
        <div className="g-xi-vs">
          <span>VS</span>
          <small>{home.abbr} · {away.abbr}</small>
        </div>
        <XIList team={away} label="FORA" />
      </div>
    </div>
  );
}

function Pitch({ home, away }: { home: Team; away: Team }) {
  const homePos = formationPositions(home.formation, 'home');
  const awayPos = formationPositions(away.formation, 'away');
  const homeXI = starterXI(home);
  const awayXI = starterXI(away);
  return (
    <div className="g-lu-pitch">
      <svg className="g-lu-svg" viewBox="0 0 1000 640" preserveAspectRatio="none" aria-hidden>
        <rect x="8" y="8" width="984" height="624" rx="4" fill="none" stroke="rgba(255,255,255,.22)" strokeWidth="2" />
        <line x1="8" y1="320" x2="992" y2="320" stroke="rgba(255,255,255,.22)" strokeWidth="2" />
        <circle cx="500" cy="320" r="74" fill="none" stroke="rgba(255,255,255,.22)" strokeWidth="2" />
        <circle cx="500" cy="320" r="4" fill="rgba(255,255,255,.4)" />
        <rect x="300" y="8" width="400" height="96" fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="2" />
        <rect x="300" y="536" width="400" height="96" fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="2" />
        <rect x="410" y="8" width="180" height="40" fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="2" />
        <rect x="410" y="592" width="180" height="40" fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="2" />
      </svg>
      {homeXI.map((p, i) => {
        const pos = homePos[i] ?? { x: 50, y: 60 };
        return (
          <div
            key={p.id}
            className="g-lu-marker"
            style={{ left: `${pos.x}%`, top: `${pos.y}%`, ['--team' as string]: home.primary }}
          >
            <i style={{ background: home.primary, color: home.secondary }}>{p.number}</i>
            <span>{p.name}</span>
          </div>
        );
      })}
      {awayXI.map((p, i) => {
        const pos = awayPos[i] ?? { x: 50, y: 40 };
        return (
          <div
            key={p.id}
            className="g-lu-marker g-lu-marker-away"
            style={{ left: `${pos.x}%`, top: `${pos.y}%`, ['--team' as string]: away.primary }}
          >
            <i style={{ background: away.primary, color: away.secondary }}>{p.number}</i>
            <span>{p.name}</span>
          </div>
        );
      })}
    </div>
  );
}

export function Lineup({ match, home, away }: RendererProps) {
  if (!match || !home || !away) return <MissingMatch />;
  return (
    <div className="g-lu">
      <div className="g-lu-top">
        <div className="g-lu-team">
          <TeamLogo team={home} size={44} />
          <b>{home.name}</b>
          <span>{home.formation}</span>
        </div>
        <div className="g-lu-comp">
          <span>{match.competition}</span>
          <b>LINE-UP</b>
        </div>
        <div className="g-lu-team g-lu-team-r">
          <span>{away.formation}</span>
          <b>{away.name}</b>
          <TeamLogo team={away} size={44} />
        </div>
      </div>
      <Pitch home={home} away={away} />
    </div>
  );
}

function StatRow({
  label,
  left,
  right,
  a,
  b,
}: {
  label: string;
  left: number | string;
  right: number | string;
  a: number;
  b: number;
}) {
  const total = Math.max(1, a + b);
  const leftPct = (a / total) * 100;
  return (
    <div className="g-st-row">
      <span className="g-st-val">{left}</span>
      <div className="g-st-mid">
        <span className="g-st-label">{label}</span>
        <div className="g-st-bar">
          <span style={{ width: `${leftPct}%` }} />
          <i style={{ width: `${100 - leftPct}%` }} />
        </div>
      </div>
      <span className="g-st-val g-st-val-r">{right}</span>
    </div>
  );
}

export function MatchStats({ match, home, away }: RendererProps) {
  if (!match || !home || !away) return <MissingMatch />;
  const s = match.stats;
  return (
    <div className="g-st">
      <div className="g-st-head">
        <span className="g-st-top">{match.competition}</span>
        <div className="g-st-teams">
          <span>{home.abbr}</span>
          <b>MATCH STATS</b>
          <span>{away.abbr}</span>
        </div>
      </div>
      <div className="g-st-body">
        <StatRow label="POSSE DE BOLA" left={`${s.possessionA}%`} right={`${s.possessionB}%`} a={s.possessionA} b={s.possessionB} />
        <StatRow label="REMETES" left={s.shotsA} right={s.shotsB} a={s.shotsA} b={s.shotsB} />
        <StatRow label="À BALIZA" left={s.onTargetA} right={s.onTargetB} a={s.onTargetA} b={s.onTargetB} />
        <StatRow label="CANTOS" left={s.cornersA} right={s.cornersB} a={s.cornersA} b={s.cornersB} />
        <StatRow label="FALTAS" left={s.foulsA} right={s.foulsB} a={s.foulsA} b={s.foulsB} />
        <StatRow label="CARTÕES AMARELOS" left={s.yellowA} right={s.yellowB} a={s.yellowA} b={s.yellowB} />
        <StatRow label="CARTÕES VERMELHOS" left={s.redA} right={s.redB} a={s.redA} b={s.redB} />
      </div>
    </div>
  );
}

export function PlayerProfile({ fields, match, home, away }: RendererProps) {
  const side = fields.side === 'away' ? 'away' : 'home';
  const team = match && home && away ? teamOf(match, side, home, away) : undefined;
  const number = fields.number || (team ? team.players.find((p) => p.name === fields.name)?.number : '') || '';
  return (
    <div className="g-pp" style={{ ['--team' as string]: team?.primary ?? '#E11D2E' }}>
      <div className="g-pp-photo">
        {fields.photo ? <img src={fields.photo} alt="" /> : <div className="g-pp-silhouette" />}
        <span className="g-pp-num">{number || '–'}</span>
      </div>
      <div className="g-pp-info">
        <span className="g-pp-club">{team ? `${team.abbr} · ${team.name}` : 'JOGADOR'}</span>
        <h2>{fields.name || 'NOME DO JOGADOR'}</h2>
        <span className="g-pp-pos">{fields.position || 'POSIÇÃO'}</span>
        <span className="g-pp-rule" />
      </div>
    </div>
  );
}

export function Substitution({ fields, match, home, away }: RendererProps) {
  const now = useNow(1000, !!match?.clock.running);
  if (!match || !home || !away) return <MissingMatch />;
  const team = fields.side === 'away' ? away : home;
  return (
    <div className="g-sub">
      <div className="g-sub-head">
        <TeamLogo team={team} size={40} />
        <b>{team.name}</b>
        <span>SUBSTITUIÇÃO</span>
        <i>{minuteLabel(match, now)}</i>
      </div>
      <div className="g-sub-row g-sub-out">
        <span className="g-sub-arrow">▼</span>
        <b>{fields.playerOut || 'JOGADOR QUE SAI'}</b>
        <em>SAI</em>
      </div>
      <div className="g-sub-row g-sub-in">
        <span className="g-sub-arrow">▲</span>
        <b>{fields.playerIn || 'JOGADOR QUE ENTRA'}</b>
        <em>ENTRA</em>
      </div>
    </div>
  );
}

export function FullTime({ match, home, away }: RendererProps) {
  if (!match || !home || !away) return <MissingMatch />;
  return (
    <div className="g-ft">
      <div className="g-ft-label">FULL TIME</div>
      <div className="g-ft-score">
        <span>{home.abbr}</span>
        <b>
          {match.homeScore}
          <em>–</em>
          {match.awayScore}
        </b>
        <span>{away.abbr}</span>
      </div>
      <div className="g-ft-names">
        <span>{home.name}</span>
        <i>FINAL</i>
        <span>{away.name}</span>
      </div>
    </div>
  );
}

export function LeagueTable({ fields, match }: RendererProps) {
  if (!match) return <MissingMatch />;
  const rows = match.table.slice(0, 8);
  return (
    <div className="g-tb">
      <div className="g-tb-head">
        <div>
          <span className="g-tb-comp">{fields.competition || match.competition}</span>
          <b>CLASSIFICAÇÃO</b>
        </div>
        <span className="g-tb-legend">J · DG · PTS</span>
      </div>
      <div className="g-tb-cols">
        <span>#</span>
        <span>EQUIPA</span>
        <span>J</span>
        <span>DG</span>
        <span>PTS</span>
      </div>
      <ul>
        {rows.map((row, i) => (
          <li key={`${row.team}-${i}`} className={i < 4 ? 'g-tb-top' : undefined}>
            <span className="g-tb-pos">{i + 1}</span>
            <span className="g-tb-team">
              <i style={{ background: i < 4 ? 'var(--accent)' : 'rgba(255,255,255,.25)' }} />
              {row.team}
            </span>
            <span>{row.played}</span>
            <span>{row.gf - row.ga > 0 ? `+${row.gf - row.ga}` : row.gf - row.ga}</span>
            <span className="g-tb-pts">{row.points}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Fixtures({ match }: RendererProps) {
  if (!match) return <MissingMatch />;
  const fixtures = match.fixtures.slice(0, 4);
  return (
    <div className="g-fx">
      <div className="g-fx-head">
        <span>{match.competition}</span>
        <b>PRÓXIMOS JOGOS</b>
      </div>
      <ul>
        {fixtures.map((f) => (
          <li key={f.id}>
            <div className="g-fx-when">
              <b>{f.date}</b>
              <span>{f.time}</span>
            </div>
            <div className="g-fx-teams">
              <b>{f.home}</b>
              <span>vs</span>
              <b>{f.away}</b>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

const EVENT_LABEL: Record<string, string> = {
  goal: 'GOLO',
  penalty: 'GOLO (PEN)',
  ownGoal: 'AUTO-GOLO',
  yellow: 'AMARELO',
  red: 'VERMELHO',
  sub: 'SUBSTITUIÇÃO',
  ht: 'INTERVALO',
  ft: 'FINAL',
  kickoff: 'INÍCIO',
};

export function Timeline({ match, home, away }: RendererProps) {
  if (!match || !home || !away) return <MissingMatch />;
  const events = [...match.events].sort((a, b) => a.minute - b.minute);
  const maxMinute = 90;
  return (
    <div className="g-tl">
      <div className="g-tl-head">
        <span>{match.competition}</span>
        <b>CRONOLOGIA DO JOGO</b>
        <span>{home.abbr} {match.homeScore} – {match.awayScore} {away.abbr}</span>
      </div>
      <div className="g-tl-track">
        {[0, 15, 30, 45, 60, 75, 90].map((m) => (
          <span key={m} className="g-tl-tick" style={{ left: `${(m / maxMinute) * 100}%` }}>
            {m}'
          </span>
        ))}
        {events
          .filter((e) => e.type !== 'kickoff')
          .map((e) => {
            const side = e.team === 'away' ? away : home;
            const pos = 4 + (Math.min(maxMinute, e.minute) / maxMinute) * 92;
            return (
              <div
                key={e.id}
                className={`g-tl-event g-tl-${e.type} ${e.team === 'away' ? 'g-tl-away' : 'g-tl-home'}`}
                style={{ left: `${pos}%` }}
              >
                <i style={{ borderColor: side.primary }}>{e.minute}'</i>
                <div>
                  <b>{e.player || e.playerIn || EVENT_LABEL[e.type] || e.type}</b>
                  <span>{EVENT_LABEL[e.type] ?? e.type}</span>
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}

export function MatchPreview({ fields, match, home, away }: RendererProps) {
  if (!match || !home || !away) return <MissingMatch />;
  return (
    <div className="g-mp">
      <div className="g-mp-top">
        <span>{fields.competition || match.competition}</span>
        <b>PRÓXIMO JOGO</b>
        <span>{fields.venue || match.venue}</span>
      </div>
      <div className="g-mp-body">
        <div className="g-mp-team">
          <TeamLogo team={home} size={76} />
          <div>
            <b>{home.name}</b>
            <span>{home.formation}</span>
          </div>
        </div>
        <div className="g-mp-vs">
          <em>VS</em>
          {fields.note && <i>{fields.note}</i>}
        </div>
        <div className="g-mp-team g-mp-team-r">
          <TeamLogo team={away} size={76} />
          <div>
            <b>{away.name}</b>
            <span>{away.formation}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Booking({ fields, match, home, away }: RendererProps) {
  const now = useNow(1000, !!match?.clock.running);
  if (!match || !home || !away) return <MissingMatch />;
  const team = fields.side === 'away' ? away : home;
  const red = (fields.kicker || '').toUpperCase().includes('VERMELHO');
  return (
    <div className="g-bk" style={{ ['--card' as string]: red ? '#E11D2E' : '#FFC247' }}>
      <div className="g-bk-card">
        <span>{red ? 'VERMELHO' : 'AMARELO'}</span>
      </div>
      <div className="g-bk-info">
        <div className="g-bk-kick">{team.name} · CARTÃO</div>
        <div className="g-bk-name">
          {fields.player || 'JOGADOR'}
          {fields.number && <i>#{fields.number}</i>}
        </div>
        <div className="g-bk-meta">
          <span className="g-bk-min">{minuteLabel(match, now)}</span>
          {fields.note && <span>{fields.note}</span>}
        </div>
      </div>
    </div>
  );
}

export function FormGuide({ fields, match }: RendererProps) {
  if (!match) return <MissingMatch />;
  return (
    <div className="g-fg">
      <div className="g-fg-head">
        <span>{fields.competition || match.competition}</span>
        <b>FORMA</b>
        <span>ÚLTIMOS 5</span>
      </div>
      {match.table.slice(0, 6).map((row, i) => (
        <div className="g-fg-row" key={`${row.team}-${i}`}>
          <span className="g-fg-pos">{i + 1}</span>
          <b>{row.team}</b>
          <span className="g-fg-form">
            {(row.form || '-----').split('').slice(0, 5).map((c, j) => (
              <i key={j} className={`is-${c.toLowerCase()}`}>
                {c}
              </i>
            ))}
          </span>
          <span className="g-fg-pts">{row.points}</span>
        </div>
      ))}
    </div>
  );
}

export function Custom({ fields }: RendererProps) {
  return (
    <div className="g-cu">
      <div className="g-cu-bar" />
      <div className="g-cu-body">
        {fields.kicker && <span className="g-cu-kick">{fields.kicker}</span>}
        <h2>{fields.title || 'TÍTULO'}</h2>
        {fields.subtitle && <h3>{fields.subtitle}</h3>}
        {fields.body && <p>{fields.body}</p>}
      </div>
      {fields.logo && (
        <div className="g-cu-logo">
          <img src={fields.logo} alt="" draggable={false} />
        </div>
      )}
    </div>
  );
}

export function teamNames(match: Match) {
  return { homeId: match.homeId, awayId: match.awayId };
}

export { teamOr };
