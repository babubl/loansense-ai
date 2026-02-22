// LoanSense AI Design System
export const FONTS = {
  body: "'Outfit', system-ui, sans-serif",
  mono: "'JetBrains Mono', 'Fira Code', monospace",
  display: "'Fraunces', 'Georgia', serif",
};

export const C = {
  bg: '#04080f',
  bgElevated: '#0b1420',
  bgCard: 'rgba(255,255,255,0.025)',
  bgCardHover: 'rgba(255,255,255,0.045)',
  bgInput: 'rgba(255,255,255,0.04)',
  border: 'rgba(255,255,255,0.065)',
  borderHover: 'rgba(255,255,255,0.12)',
  borderActive: 'rgba(255,255,255,0.18)',
  text: '#dce4ec',
  textSecondary: '#8b9bb4',
  textMuted: '#5a6a80',
  textDim: '#3a4a5e',
  white: '#f0f4f8',
  // Semantic
  accent: '#00d4aa',
  accentHover: '#00e8bb',
  accentDim: 'rgba(0,212,170,0.10)',
  accentBorder: 'rgba(0,212,170,0.28)',
  danger: '#ff6b6b',
  dangerDim: 'rgba(255,107,107,0.10)',
  dangerBorder: 'rgba(255,107,107,0.28)',
  warning: '#ffd43b',
  warningDim: 'rgba(255,212,59,0.10)',
  warningBorder: 'rgba(255,212,59,0.28)',
  info: '#4dabf7',
  infoDim: 'rgba(77,171,247,0.10)',
  infoBorder: 'rgba(77,171,247,0.28)',
  purple: '#da77f2',
  purpleDim: 'rgba(218,119,242,0.10)',
  purpleBorder: 'rgba(218,119,242,0.28)',
};

// Standard input styling
export const inputStyle = {
  width: '100%',
  padding: '11px 14px',
  border: `1.5px solid ${C.border}`,
  borderRadius: '8px',
  fontSize: '14px',
  fontFamily: FONTS.mono,
  background: C.bgInput,
  color: C.white,
  outline: 'none',
  transition: 'border-color 0.2s, box-shadow 0.2s',
};

export const inputFocusStyle = {
  borderColor: C.accentBorder,
  boxShadow: `0 0 0 3px ${C.accentDim}`,
};

export const btnPrimary = {
  padding: '13px 28px',
  background: `linear-gradient(135deg, ${C.accent}, #00b894)`,
  border: 'none',
  borderRadius: '10px',
  cursor: 'pointer',
  fontSize: '14px',
  fontWeight: 700,
  color: C.bg,
  fontFamily: FONTS.body,
  boxShadow: `0 6px 24px rgba(0,212,170,0.22)`,
  transition: 'transform 0.15s, box-shadow 0.15s',
};

export const btnSecondary = {
  padding: '11px 22px',
  background: C.bgCard,
  border: `1px solid ${C.border}`,
  borderRadius: '10px',
  cursor: 'pointer',
  fontSize: '13px',
  fontWeight: 600,
  color: C.textSecondary,
  fontFamily: FONTS.body,
  transition: 'all 0.2s',
};
