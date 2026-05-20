// ========================================
// OVULINE — Professional Design System
// Medical-grade, Flo-inspired, accessible
// ========================================

export const COLORS = {
  // Core palette — soft clinical pink
  primary: '#E8919A',        // Muted rose primary
  primaryDark: '#C97680',    // Darker rose for emphasis
  primaryLight: '#FFF0F2',   // Very light pink tint
  primaryMuted: '#F5D5D8',   // Soft pink for calendar highlights

  // Prediction / fertility
  predicted: '#F8E1E4',      // Shaded pink for predicted days
  fertile: '#E0F0E8',        // Soft green for fertile window
  ovulation: '#D1E8F0',      // Soft blue for ovulation

  // Background
  background: '#FFFFFF',
  backgroundAlt: '#FAFAFA',

  // Surfaces
  surface: '#FFFFFF',
  surfaceAlt: '#F7F7F7',
  surfaceElevated: '#FFFFFF',

  // Text
  text: '#1A1A1A',
  textSecondary: '#6B6B6B',
  textTertiary: '#A0A0A0',
  textInverse: '#FFFFFF',

  // Borders
  border: '#E8E8E8',
  borderLight: '#F0F0F0',

  // Status
  success: '#4CAF82',
  danger: '#D64545',
  dangerBg: '#FFF2F2',

  // Risk
  riskHigh: '#D64545',
  riskMedium: '#E6A23C',
  riskLow: '#4CAF82',

  // Accent — warm gray
  accent: '#8B7E74',
  accentLight: '#F0EBE6',

  // Flow intensity
  flowLight: '#F5D5D8',
  flowMedium: '#E8919A',
  flowHeavy: '#C97680',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
  xxl: 40,
};

export const FONT_SIZES = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 17,
  xl: 20,
  xxl: 26,
  title: 30,
};

export const RADIUS = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  full: 100,
};

export const SHADOWS = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 5,
  },
};
