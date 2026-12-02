import { memo, type CSSProperties } from 'react';
import type { GraphicSpec, Phase, RenderContext } from '../core/types';
import { KINDS, fontStack } from '../core/registry';
import { findMatch, teamOr } from '../core/util';
import {
  Breaking,
  EventSlate,
  FullWidth,
  Headline,
  KeyStat,
  LiveReport,
  LowerThird,
  NewsAlert,
  Quote,
  Sponsor,
  Ticker,
} from './NewsGraphics';
import {
  Booking,
  Custom,
  Fixtures,
  FormGuide,
  FullTime,
  Goal,
  LeagueTable,
  Lineup,
  MatchPreview,
  MatchScore,
  MatchStats,
  PlayerProfile,
  ScoreBug,
  StartingXI,
  Substitution,
  Timeline,
} from './FootballGraphics';
import type { RendererProps } from './rendererTypes';

function renderKind(kind: GraphicSpec['kind'], props: RendererProps) {
  switch (kind) {
    case 'breaking':
      return <Breaking {...props} />;
    case 'headline':
      return <Headline {...props} />;
    case 'lowerThird':
      return <LowerThird {...props} />;
    case 'liveReport':
      return <LiveReport {...props} />;
    case 'fullWidth':
      return <FullWidth {...props} />;
    case 'ticker':
      return <Ticker {...props} />;
    case 'newsAlert':
      return <NewsAlert {...props} />;
    case 'quote':
      return <Quote {...props} />;
    case 'keyStat':
      return <KeyStat {...props} />;
    case 'sponsor':
      return <Sponsor {...props} />;
    case 'eventSlate':
      return <EventSlate {...props} />;
    case 'matchScore':
      return <MatchScore {...props} />;
    case 'scoreBug':
      return <ScoreBug {...props} />;
    case 'goal':
      return <Goal {...props} />;
    case 'startingXI':
      return <StartingXI {...props} />;
    case 'lineup':
      return <Lineup {...props} />;
    case 'matchStats':
      return <MatchStats {...props} />;
    case 'playerProfile':
      return <PlayerProfile {...props} />;
    case 'substitution':
      return <Substitution {...props} />;
    case 'fullTime':
      return <FullTime {...props} />;
    case 'leagueTable':
      return <LeagueTable {...props} />;
    case 'fixtures':
      return <Fixtures {...props} />;
    case 'timeline':
      return <Timeline {...props} />;
    case 'matchPreview':
      return <MatchPreview {...props} />;
    case 'booking':
      return <Booking {...props} />;
    case 'formGuide':
      return <FormGuide {...props} />;
    case 'custom':
    default:
      return <Custom {...props} />;
  }
}

export const Graphic = memo(function Graphic({
  spec,
  ctx,
  phase = 'idle',
  animate = true,
}: {
  spec: GraphicSpec;
  ctx: RenderContext;
  phase?: Phase;
  animate?: boolean;
}) {
  const meta = KINDS[spec.kind] ?? KINDS.custom;
  const match = findMatch(ctx.matches, spec.fields.matchId);
  const home = match ? teamOr(ctx.teams, match.homeId) : undefined;
  const away = match ? teamOr(ctx.teams, match.awayId) : undefined;
  const style = spec.style;
  const vars = {
    '--accent': style.accent,
    '--panel': style.panel,
    '--ink': style.ink,
    '--sc': style.scale,
    fontFamily: fontStack(style.font),
  } as CSSProperties;

  const animClass = !animate
    ? 'g-idle'
    : phase === 'out'
      ? `g-out g-out-${meta.anim}`
      : phase === 'in'
        ? `g-in g-in-${meta.anim}`
        : 'g-idle';

  const duration = phase === 'out' ? style.animOut : style.animIn;

  return (
    <div className="g-layer" style={vars}>
      <div
        className="g-offset"
        style={{ transform: `translate(${style.x}px, ${style.y}px)` }}
      >
        <div
          className={`g-graphic ${animClass}`}
          style={animClass === 'g-idle' ? undefined : { animationDuration: `${duration}ms` }}
        >
          {renderKind(spec.kind, { fields: spec.fields, style, match, home, away })}
        </div>
      </div>
    </div>
  );
});
