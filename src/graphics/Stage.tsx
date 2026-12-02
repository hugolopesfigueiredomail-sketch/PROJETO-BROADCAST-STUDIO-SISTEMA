import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

export function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setWidth(el.clientWidth);
    update();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Scales a fixed 1920×1080 stage to the width of its container. */
export function ScaleBox({
  children,
  className,
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  return (
    <div ref={ref} className={`scale-box ${className ?? ''}`} style={style}>
      <div
        className="scale-inner"
        style={{
          width: 1920,
          height: 1080,
          transform: `scale(${width ? width / 1920 : 0})`,
        }}
      >
        {children}
      </div>
    </div>
  );
}

import type { Settings } from '../core/types';

export function Stage({
  children,
  mode = 'preview',
  chroma = '#00B140',
  safeArea = false,
  safeMargin = 5,
  className,
  label,
}: {
  children: ReactNode;
  mode?: 'preview' | 'transparent' | 'green' | 'black';
  chroma?: string;
  safeArea?: boolean;
  safeMargin?: number;
  className?: string;
  label?: string;
}) {
  const background =
    mode === 'green' ? chroma : mode === 'black' ? '#000000' : mode === 'transparent' ? 'transparent' : undefined;
  return (
    <div
      className={`stage stage-${mode} ${className ?? ''}`}
      style={background ? { background } : undefined}
    >
      {mode === 'preview' && <div className="stage-feed" aria-hidden />}
      {children}
      {safeArea && (
        <div
          className="stage-safe"
          aria-hidden
          style={{
            position: 'absolute',
            inset: `${safeMargin}%`,
          }}
        />
      )}
      {label && <div className="stage-label">{label}</div>}
    </div>
  );
}

export function keyBackground(settings: Settings): string {
  if (settings.outputMode === 'green') return settings.chroma;
  if (settings.outputMode === 'black') return '#000000';
  return 'transparent';
}
