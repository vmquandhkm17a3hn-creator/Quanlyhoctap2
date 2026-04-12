import React, { useState, useEffect } from 'react';
import type { CSSProperties } from 'react';

/* ── Design Tokens ─────────────────────────── */
export const T = {
  primary:       '#8a70d6',
  purple:        '#8a70d6',
  purpleLight:   '#e9e3ff',
  dark:          '#424040',
  text:          '#424040',
  textSecondary: '#888888',
  bg:            '#fbfbfb',
  white:         '#ffffff',
  border:        '#f0ecfa',
  muted:         '#b0adca',
  mutedLight:    '#c5c2d8',
  success:       '#1d9e75',
  successLight:  '#e2f5ee',
  danger:        '#c0392b',
  dangerLight:   '#fdecea',
  warning:       '#f5a520',
  warningLight:  '#fffbe6',
  info:          '#378add',
  infoLight:     '#e4f0fc',
  shadow:        '0 4px 24px rgba(138,112,214,0.10)',
  shadowHover:   '0 8px 32px rgba(138,112,214,0.18)',
  radius:        '16px',
  radiusSm:      '10px',
  radiusLg:      '24px',
  font:          "'Lato', sans-serif",
};

/* ── Animation Hook ────────────────────────── */
export function useAppear(delay = 0): boolean {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(t);
  }, [delay]);
  return visible;
}

export function appear(
  visible: boolean,
  delay:   number = 0,
  y:       number = 20,
): CSSProperties {
  return {
    opacity:   visible ? 1 : 0,
    transform: visible ? 'translateY(0)' : `translateY(${y}px)`,
    transition:`opacity 0.45s ease ${delay}ms, transform 0.45s ease ${delay}ms`,
  };
}

/* ── Shared UI primitives ──────────────────── */
export function Card({
  children,
  style,
  onClick,
  hover = false,
}: {
  children: React.ReactNode;
  style?: CSSProperties;
  onClick?: () => void;
  hover?: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => hover && setHovered(true)}
      onMouseLeave={() => hover && setHovered(false)}
      style={{
        background: T.white,
        borderRadius: T.radius,
        border: `1px solid ${T.border}`,
        transition: 'box-shadow .2s, transform .2s',
        boxShadow: hovered ? T.shadowHover : T.shadow,
        transform: hovered ? 'translateY(-3px)' : 'none',
        cursor: onClick ? 'pointer' : 'default',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function Badge({
  children,
  bg = T.purpleLight,
  color = T.purple,
}: {
  children: React.ReactNode;
  bg?: string;
  color?: string;
}) {
  return (
    <span style={{
      display: 'inline-block',
      padding: '3px 12px',
      borderRadius: 20,
      fontSize: 11,
      fontWeight: 700,
      background: bg,
      color,
    }}>
      {children}
    </span>
  );
}

export function Btn({
  children,
  onClick,
  variant = 'primary',
  disabled = false,
  loading = false,
  style,
  type = 'button',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'outline' | 'ghost' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  style?: CSSProperties;
  type?: 'button' | 'submit';
}) {
  const variants: Record<string, CSSProperties> = {
    primary: { background: T.purple,      color: '#fff',    border: 'none' },
    outline: { background: 'transparent', color: T.purple,  border: `1.5px solid ${T.purple}` },
    ghost:   { background: T.purpleLight, color: T.purple,  border: 'none' },
    danger:  { background: T.danger,      color: '#fff',    border: 'none' },
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      style={{
        padding: '11px 22px',
        borderRadius: 12,
        fontSize: 14,
        fontWeight: 700,
        fontFamily: T.font,
        cursor: disabled || loading ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.6 : 1,
        transition: 'all .18s',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        ...variants[variant],
        ...style,
      }}
    >
      {loading ? <Spinner size={16} color={variant === 'outline' ? T.purple : '#fff'} /> : children}
    </button>
  );
}

export function Input({
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  error,
  icon,
}: {
  label?: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  error?: string;
  icon?: React.ReactNode;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {label && <label style={{ fontSize: 13, fontWeight: 700, color: T.dark }}>{label}</label>}
      <div style={{ position: 'relative' }}>
        {icon && (
          <div style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: T.muted }}>
            {icon}
          </div>
        )}
        <input
          type={type}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            width: '100%',
            padding: icon ? '11px 14px 11px 40px' : '11px 14px',
            borderRadius: 12,
            border: `1.5px solid ${error ? T.danger : focused ? T.purple : T.border}`,
            fontSize: 14,
            fontFamily: T.font,
            color: T.dark,
            background: '#fff',
            outline: 'none',
            transition: 'border .18s',
            boxSizing: 'border-box',
          }}
        />
      </div>
      {error && <span style={{ fontSize: 11, color: T.danger }}>{error}</span>}
    </div>
  );
}

export function Spinner({ size = 24, color = T.purple }: { size?: number; color?: string }) {
  return (
    <div style={{
      width: size, height: size,
      border: `2px solid ${color}30`,
      borderTop: `2px solid ${color}`,
      borderRadius: '50%',
      animation: 'spin 0.7s linear infinite',
    }} />
  );
}

export function Avatar({
  name,
  size = 36,
  color = T.purple,
  bg = T.purpleLight,
  src,
}: {
  name: string;
  size?: number;
  color?: string;
  bg?: string;
  src?: string;
}) {
  const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      background: bg, color,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.36, fontWeight: 700, flexShrink: 0,
      overflow: 'hidden',
    }}>
      {src ? <img src={src} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : initials}
    </div>
  );
}

/* Global keyframes injected once */
if (typeof document !== 'undefined' && !document.getElementById('academy-global-styles')) {
  const s = document.createElement('style');
  s.id = 'academy-global-styles';
  s.textContent = `
    @import url('https://fonts.googleapis.com/css2?family=Lato:wght@300;400;700;900&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Lato', sans-serif; background: #12101e; }
    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes fadeIn { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:none; } }
    @keyframes slideIn { from { opacity:0; transform:translateX(20px); } to { opacity:1; transform:none; } }
    @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.5} }
    ::-webkit-scrollbar { width: 5px; }
    ::-webkit-scrollbar-track { background: #f0ecfa; }
    ::-webkit-scrollbar-thumb { background: #8a70d6; border-radius: 4px; }
  `;
  document.head.appendChild(s);
}