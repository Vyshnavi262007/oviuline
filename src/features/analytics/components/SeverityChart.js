// Severity Distribution — Custom Visualization (no paths-js dependency)
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZES, RADIUS, SHADOWS } from '../../../theme';

const SEV = {
    mild: { label: 'Mild', color: '#4CAF50', icon: 'checkmark-circle' },
    moderate: { label: 'Moderate', color: '#FF9800', icon: 'warning' },
    severe: { label: 'Severe', color: '#F44336', icon: 'alert-circle' },
};

export default function SeverityChart({ data }) {
    const { mild = 0, moderate = 0, severe = 0 } = data || {};
    const total = mild + moderate + severe;

    if (total === 0) {
        return (
            <View style={s.card}>
                <Text style={s.title}>Severity Distribution</Text>
                <View style={s.empty}><Text style={s.emptyText}>No data available</Text></View>
            </View>
        );
    }

    const items = [
        { key: 'mild', count: mild },
        { key: 'moderate', count: moderate },
        { key: 'severe', count: severe },
    ];

    return (
        <View style={s.card}>
            <Text style={s.title}>Severity Distribution</Text>

            {/* Stacked bar */}
            <View style={s.stackedBar}>
                {items.map(({ key, count }) => {
                    const pct = total > 0 ? (count / total) * 100 : 0;
                    if (pct === 0) return null;
                    return <View key={key} style={[s.stackSegment, { width: `${pct}%`, backgroundColor: SEV[key].color }]} />;
                })}
            </View>

            {/* Detail rows */}
            {items.map(({ key, count }) => {
                const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                const { label, color, icon } = SEV[key];
                return (
                    <View key={key} style={s.row}>
                        <Ionicons name={icon} size={16} color={color} />
                        <Text style={s.label}>{label}</Text>
                        <View style={s.barTrack}>
                            <View style={[s.barFill, { width: `${total > 0 ? (count / total) * 100 : 0}%`, backgroundColor: color }]} />
                        </View>
                        <Text style={s.count}>{count}</Text>
                        <View style={[s.pctBadge, { backgroundColor: color + '15' }]}>
                            <Text style={[s.pctText, { color }]}>{pct}%</Text>
                        </View>
                    </View>
                );
            })}

            <View style={s.totalRow}>
                <Text style={s.totalLabel}>Total Cases</Text>
                <Text style={s.totalValue}>{total}</Text>
            </View>
        </View>
    );
}

const s = StyleSheet.create({
    card: { marginHorizontal: SPACING.lg, marginTop: SPACING.md, backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.borderLight, ...SHADOWS.sm },
    title: { fontSize: FONT_SIZES.sm, fontWeight: '700', color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: SPACING.md },
    empty: { height: 120, justifyContent: 'center', alignItems: 'center' },
    emptyText: { fontSize: FONT_SIZES.sm, color: COLORS.textTertiary },
    stackedBar: { flexDirection: 'row', height: 14, borderRadius: 7, overflow: 'hidden', marginBottom: SPACING.md },
    stackSegment: { height: '100%' },
    row: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 6 },
    label: { width: 64, fontSize: FONT_SIZES.xs, fontWeight: '600', color: COLORS.text },
    barTrack: { flex: 1, height: 8, backgroundColor: COLORS.surfaceAlt, borderRadius: 4, overflow: 'hidden' },
    barFill: { height: '100%', borderRadius: 4 },
    count: { width: 28, fontSize: FONT_SIZES.xs, fontWeight: '700', color: COLORS.text, textAlign: 'right' },
    pctBadge: { borderRadius: 8, paddingHorizontal: 6, paddingVertical: 1, marginLeft: 4 },
    pctText: { fontSize: 10, fontWeight: '700' },
    totalRow: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: COLORS.borderLight, paddingTop: 8, marginTop: 4 },
    totalLabel: { fontSize: FONT_SIZES.xs, fontWeight: '600', color: COLORS.textTertiary },
    totalValue: { fontSize: FONT_SIZES.sm, fontWeight: '800', color: COLORS.text },
});
