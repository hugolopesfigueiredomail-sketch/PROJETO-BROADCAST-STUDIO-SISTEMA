import {
  useEffect,
  useRef,
  type ChangeEvent,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';
import { Icon, type IconName } from './icons';

type Variant = 'default' | 'primary' | 'ghost' | 'outline-danger' | 'danger' | 'success';
type Size = 'sm' | 'md' | 'lg' | 'xl';

export function Button({
  children,
  onClick,
  variant = 'default',
  size = 'md',
  icon,
  disabled,
  title,
  className,
  type = 'button',
  full,
  active,
}: {
  children?: ReactNode;
  onClick?: (e: ReactMouseEvent<HTMLButtonElement>) => void;
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  disabled?: boolean;
  title?: string;
  className?: string;
  type?: 'button' | 'submit';
  full?: boolean;
  active?: boolean;
}) {
  return (
    <button
      type={type}
      className={`btn btn-${variant} btn-${size} ${full ? 'btn-full' : ''} ${active ? 'is-active' : ''} ${className ?? ''}`}
      onClick={onClick}
      disabled={disabled}
      title={title}
    >
      {icon && <Icon name={icon} size={size === 'lg' ? 20 : size === 'sm' ? 15 : 17} />}
      {children && <span>{children}</span>}
    </button>
  );
}

export function Card({
  children,
  className,
  style,
  pad = true,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  pad?: boolean;
}) {
  return (
    <section className={`card ${pad ? 'card-pad' : ''} ${className ?? ''}`} style={style}>
      {children}
    </section>
  );
}

export function SectionTitle({
  title,
  hint,
  right,
  eyebrow,
}: {
  title: string;
  hint?: string;
  right?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="section-title">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h3>{title}</h3>
        {hint && <p className="hint">{hint}</p>}
      </div>
      {right && <div className="section-right">{right}</div>}
    </div>
  );
}

export function Field({
  label,
  hint,
  count,
  max,
  children,
  className,
}: {
  label: string;
  hint?: string;
  count?: number;
  max?: number;
  children: ReactNode;
  className?: string;
}) {
  const over = max !== undefined && count !== undefined && count > max;
  return (
    <label className={`field ${className ?? ''}`}>
      <span className="field-head">
        <span className="field-label">{label}</span>
        {max !== undefined && count !== undefined && (
          <span className={`field-count ${over ? 'is-over' : ''}`}>
            {count}/{max}
          </span>
        )}
      </span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

export function TextInput({
  value,
  onChange,
  placeholder,
  maxLength,
  disabled,
  mono,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  maxLength?: number;
  disabled?: boolean;
  mono?: boolean;
}) {
  return (
    <input
      className={`input ${mono ? 'input-mono' : ''}`}
      value={value}
      placeholder={placeholder}
      maxLength={maxLength}
      disabled={disabled}
      onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
      spellCheck={false}
    />
  );
}

export function TextArea({
  value,
  onChange,
  placeholder,
  maxLength,
  rows = 3,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  maxLength?: number;
  rows?: number;
  disabled?: boolean;
}) {
  return (
    <textarea
      className="input textarea"
      value={value}
      rows={rows}
      placeholder={placeholder}
      maxLength={maxLength}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      spellCheck={false}
    />
  );
}

export function NumberInput({
  value,
  onChange,
  min,
  max,
  step = 1,
  wide,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  wide?: boolean;
}) {
  return (
    <input
      className={`input input-number ${wide ? 'input-wide' : ''}`}
      type="number"
      value={Number.isFinite(value) ? value : 0}
      min={min}
      max={max}
      step={step}
      onChange={(e) => onChange(e.target.value === '' ? 0 : Number(e.target.value))}
    />
  );
}

export function Select<T extends string>({
  value,
  onChange,
  options,
  disabled,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  disabled?: boolean;
}) {
  return (
    <div className="select-wrap">
      <select
        className="input select"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as T)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <Icon name="chevron" size={14} className="select-chevron" />
    </div>
  );
}

export function Range({
  value,
  onChange,
  min,
  max,
  step = 1,
  suffix,
}: {
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
}) {
  return (
    <div className="range-wrap">
      <input
        type="range"
        className="range"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <span className="range-value">
        {value}
        {suffix ?? ''}
      </span>
    </div>
  );
}

export function ColorInput({
  value,
  onChange,
  presets,
}: {
  value: string;
  onChange: (v: string) => void;
  presets?: string[];
}) {
  return (
    <div className="color-field">
      <label className="color-swatch" style={{ background: value }}>
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
      <input
        className="input input-mono color-hex"
        value={value}
        maxLength={9}
        onChange={(e) => onChange(e.target.value)}
      />
      {presets && (
        <div className="color-presets">
          {presets.map((p) => (
            <button
              key={p}
              type="button"
              className={`preset-dot ${p.toLowerCase() === value.toLowerCase() ? 'is-on' : ''}`}
              style={{ background: p }}
              onClick={() => onChange(p)}
              title={p}
              aria-label={`Cor ${p}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
  danger,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
  danger?: boolean;
}) {
  return (
    <div className={`toggle-row ${danger ? 'is-danger' : ''}`}>
      <div className="toggle-text">
        <span>{label}</span>
        {description && <small>{description}</small>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={`toggle ${checked ? 'is-on' : ''} ${danger ? 'is-danger' : ''}`}
        onClick={() => onChange(!checked)}
      >
        <span />
      </button>
    </div>
  );
}

export function Modal({
  title,
  subtitle,
  onClose,
  children,
  footer,
  wide,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeRef.current();
      }
    };
    window.addEventListener('keydown', onKey, true);
    const t = window.setTimeout(() => {
      const first = ref.current?.querySelector<HTMLElement>('input, textarea, select');
      first?.focus({ preventScroll: true });
    }, 80);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.clearTimeout(t);
      document.body.style.overflow = prev;
    };
  }, []);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="modal-head">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Fechar">
            <Icon name="close" size={18} />
          </button>
        </header>
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-foot">{footer}</footer>}
      </div>
    </div>
  );
}

export function StatusPill({
  online,
  label,
}: {
  online: boolean;
  label?: string;
}) {
  return (
    <span className={`status-pill ${online ? 'is-online' : 'is-offline'}`}>
      <i />
      {label ?? (online ? 'ONLINE' : 'OFFLINE')}
    </span>
  );
}

export function OnAirPill({ live, label }: { live: boolean; label?: string }) {
  return (
    <span className={`onair ${live ? 'is-live' : ''}`}>
      <i />
      {label ?? (live ? 'ON AIR' : 'OFF AIR')}
    </span>
  );
}

export function EmptyState({
  icon = 'image',
  title,
  hint,
  action,
}: {
  icon?: IconName;
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Icon name={icon} size={20} />
      </span>
      <b>{title}</b>
      {hint && <p>{hint}</p>}
      {action}
    </div>
  );
}

export function Tabs<T extends string>({
  value,
  onChange,
  items,
}: {
  value: T;
  onChange: (v: T) => void;
  items: { value: T; label: string }[];
}) {
  return (
    <div className="tabs" role="tablist">
      {items.map((item) => (
        <button
          key={item.value}
          role="tab"
          aria-selected={value === item.value}
          className={`tab ${value === item.value ? 'is-active' : ''}`}
          onClick={() => onChange(item.value)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

export function ResultBadge({ result }: { result: string }) {
  const tone =
    result === 'W' ? 'win' : result === 'L' ? 'loss' : result === 'D' ? 'draw' : 'draw';
  return <span className={`form-badge is-${tone}`}>{result}</span>;
}
