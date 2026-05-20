// ========================================
// OVULINE — Icon System (replaces emojis)
// Uses @expo/vector-icons (built into Expo)
// ========================================
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { MaterialCommunityIcons, Ionicons, Feather, FontAwesome5 } from '@expo/vector-icons';
import { COLORS } from '../theme';

// Reusable icon wrapper
function IconCircle({ children, bg = COLORS.primaryLight, size = 40 }) {
    return <View style={[s.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: bg }]}>{children}</View>;
}

// === App Icons ===
export const CalendarIcon = ({ size = 22, color = COLORS.primary }) => <MaterialCommunityIcons name="calendar-month" size={size} color={color} />;
export const ClipboardIcon = ({ size = 22, color = COLORS.primary }) => <Feather name="clipboard" size={size} color={color} />;
export const SOSIcon = ({ size = 22, color = '#FFF' }) => <MaterialCommunityIcons name="alert-octagon" size={size} color={color} />;
export const HeartIcon = ({ size = 22, color = COLORS.primary }) => <Ionicons name="heart" size={size} color={color} />;
export const LeafIcon = ({ size = 22, color = COLORS.accent }) => <Ionicons name="leaf" size={size} color={color} />;
export const MicIcon = ({ size = 22, color = '#FFF' }) => <Ionicons name="mic" size={size} color={color} />;
export const SpeakerIcon = ({ size = 22, color = COLORS.accent }) => <Ionicons name="volume-high" size={size} color={color} />;
export const ThinkIcon = ({ size = 22, color = COLORS.primary }) => <MaterialCommunityIcons name="head-lightbulb" size={size} color={color} />;
export const PhoneIcon = ({ size = 22, color = COLORS.primary }) => <Feather name="phone-call" size={size} color={color} />;
export const SMSIcon = ({ size = 22, color = COLORS.primary }) => <Feather name="message-circle" size={size} color={color} />;
export const HomeIcon = ({ size = 22, color = COLORS.primary }) => <Ionicons name="home" size={size} color={color} />;
export const SettingsIcon = ({ size = 22, color = COLORS.textSecondary }) => <Ionicons name="person-circle" size={size} color={color} />;
export const WellnessIcon = ({ size = 22, color = COLORS.accent }) => <Ionicons name="leaf" size={size} color={color} />;
export const BackIcon = ({ size = 22, color = COLORS.text }) => <Ionicons name="chevron-back" size={size} color={color} />;
export const LocationIcon = ({ size = 22, color = COLORS.primary }) => <Ionicons name="location" size={size} color={color} />;
export const BellIcon = ({ size = 22, color = COLORS.primary }) => <Ionicons name="notifications" size={size} color={color} />;
export const StorageIcon = ({ size = 22, color = COLORS.primary }) => <Ionicons name="save" size={size} color={color} />;
export const CheckIcon = ({ size = 18, color = '#FFF' }) => <Ionicons name="checkmark" size={size} color={color} />;
export const CloseIcon = ({ size = 18, color = COLORS.riskMedium }) => <Ionicons name="close" size={size} color={color} />;
export const ArrowUpIcon = ({ size = 20, color = '#FFF' }) => <Ionicons name="arrow-up" size={size} color={color} />;
export const ReplayIcon = ({ size = 18, color = COLORS.accent }) => <Ionicons name="refresh" size={size} color={color} />;
export const HospitalIcon = ({ size = 22, color = COLORS.danger }) => <FontAwesome5 name="hospital" size={size} color={color} />;
export const UserIcon = ({ size = 22, color = COLORS.text }) => <Ionicons name="person" size={size} color={color} />;
export const LogoutIcon = ({ size = 22, color = COLORS.danger }) => <Ionicons name="log-out" size={size} color={color} />;
export const PlayIcon = ({ size = 22, color = '#FFF' }) => <Ionicons name="play" size={size} color={color} />;
export const PauseIcon = ({ size = 22, color = '#FFF' }) => <Ionicons name="pause" size={size} color={color} />;
export const BookIcon = ({ size = 22, color = COLORS.primary }) => <Ionicons name="book" size={size} color={color} />;

// Symptom icons
export const PainIcon = ({ size = 22, color = COLORS.riskHigh }) => <MaterialCommunityIcons name="flash-alert" size={size} color={color} />;
export const BleedingIcon = ({ size = 22, color = COLORS.riskHigh }) => <FontAwesome5 name="tint" size={size} color={color} />;
export const DizzyIcon = ({ size = 22, color = COLORS.riskMedium }) => <MaterialCommunityIcons name="head-flash" size={size} color={color} />;
export const FeverIcon = ({ size = 22, color = COLORS.riskMedium }) => <FontAwesome5 name="thermometer-half" size={size} color={color} />;
export const MissedIcon = ({ size = 22, color = COLORS.riskHigh }) => <MaterialCommunityIcons name="calendar-remove" size={size} color={color} />;
export const NauseaIcon = ({ size = 22, color = COLORS.riskMedium }) => <MaterialCommunityIcons name="emoticon-sick" size={size} color={color} />;
export const HeadacheIcon = ({ size = 22, color = COLORS.riskLow }) => <MaterialCommunityIcons name="head-cog" size={size} color={color} />;
export const FatigueIcon = ({ size = 22, color = COLORS.riskLow }) => <MaterialCommunityIcons name="sleep" size={size} color={color} />;
export const BackPainIcon = ({ size = 22, color = COLORS.riskMedium }) => <MaterialCommunityIcons name="human" size={size} color={color} />;

// Care icons
export const YogaIcon = ({ size = 22, color = COLORS.accent }) => <MaterialCommunityIcons name="yoga" size={size} color={color} />;
export const NutritionIcon = ({ size = 22, color = COLORS.success }) => <MaterialCommunityIcons name="food-apple" size={size} color={color} />;
export const WaterIcon = ({ size = 22, color = '#4A90D9' }) => <Ionicons name="water" size={size} color={color} />;
export const RelaxIcon = ({ size = 22, color = COLORS.primary }) => <MaterialCommunityIcons name="flower-tulip" size={size} color={color} />;

// Wellness icons
export const HygieneIcon = ({ size = 22, color = COLORS.accent }) => <MaterialCommunityIcons name="hand-wash" size={size} color={color} />;
export const AnemiaIcon = ({ size = 22, color = COLORS.riskHigh }) => <FontAwesome5 name="tint" size={size} color={color} />;
export const CycleIcon = ({ size = 22, color = COLORS.primary }) => <MaterialCommunityIcons name="calendar-heart" size={size} color={color} />;
export const MentalIcon = ({ size = 22, color = COLORS.accent }) => <MaterialCommunityIcons name="head-heart" size={size} color={color} />;

export { IconCircle };

const s = StyleSheet.create({
    circle: { alignItems: 'center', justifyContent: 'center' },
});
