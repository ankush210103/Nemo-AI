import { Text as RNText, type TextProps, type TextStyle } from 'react-native';
import { colors, fonts } from '@/theme/tokens';

const variants = {
  display: { fontFamily: fonts.black, fontSize: 36, lineHeight: 42, letterSpacing: -0.8 },
  h1: { fontFamily: fonts.black, fontSize: 28, lineHeight: 34, letterSpacing: -0.5 },
  h2: { fontFamily: fonts.heavy, fontSize: 22, lineHeight: 28, letterSpacing: -0.3 },
  h3: { fontFamily: fonts.heavy, fontSize: 18, lineHeight: 24 },
  title: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22 },
  body: { fontFamily: fonts.medium, fontSize: 15.5, lineHeight: 22 },
  bodyRegular: { fontFamily: fonts.regular, fontSize: 15.5, lineHeight: 22 },
  small: { fontFamily: fonts.medium, fontSize: 13.5, lineHeight: 19 },
  caption: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16 },
  label: { fontFamily: fonts.heavy, fontSize: 11.5, lineHeight: 14, letterSpacing: 1.1, textTransform: 'uppercase' },
  number: { fontFamily: fonts.black, fontSize: 32, lineHeight: 38, letterSpacing: -0.8, fontVariant: ['tabular-nums'] },
} satisfies Record<string, TextStyle>;

export type TextVariant = keyof typeof variants;

interface Props extends TextProps {
  variant?: TextVariant;
  color?: string;
  align?: TextStyle['textAlign'];
}

export function Text({ variant = 'body', color = colors.ink, align, style, ...rest }: Props) {
  return <RNText {...rest} style={[variants[variant], { color, textAlign: align }, style]} />;
}
