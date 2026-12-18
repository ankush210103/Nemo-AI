/**
 * Palette — blue shades and white
 *   #E9F1FA light blue  — app background
 *   #00ABE4 bright blue — primary actions, highlights, Nemo
 *   #FFFFFF white       — cards and surfaces
 * Text uses a deep navy for contrast; supporting tints are mixed from the blues.
 */
const palette = {
  lightBlue: '#E9F1FA',
  brightBlue: '#00ABE4',
  navy: '#0B2540',
} as const;

export const colors = {
  ...palette,

  bg: palette.lightBlue,
  bgDeep: '#D7E5F4',
  surface: '#FFFFFF',
  surfaceAlt: '#F3F8FD',
  line: '#D6E4F2',
  ink: palette.navy,
  inkSoft: '#3D5673',
  muted: '#7189A6',

  primary: palette.brightBlue,
  /** Darker blue for text and icons on white, where #00ABE4 is too light to read. */
  primaryDeep: '#0077A8',
  primarySoft: '#DAF2FC',
  primaryGlow: '#7FD6F3',
  mintLine: '#B5E4F6',

  /** Hero gradient on the dashboard. */
  heroStart: '#0CB6EE',
  heroEnd: '#0284C7',

  nemoLight: '#A6E6FB',
  nemo: '#3CC3EE',
  nemoDark: '#0A98C9',
  blush: '#FFA9B6',

  // Accents
  lavender: '#5B6CF0',
  lavenderSoft: '#E7EAFD',
  lavenderLine: '#D3D9FB',
  lavenderInk: '#3A47B8',

  sun: '#F5A524',
  sunSoft: '#FEF3DC',
  sunLine: '#F8E0AE',
  sunInk: '#8A5A00',

  coral: '#EF5A5A',
  coralSoft: '#FDE8E8',
  coralLine: '#F8CACA',

  sky: palette.brightBlue,
  skySoft: '#DAF2FC',

  white: '#FFFFFF',
  black: '#000000',
  overlay: 'rgba(11, 37, 64, 0.45)',
} as const;

export const radius = { sm: 10, md: 16, lg: 22, xl: 28, pill: 999 } as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 40 } as const;

export const fonts = {
  regular: 'Nunito_400Regular',
  medium: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  heavy: 'Nunito_800ExtraBold',
  black: 'Nunito_900Black',
} as const;

export const shadow = {
  card: {
    shadowColor: palette.navy,
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  soft: {
    shadowColor: palette.navy,
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  glow: {
    shadowColor: palette.brightBlue,
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
} as const;
