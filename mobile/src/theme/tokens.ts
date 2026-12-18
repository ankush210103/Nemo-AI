/**
 * Palette
 *   #88BDBC mist    — Nemo, highlights, glows
 *   #254E58 teal    — primary actions, hero surfaces
 *   #112D32 night   — text, darkest surfaces
 *   #4F4A41 bark    — secondary text, warm accents
 *   #6E6658 taupe   — muted text, info accents
 * Supporting tints below are mixed from these five.
 */
const palette = {
  mist: '#88BDBC',
  teal: '#254E58',
  night: '#112D32',
  bark: '#4F4A41',
  taupe: '#6E6658',
} as const;

export const colors = {
  ...palette,

  bg: '#EEF5F4',
  bgDeep: '#DCEAE9',
  surface: '#FFFFFF',
  surfaceAlt: '#E6F0EF',
  line: '#D3E3E2',
  ink: palette.night,
  inkSoft: palette.bark,
  muted: palette.taupe,

  primary: palette.teal,
  primaryDeep: palette.night,
  primarySoft: '#D9EAE9',
  primaryGlow: palette.mist,
  mintLine: '#BCD8D7',

  nemoLight: '#B6DDDB',
  nemo: palette.mist,
  nemoDark: '#5F9898',
  blush: '#F0A9A0',

  // Accents, harmonised with the palette.
  lavender: palette.taupe,
  lavenderSoft: '#ECE8E1',
  lavenderLine: '#DDD6CB',
  lavenderInk: palette.bark,

  sun: '#C9A46A',
  sunSoft: '#F3ECDF',
  sunLine: '#E6D8BE',
  sunInk: '#7A5F2E',

  coral: '#B85C4A',
  coralSoft: '#F6E4DF',
  coralLine: '#EBCCC4',

  sky: '#4F7F8C',
  skySoft: '#DCE8EB',

  white: '#FFFFFF',
  black: '#000000',
  overlay: 'rgba(17, 45, 50, 0.5)',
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
    shadowColor: palette.night,
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  soft: {
    shadowColor: palette.night,
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  glow: {
    shadowColor: palette.teal,
    shadowOpacity: 0.3,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
} as const;
