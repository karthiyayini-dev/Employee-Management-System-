import React from 'react';
import { getInitials } from '../../utils/formatters';

const AVATAR_PALETTES = [
  { bg: '#E0E7FF', fg: '#1E3A8A' },
  { bg: '#DBEAFE', fg: '#1E40AF' },
  { bg: '#D1FAE5', fg: '#065F46' },
  { bg: '#FEF3C7', fg: '#92400E' },
  { bg: '#E2E8F0', fg: '#1E293B' },
  { bg: '#FCE7F3', fg: '#9D174D' },
];

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function Avatar({ name, email, size = 36 }) {
  const seed = (name || email || 'EM').trim();
  const palette = AVATAR_PALETTES[hashString(seed) % AVATAR_PALETTES.length];
  const initials = getInitials(name, email);

  return (
    <span
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        backgroundColor: palette.bg,
        color: palette.fg,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 600,
        fontSize: Math.max(11, Math.round(size * 0.36)),
        flexShrink: 0,
        letterSpacing: '0.02em',
      }}
    >
      {initials}
    </span>
  );
}
