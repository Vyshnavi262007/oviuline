// Age Group Distribution — Custom Bar Visualization (no paths-js dependency)
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, SPACING, FONT_SIZES, RADIUS, SHADOWS } from '../../../theme';

const BAR_COLORS = ['#E91E63', '#9C27B0', '#3F51B5', '#00BCD4', '#4CAF50', '#FF9800', '#795548'];

export default function AgeGroupChart({ data }) {
    const entries = Object.entries(data || {}).sort((a, b) => b[1] - a[1]);
    if (entries.length === 0) {
        return (
            <View style={s.card}>
                <Text style={s.title}>Age Group Distribution</Text>
                <View style={s.empty}><Text style={s.emptyText}>No data available</Text></View>
            </View>
        );
    }

    const max = Math.max(...entries.map(([, v]) => v), 1);
    const total = entries.reduce((sum, [, v]) => sum + v, 0);

    return (
        <View style={s.card}>
            <Text style={s.title}>Age Group Distribution</Text>
            {entries.map(([name, count], i) => {
                const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                const barWidth = max > 0 ? (count / max) * 100 : 0;
                const color = BAR_COLORS[i % BAR_COLORS.length];
                return (
                    <View key={name} style={s.row}>
                        <View style={s.labelWrap}>
                            <View style={[s.colorDot, { backgroundColor: color }]} />
                            <Text style={s.label} numberOfLines={1}>{name}</Text>
                        </View>
                        <View style={s.barTrack}>
                            <View style={[s.barFill, { width: `${barWidth}%`, backgroundColor: color }]} />
                        </View>
                        <Text style={s.count}>{count}</Text>
                        <Text style={s.pct}>{pct}%</Text>
                    </View>
                );
            })}
            <View style={s.totalRow}>
                <Text style={s.totalLabel}>Total</Text>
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
    row: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    labelWrap: { width: 80, flexDirection: 'row', alignItems: 'center' },
    colorDot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
    label: { fontSize: 11, color: COLORS.text, fontWeight: '500', flex: 1 },
    barTrack: { flex: 1, height: 10, backgroundColor: COLORS.surfaceAlt, borderRadius: 5, overflow: 'hidden', marginHorizontal: 8 },
    barFill: { height: '100%', borderRadius: 5 },
    count: { width: 30, fontSize: FONT_SIZES.xs, fontWeight: '700', color: COLORS.text, textAlign: 'right' },
    pct: { width: 35, fontSize: 10, color: COLORS.textTertiary, textAlign: 'right' },
    totalRow: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: COLORS.borderLight, paddingTop: 8, marginTop: 4 },
    totalLabel: { fontSize: FONT_SIZES.xs, fontWeight: '600', color: COLORS.textTertiary },
    totalValue: { fontSize: FONT_SIZES.sm, fontWeight: '800', color: COLORS.text },
});
