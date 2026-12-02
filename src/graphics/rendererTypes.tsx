import type { GraphicFields, GraphicStyle, Match, RenderContext, Team } from '../core/types';

export interface RendererProps {
  fields: GraphicFields;
  style: GraphicStyle;
  match?: Match;
  home?: Team;
  away?: Team;
}

export type { RenderContext };

export function TeamLogo({ team, size = 64 }: { team: Team; size?: number }) {
  if (team.logo) {
    return (
      <img
        className="g-logo"
        style={{ width: size, height: size }}
        src={team.logo}
        alt=""
        draggable={false}
      />
    );
  }
  return (
    <span
      className="g-logo g-logo-fallback"
      style={{ width: size, height: size, background: team.primary, color: team.secondary, fontSize: size * 0.32 }}
    >
      {team.abbr}
    </span>
  );
}

export function MissingMatch() {
  return (
    <div className="g-missing">
      <span>SEM JOGO SELECIONADO</span>
      <small>Escolha um jogo no editor do grafismo</small>
    </div>
  );
}

export function goalSide(match: Match): 'home' | 'away' {
  const goals = match.events.filter((e) => e.type === 'goal' || e.type === 'penalty' || e.type === 'ownGoal');
  return goals.length ? goals[goals.length - 1].team : 'home';
}
