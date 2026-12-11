// S1-02: Design tokens from DS-001 Section 9 + Kid-Friendly Game World Palette
// Single source of truth for all visual design values.
// Import tokens everywhere — never hard-code a hex value or pixel value.

export const colors = {
  // Brand
  navy900: '#1A3E6E',
  navy700: '#2E6DB4',
  navy500: '#4A90D9',
  navy50: '#E8F2FB',
  ink950: '#1A1A2E',
  ink600: '#555555',
  ink400: '#9CA3AF',
  ink200: '#E2E8F0',
  ink100: '#F1F5F9',
  ink50: '#F8FAFC',
  // Child accents & Game World palette
  indigo900: '#312E81',
  royalBlue: '#2563EB',
  royalBlueDark: '#1D4ED8',
  oceanBlue: '#0EA5E9',
  oceanBlueDark: '#0284C7',
  skyLight: '#E0F2FE',
  skyBorder: '#BAE6FD',
  starGold: '#FFD700',
  goldLight: '#FEF08A',
  goldMid: '#FACC15',
  goldDeep: '#F59E0B',
  goldText: '#713F12',
  coral: '#FF6B6B',
  orangeFlame: '#F97316',
  orangeDeep: '#EA580C',
  orangeShadow: '#C2410C',
  orangeLight: '#FED7AA',
  skyBlue: '#4FC3F7',
  softPurple: '#A78BFA',
  purpleDeep: '#7C3AED',
  purpleShadow: '#6D28D9',
  purpleDark: '#4C1D95',
  purpleSurface: '#FAF5FF',
  pinkPop: '#EC4899',
  emerald: '#10B981',
  emeraldShadow: '#047857',
  teal: '#0D9488',
  tealShadow: '#0F766E',
  cloud: '#F0F9FF',
  cream: '#FFF8DC',
  blush: '#FFF0F6',
  // Podium
  silverLight: '#E2E8F0',
  silverDeep: '#94A3B8',
  bronzeLight: '#FDBA74',
  bronzeDeep: '#D97706',
  bronzeText: '#451A03',
  // Categories
  householdDeep: '#1B6CA8',
  householdLight: '#DBEAFE',
  learningDeep: '#7B2D8B',
  learningLight: '#EDE9FE',
  lifeDeep: '#0D7377',
  lifeLight: '#CCFBF1',
  hobbiesDeep: '#B85C00',
  hobbiesLight: '#FFEDD5',
  // Semantic
  success: '#1B7A34',
  successLight: '#D1FAE5',
  warning: '#B45309',
  warningLight: '#FEF3C7',
  danger: '#9B1C1C',
  dangerLight: '#FEE2E2',
  amber: '#92400E',
  amberLight: '#FFFBEB',
  white: '#FFFFFF',
} as const;

export const spacing = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
} as const;

export const radius = {
  sm: 6,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  full: 9999,
} as const;

export const layout = {
  screenPadding: 16,
  cardGap: 12,
  sectionGap: 24,
  tabBarHeight: 84,
  headerHeight: 56,
  minTapTarget: 48,
  minTapTargetParent: 44,
} as const;

export const typography = {
  // Parent mode (Inter)
  display1: { fontFamily: 'Inter_700Bold', fontSize: 36, lineHeight: 45 },
  heading1: { fontFamily: 'Inter_700Bold', fontSize: 28, lineHeight: 35 },
  heading2: { fontFamily: 'Inter_600SemiBold', fontSize: 22, lineHeight: 27 },
  heading3: { fontFamily: 'Inter_600SemiBold', fontSize: 18, lineHeight: 22 },
  body1: { fontFamily: 'Inter_400Regular', fontSize: 16, lineHeight: 24 },
  body2: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21 },
  caption: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18 },
  label: { fontFamily: 'Inter_500Medium', fontSize: 14, lineHeight: 17 },
  button: { fontFamily: 'Inter_600SemiBold', fontSize: 16, lineHeight: 20 },
  // Child mode (Nunito for display/headings)
  childDisplay: { fontFamily: 'Nunito_800ExtraBold', fontSize: 36, lineHeight: 44 },
  childHeading1: { fontFamily: 'Nunito_800ExtraBold', fontSize: 26, lineHeight: 32 },
  childHeading2: { fontFamily: 'Nunito_700Bold', fontSize: 20, lineHeight: 26 },
  childBody: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 22 },
  childLabel: { fontFamily: 'Nunito_700Bold', fontSize: 13, lineHeight: 17 },
  childButton: { fontFamily: 'Nunito_800ExtraBold', fontSize: 16, lineHeight: 20 },
  childCounter: { fontFamily: 'Nunito_800ExtraBold', fontSize: 52, lineHeight: 65 },
} as const;

export const animation = {
  durationInstant: 100,
  durationFast: 150,
  durationStandard: 200,
  durationSlow: 300,
  durationEnter: 350,
  celebrationShort: 600,
  celebrationLong: 1200,
  // Spring configs for Reanimated
  springSnappy: { damping: 20, stiffness: 300 },
  springBouncy: { damping: 14, stiffness: 220 },
  springGentle: { damping: 25, stiffness: 150 },
} as const;

export const shadows = {
  elevation1: {
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    shadowOpacity: 0.08,
    shadowColor: '#1E3A8A',
    elevation: 2,
  },
  elevation2: {
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    shadowOpacity: 0.12,
    shadowColor: '#1E3A8A',
    elevation: 4,
  },
  elevation3: {
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 16,
    shadowOpacity: 0.16,
    shadowColor: '#1E3A8A',
    elevation: 7,
  },
  elevation4: {
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 24,
    shadowOpacity: 0.22,
    shadowColor: '#1E3A8A',
    elevation: 10,
  },
} as const;

export const categoryColors = {
  Household: { deep: colors.royalBlue, shadow: colors.royalBlueDark, light: colors.householdLight, icon: '🏠' },
  Learning: { deep: colors.purpleDeep, shadow: colors.purpleShadow, light: colors.learningLight, icon: '📚' },
  LifeSkills: { deep: colors.teal, shadow: colors.tealShadow, light: colors.lifeLight, icon: '🌱' },
  Hobbies: { deep: colors.orangeDeep, shadow: colors.orangeShadow, light: colors.hobbiesLight, icon: '🎨' },
} as const;
