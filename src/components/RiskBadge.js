import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, SPACING, FONT_SIZES, RADIUS } from '../theme';

export default function RiskBadge({ level }) {
    const color = level === 'high' ? COLORS.riskHigh : level === 'medium' ? COLORS.riskMedium : COLORS.riskLow;
    const bg = level === 'high' ? COLORS.dangerBg : level === 'medium' ? COLORS.warningBg : COLORS.successBg;
    const label = level === 'high' ? 'HIGH' : level === 'medium' ? 'MEDIUM' : 'LOW';
    return (
        <View style={[s.badge, { backgroundColor: bg }]}>
            <View style={[s.dot, { backgroundColor: color }]} />
            <Text style={[s.text, { color }]}>{label}</Text>
        </View>
    );
}

const s = StyleSheet.create({
    badge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.sm + 2, paddingVertical: SPACING.xs, borderRadius: RADIUS.full },
    dot: { width: 8, height: 8, borderRadius: 4, marginRight: SPACING.xs },
    text: { fontSize: FONT_SIZES.xs, fontWeight: '700', letterSpacing: 0.5 },
});
