import type { RendererProps } from './rendererTypes';

export function Breaking({ fields }: RendererProps) {
  return (
    <div className="g-brk">
      <div className="g-brk-flag">
        <span className="g-brk-dot" />
        <span className="g-brk-kick">{fields.kicker || 'BREAKING NEWS'}</span>
      </div>
      <div className="g-brk-panel">
        <div className="g-brk-title">{fields.title || 'Título de última hora'}</div>
        {fields.subtitle && <div className="g-brk-sub">{fields.subtitle}</div>}
      </div>
    </div>
  );
}

export function Headline({ fields }: RendererProps) {
  return (
    <div className="g-hl">
      <div className="g-hl-tag">
        <span>{fields.kicker || 'ÚLTIMA HORA'}</span>
      </div>
      <div className="g-hl-body">
        <div className="g-hl-title">{fields.title || 'Título principal'}</div>
        {fields.subtitle && <div className="g-hl-sub">{fields.subtitle}</div>}
      </div>
    </div>
  );
}

export function LowerThird({ fields }: RendererProps) {
  return (
    <div className="g-lt">
      <div className="g-lt-bar" />
      <div className="g-lt-body">
        <div className="g-lt-name">{fields.name || 'NOME'}</div>
        <div className="g-lt-meta">
          {fields.role && <span className="g-lt-role">{fields.role}</span>}
          {fields.role && fields.location && <span className="g-lt-dot" />}
          {fields.location && <span className="g-lt-loc">{fields.location}</span>}
        </div>
      </div>
      {fields.logo && (
        <div className="g-lt-logo">
          <img src={fields.logo} alt="" draggable={false} />
        </div>
      )}
    </div>
  );
}

export function LiveReport({ fields }: RendererProps) {
  return (
    <>
      <div className="g-live-badge">
        <span className="g-pulse" />
        LIVE
      </div>
      <div className="g-live-loc">
        <span className="g-live-pin" />
        {fields.location || 'EM DIRETO'}
      </div>
      <div className="g-live-name">
        <div className="g-live-n">{fields.name || 'NOME DO JORNALISTA'}</div>
        <div className="g-live-r">{fields.role || 'JORNALISTA'}</div>
      </div>
      {fields.logo && (
        <div className="g-live-logo">
          <img src={fields.logo} alt="" draggable={false} />
        </div>
      )}
    </>
  );
}

export function FullWidth({ fields }: RendererProps) {
  return (
    <div className="g-fw">
      <div className="g-fw-kicker">{fields.kicker || 'ESPECIAL'}</div>
      <div className="g-fw-title">{fields.title || 'Título principal'}</div>
      {fields.subtitle && <div className="g-fw-sub">{fields.subtitle}</div>}
    </div>
  );
}

export function Ticker({ fields }: RendererProps) {
  const text = fields.ticker || 'Notícias em contínuo…';
  const duration = Math.max(16, Math.min(90, text.length * 0.24));
  return (
    <div className="g-tk">
      <div className="g-tk-tag">{fields.kicker || 'NOTÍCIAS'}</div>
      <div className="g-tk-view">
        <div className="g-tk-track" style={{ animationDuration: `${duration}s` }}>
          <span>{text}</span>
          <span aria-hidden>{text}</span>
        </div>
      </div>
    </div>
  );
}

export function NewsAlert({ fields }: RendererProps) {
  return (
    <div className="g-al">
      <div className="g-al-strip" />
      <div className="g-al-icon">!</div>
      <div className="g-al-body">
        <div className="g-al-kick">{fields.kicker || 'ALERTA'}</div>
        <div className="g-al-title">{fields.title || 'ALERTA'}</div>
        {fields.subtitle && <div className="g-al-sub">{fields.subtitle}</div>}
      </div>
      <div className="g-al-strip g-al-strip-b" />
    </div>
  );
}

export function Quote({ fields }: RendererProps) {
  return (
    <div className="g-qt">
      <div className="g-qt-mark" aria-hidden>
        “
      </div>
      <div className="g-qt-text">{fields.body || 'Texto da citação.'}</div>
      <div className="g-qt-who">
        <span className="g-qt-rule" />
        <div>
          <b>{fields.name || 'NOME'}</b>
          {fields.role && <span>{fields.role}</span>}
        </div>
        {fields.logo && (
          <div className="g-qt-logo">
            <img src={fields.logo} alt="" draggable={false} />
          </div>
        )}
      </div>
    </div>
  );
}

export function KeyStat({ fields }: RendererProps) {
  return (
    <div className="g-ks">
      {fields.kicker && <div className="g-ks-kick">{fields.kicker}</div>}
      <div className="g-ks-value">{fields.title || '0'}</div>
      {fields.subtitle && <div className="g-ks-sub">{fields.subtitle}</div>}
      {fields.body && <div className="g-ks-note">{fields.body}</div>}
    </div>
  );
}

export function Sponsor({ fields }: RendererProps) {
  return (
    <div className="g-sp">
      <span className="g-sp-tag">{fields.kicker || 'COM O APOIO DE'}</span>
      {fields.logo ? (
        <img className="g-sp-logo" src={fields.logo} alt="" draggable={false} />
      ) : (
        <span className="g-sp-nologo">LOGO</span>
      )}
      <span className="g-sp-name">{fields.title || 'PARCEIRO'}</span>
      {fields.subtitle && <span className="g-sp-sub">{fields.subtitle}</span>}
    </div>
  );
}

export function EventSlate({ fields }: RendererProps) {
  return (
    <div className="g-es">
      <div className="g-es-top">
        <div className="g-es-brand">
          {fields.logo ? (
            <img src={fields.logo} alt="" draggable={false} />
          ) : (
            <span className="g-es-seal" />
          )}
          <span>TRANSMISSÃO OFICIAL</span>
        </div>
        <div className="g-es-live">
          <i />
          DENTRO DE MOMENTOS
        </div>
      </div>

      <div className="g-es-main">
        {fields.kicker && <div className="g-es-kicker">{fields.kicker}</div>}
        <div className="g-es-title">{fields.title || 'EVENTO'}</div>
        {fields.subtitle && <div className="g-es-sub">{fields.subtitle}</div>}
        {fields.body && <div className="g-es-body">{fields.body}</div>}
      </div>

      <div className="g-es-foot">
        <span>{fields.note || 'EM DIRETO'}</span>
        {fields.footer && <span>{fields.footer}</span>}
      </div>
    </div>
  );
}
