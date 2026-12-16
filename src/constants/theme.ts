import { StyleSheet } from 'react-native';

export const Colors = {
  light: {
    text: '#0F172A',
    textSecondary: '#64748B',
    background: '#FFFFFF',
    backgroundElement: '#F8FAFC',
    backgroundSelected: '#E2E8F0',
  },
  dark: {
    text: '#F8FAFC',
    textSecondary: '#94A3B8',
    background: '#0F172A',
    backgroundElement: '#1E293B',
    backgroundSelected: '#334155',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light;

export const Fonts = {
  mono: 'monospace',
} as const;

export const Spacing = {
  half: 4,
  one: 8,
  two: 12,
  three: 16,
  four: 20,
  five: 24,
  six: 32,
} as const;

/**
 * EduSync AI brand palette — vibrant indigo → violet → pink.
 * Use these tokens for new UI instead of hard-coded hex values.
 */
export const Brand = {
  primary: '#7C3AED',
  primaryDark: '#6D28D9',
  primarySoft: '#F3EEFF',
  primaryTint: '#EDE4FF',
  indigo: '#4F46E5',
  pink: '#EC4899',
  cyan: '#06B6D4',
  amber: '#F59E0B',
  emerald: '#10B981',
  ink: '#1E1B4B',
  inkSoft: '#4B4870',
  muted: '#6B6A8A',
  border: '#ECE7FB',
  surface: '#FFFFFF',
  background: '#F6F4FE',
} as const;

export const Gradients = {
  brand: ['#4F46E5', '#7C3AED', '#C026D3'] as const,
  hero: ['#3730A3', '#6D28D9', '#DB2777'] as const,
  button: ['#6366F1', '#8B5CF6', '#EC4899'] as const,
  sunrise: ['#F97316', '#EC4899'] as const,
  ocean: ['#06B6D4', '#3B82F6'] as const,
  mint: ['#10B981', '#14B8A6'] as const,
  grape: ['#8B5CF6', '#6366F1'] as const,
  gold: ['#F59E0B', '#F97316'] as const,
} as const;

export const MaxContentWidth = 640;
export const BottomTabInset = 60;

export const cleanTabStyles = StyleSheet.create({
  screenBg: {
    flex: 1,
    backgroundColor: '#F6F4FE',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 46,
    paddingBottom: 32,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: '#ECE7FB',
    marginBottom: 14,
    shadowColor: '#6D28D9',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1E1B4B',
    marginBottom: 8,
  },
  bodyMuted: {
    fontSize: 13,
    color: '#6B6A8A',
    lineHeight: 19,
  },
  primaryBtn: {
    backgroundColor: '#7C3AED',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});