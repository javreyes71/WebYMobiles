import { MD3LightTheme } from 'react-native-paper';

/**
 * Tokens de diseño de Vento adaptados de frontend/src/theme.js
 * para React Native Paper + StyleSheet.create().
 */
export const ventoColors = {
  primary: '#111827',
  primaryLight: '#374151',
  primaryDark: '#000000',
  secondary: '#0284c7',
  secondaryLight: '#38bdf8',
  secondaryDark: '#0369a1',
  success: '#16a34a',
  successDark: '#15803d',
  error: '#dc2626',
  warning: '#d97706',
  background: '#f9fafb',
  surface: '#ffffff',
  surfaceVariant: '#f3f4f6',
  border: '#e5e7eb',
  text: '#111827',
  textMuted: '#6b7280',
  white: '#ffffff',
};

export const ventoPaperTheme = {
  ...MD3LightTheme,
  roundness: 8,
  colors: {
    ...MD3LightTheme.colors,
    primary: ventoColors.primary,
    onPrimary: ventoColors.white,
    secondary: ventoColors.secondary,
    onSecondary: ventoColors.white,
    error: ventoColors.error,
    background: ventoColors.background,
    surface: ventoColors.surface,
    surfaceVariant: ventoColors.surfaceVariant,
    onSurface: ventoColors.text,
    onSurfaceVariant: ventoColors.textMuted,
    outline: ventoColors.border,
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};
