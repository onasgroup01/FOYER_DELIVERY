import { Platform } from 'react-native';

const tintColorLight = '#106ebe';
const tintColorDark = '#3b82f6';

export const Colors = {
  light: {
    text: '#111827',
    background: '#ffffff',
    tint: tintColorLight,
    icon: '#4b5563',
    tabIconDefault: '#9ca3af',
    tabIconSelected: tintColorLight,
  },
  dark: {
    text: '#f9fafb',
    background: '#111827',
    tint: tintColorDark,
    icon: '#d1d5db',
    tabIconDefault: '#6b7280',
    tabIconSelected: tintColorDark,
  },
  primary: {
    main: '#106ebe',
    light: '#3b82f6',
    dark: '#0c5494',
    50: '#eff6ff',
    100: '#dbeafe',
    200: '#bfdbfe',
    300: '#93c5fd',
    400: '#60a5fa',
    500: '#106ebe',
    600: '#0c5494',
    700: '#094173',
    800: '#062e52',
    900: '#041f38'
  },
  secondary: {
    main: '#10b981',
    light: '#34d399',
    dark: '#059669',
    50: '#ecfdf5',
    100: '#d1fae5',
    200: '#a7f3d0',
    300: '#6ee7b7',
    400: '#34d399',
    500: '#10b981',
    600: '#059669',
    700: '#047857',
    800: '#065f46',
    900: '#064e3b'
  },
  accent: {
    pink: '#ec4899',
    red: '#ef4444',
  },
  neutral: {
    white: '#ffffff',
    black: '#000000',
    gray: {
      50: '#f9fafb',
      100: '#f3f4f6',
      200: '#e5e7eb',
      300: '#d1d5db',
      400: '#9ca3af',
      500: '#6b7280',
      600: '#4b5563',
      700: '#374151',
      800: '#1f2937',
      900: '#111827'
    }
  },
  semantic: {
    success: '#10b981',
    warning: '#f59e0b',
    error: '#ef4444',
    info: '#106ebe'
  },
  background: {
    primary: '#ffffff',
    secondary: '#f9fafb',
    tertiary: '#f3f4f6'
  },
  textToken: {
    primary: '#111827',
    secondary: '#4b5563',
    tertiary: '#9ca3af',
    inverse: '#ffffff'
  },
  rating: {
    star: '#fbbf24',
    background: '#fef3c7'
  },
  favorite: {
    active: '#ef4444',
    inactive: '#6b7280'
  },
  status: {
    pending: '#f59e0b',
    confirmed: '#3b82f6',
    preparing: '#8b5cf6',
    ready: '#10b981',
    completed: '#059669',
    cancelled: '#ef4444',
    onTheWay: '#106ebe',
    delivered: '#10b981'
  }
};

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});

export const Typography = {
  fontSizes: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 20,
    '2xl': 24,
    '3xl': 30,
    '4xl': 36,
    '5xl': 48,
  },
  fontWeights: {
    light: '300' as const,
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    extrabold: '800' as const,
    black: '900' as const,
  },
  lineHeights: {
    none: 1,
    tight: 1.25,
    snug: 1.375,
    normal: 1.5,
    relaxed: 1.625,
    loose: 2,
  },
};

export const TextStyles = {
  h1: { fontSize: 36, fontWeight: '700' as const, lineHeight: 36 * 1.25 },
  h2: { fontSize: 30, fontWeight: '700' as const, lineHeight: 30 * 1.25 },
  h3: { fontSize: 24, fontWeight: '600' as const, lineHeight: 24 * 1.375 },
  h4: { fontSize: 20, fontWeight: '600' as const, lineHeight: 20 * 1.5 },
  h5: { fontSize: 18, fontWeight: '600' as const, lineHeight: 18 * 1.5 },
  h6: { fontSize: 16, fontWeight: '600' as const, lineHeight: 16 * 1.5 },
  bodyLarge: { fontSize: 18, fontWeight: '400' as const, lineHeight: 18 * 1.625 },
  body: { fontSize: 16, fontWeight: '400' as const, lineHeight: 16 * 1.5 },
  bodySmall: { fontSize: 14, fontWeight: '400' as const, lineHeight: 14 * 1.5 },
  caption: { fontSize: 12, fontWeight: '400' as const, lineHeight: 12 * 1.5 },
  overline: { 
    fontSize: 12, 
    fontWeight: '600' as const, 
    lineHeight: 12 * 1.5, 
    textTransform: 'uppercase' as const, 
    letterSpacing: 1.2 
  },
  buttonLarge: { fontSize: 16, fontWeight: '600' as const, lineHeight: 16 * 1.5 },
  button: { fontSize: 14, fontWeight: '600' as const, lineHeight: 14 * 1.5 },
  buttonSmall: { fontSize: 12, fontWeight: '600' as const, lineHeight: 12 * 1.5 },
};
