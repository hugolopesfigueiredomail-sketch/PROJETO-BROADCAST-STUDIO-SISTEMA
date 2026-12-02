import type { CSSProperties, ReactNode } from 'react';
import type { GraphicSpec, Phase, RenderContext } from '../core/types';
import { Graphic } from '../graphics/Graphic';
import { ScaleBox, Stage } from '../graphics/Stage';

export function Monitor({
  spec,
  ctx,
  label,
  tone = 'preview',
  safeArea,
  safeMargin,
  empty = 'SEM GRAFISMO',
  phase = 'idle',
  right,
  foot,
  monitorKey,
}: {
  spec?: GraphicSpec | null;
  ctx: RenderContext;
  label: string;
  tone?: 'preview' | 'program';
  safeArea?: boolean;
  safeMargin?: number;
  empty?: string;
  phase?: Phase | 'idle';
  right?: ReactNode;
  foot?: ReactNode;
  monitorKey?: string | number;
}) {
  const style: CSSProperties | undefined = undefined;
  return (
    <div className={`monitor ${tone === 'program' ? 'is-program' : ''}`} style={style}>
      <div className="monitor-head">
        <span className="monitor-label">{label}</span>
        {right}
      </div>
      <ScaleBox className="monitor-screen">
        <Stage mode="preview" safeArea={safeArea} safeMargin={safeMargin}>
          {spec ? (
            <Graphic
              key={`${monitorKey ?? 0}-${spec.id}`}
              spec={spec}
              ctx={ctx}
              phase={phase as Phase}
            />
          ) : (
            <div className="monitor-empty">{empty}</div>
          )}
        </Stage>
      </ScaleBox>
      {foot && <div className="monitor-foot">{foot}</div>}
    </div>
  );
}
