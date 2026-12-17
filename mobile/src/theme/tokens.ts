export const colors = {
  bg: '#FBF6EE',
  bgDeep: '#F4ECDF',
  surface: '#FFFFFF',
  surfaceAlt: '#F7F1E8',
  line: '#EDE4D6',
  ink: '#18282B',
  inkSoft: '#4E5F62',
  muted: '#93A0A2',

  primary: '#14B8A6',
  primaryDeep: '#0B8577',
  primarySoft: '#DCF6F1',
  primaryGlow: '#7FE7D6',

  nemoLight: '#8BF0DE',
  nemo: '#4FDCC6',
  nemoDark: '#22B9A3',
  blush: '#FBA7A4',

  lavender: '#A891F5',
  lavenderSoft: '#EFEAFE',
  sun: '#FFC947',
  sunSoft: '#FFF4D6',
  coral: '#FF6F61',
  coralSoft: '#FFE7E3',
  sky: '#5AB2FF',
  skySoft: '#E3F1FF',

  white: '#FFFFFF',
  black: '#000000',
  overlay: 'rgba(24, 40, 43, 0.45)',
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
    shadowColor: '#5B4A2E',
    shadowOpacity: 0.07,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  soft: {
    shadowColor: '#5B4A2E',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  glow: {
    shadowColor: '#14B8A6',
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
} as const;
