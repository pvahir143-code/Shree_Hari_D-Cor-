import type { DecorCategory } from '../types/erp';

interface IconProps {
  className?: string;
}

export function DefaultShowroomLogo({ className = 'w-11 h-11' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-label="Shree Hari D'Cor Emblem">
      <defs>
        <linearGradient id="shdTealGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#093d50" />
          <stop offset="100%" stopColor="#136886" />
        </linearGradient>
        <linearGradient id="shdGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f4d384" />
          <stop offset="100%" stopColor="#b68a2c" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill="url(#shdTealGrad)" />
      <circle cx="32" cy="32" r="26.5" fill="none" stroke="url(#shdGoldGrad)" strokeWidth="1.6" />
      {/* Architectural house roof & drape motif */}
      <path
        d="M17 29L32 16L47 29"
        fill="none"
        stroke="url(#shdGoldGrad)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        x="32"
        y="43"
        textAnchor="middle"
        fill="#f8e3ae"
        fontSize="16"
        fontWeight="800"
        fontFamily="Plus Jakarta Sans, sans-serif"
        letterSpacing="0.8"
      >
        SH
      </text>
    </svg>
  );
}

export function DecorCategoryIcon({
  category,
  className = 'w-5 h-5',
}: {
  category: DecorCategory;
  className?: string;
}) {
  switch (category) {
    case 'curtains':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <path d="M3 4h18" />
          <path d="M5 4v16c2.5-1.2 4-3.5 4.5-7 .5 3.5 1 6 2.5 7V4" />
          <path d="M19 4v16c-2.5-1.2-4-3.5-4.5-7-.5 3.5-1 6-2.5 7V4" />
        </svg>
      );
    case 'blinds':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <rect x="3" y="4" width="18" height="3" rx="1" />
          <path d="M4 10h16M4 14h16M4 18h14" />
          <path d="M19 7v11" />
          <circle cx="19" cy="19.5" r="1.2" />
        </svg>
      );
    case 'sofa':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <path d="M4 11V8a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v3" />
          <path d="M2 13a2 2 0 0 1 2-2h1a2 2 0 0 1 2 2v2h10v-2a2 2 0 0 1 2-2h1a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-4z" />
          <path d="M5 19v2M19 19v2" />
        </svg>
      );
    case 'wallpaper':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <rect x="4" y="3" width="13" height="18" rx="1.5" />
          <path d="M17 6h2a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3h-1" />
          <path d="M8 8l2.5 2.5L13 8M8 14l2.5 2.5L13 14" />
        </svg>
      );
    case 'flooring':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <rect x="3" y="4" width="18" height="16" rx="1.5" />
          <path d="M3 10h18M3 15h18" />
          <path d="M9 4v6M15 10v5M11 15v5" />
        </svg>
      );
    case 'mattress':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <rect x="3" y="8" width="18" height="9" rx="2" />
          <path d="M6 8V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 12 6v2" />
          <path d="M12 8V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 18 6v2" />
          <path d="M3 13h18M5 17v2M19 17v2" />
        </svg>
      );
  }
}
