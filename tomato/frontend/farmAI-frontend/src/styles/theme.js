/**
 * theme.js — single source of truth for all design tokens.
 * Import { COLORS, FONTS, SHADOWS } wherever you need them.
 */

export const COLORS = {
  // Brand palette (from design reference)
  dark:    '#164A41',
  mid:     '#4D774E',
  light:   '#9DC88D',
  amber:   '#F1B24A',
  white:   '#FFFFFF',
  ink:     '#0D2B26',
  mist:    '#E8F5E2',

  // Semantic
  danger:  '#f87171',
  info:    '#7dd3fc',
  success: '#86efac',
  warning: '#F1B24A',

  // Surfaces
  surface1:  'rgba(255,255,255,0.04)',
  surface2:  'rgba(255,255,255,0.07)',
  surface3:  'rgba(255,255,255,0.10)',
  border1:   'rgba(157,200,141,0.13)',
  border2:   'rgba(157,200,141,0.22)',
  borderAmber: 'rgba(241,178,74,0.35)',
}

export const FONTS = {
  display: "'Playfair Display', Georgia, serif",
  body:    "'Outfit', system-ui, sans-serif",
  mono:    "'Fira Code', monospace",
}

export const SHADOWS = {
  amber: '0 12px 32px rgba(241,178,74,0.35)',
  green: '0 8px 24px rgba(77,119,78,0.4)',
  dark:  '0 16px 48px rgba(0,0,0,0.5)',
}

export const RADII = {
  sm:  8,
  md:  12,
  lg:  18,
  xl:  24,
  pill: 50,
}

// Unsplash hero images (high-res, tomato/plant themed)
export const IMAGES = {
  heroPrimary:   'https://images.unsplash.com/photo-1592841200221-a6898f307baa?auto=format&fit=crop&w=1920&q=85',
  heroSecondary: 'https://images.unsplash.com/photo-1566842600175-97dca489844f?auto=format&fit=crop&w=1920&q=85',
  heroThird:     'https://images.unsplash.com/photo-1500651230702-0e2d8a49d4ad?auto=format&fit=crop&w=1600&q=80',
  leaf:          'https://images.unsplash.com/photo-1603048588665-791ca8aea617?auto=format&fit=crop&w=800&q=80',
  plant:         'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=800&q=80',
  tomatoes:      'https://images.unsplash.com/photo-1546793665-c74683f339c1?auto=format&fit=crop&w=800&q=80',
  field:         'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80',
}
