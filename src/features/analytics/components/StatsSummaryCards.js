// Stats Summary Cards — Top-level KPIs
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZES, RADIUS, SHADOWS } from '../../../theme';

export default function StatsSummaryCards({ metrics }) {
    const cards = [
        { label: 'Total Reports', value: metrics.total.toLocaleString(), icon: 'document-text', color: COLORS.primary },
        { label: 'Severe Cases', value: metrics.severeCases.toLocaleString(), icon: 'alert-circle', color: COLORS.danger },
        { label: 'Most Reported', value: metrics.mostReportedIssue, icon: 'trending-up', color: '#FF9800' },
        { label: 'Top Age Group', value: metrics.highestAgeGroup, icon: 'people', color: '#9C27B0' },
        { label: 'Top Region', value: metrics.mostAffectedRegion, icon: 'location', color: '#00BCD4' },
        { label: 'Growth', value: `${metrics.growthPercent > 0 ? '+' : ''}${metrics.growthPercent}%`, icon: metrics.trendDirection === 'increasing' ? 'arrow-up' : metrics.trendDirection === 'decreasing' ? 'arrow-down' : 'remove', color: metrics.growthPercent > 0 ? '#4CAF50' : metrics.growthPercent < 0 ? COLORS.danger : COLORS.textTertiary },
    ];

    const secondRow = [
        { label: 'Avg/Month', value: metrics.avgPerMonth.toLocaleString(), icon: 'calendar', color: '#607D8B' },
        { label: 'Severity %', value: `${metrics.severityRatio}%`, icon: 'warning', color: '#F44336' },
        { label: 'Trend', value: metrics.trendDirection, icon: 'analytics', color: '#3F51B5' },
    ];

    return (
        <View style={s.container}>
            <Text style={s.sectionTitle}>Overview</Text>
            <View style={s.grid}>
                {cards.map((card, i) => (
                    <View key={i} style={s.card}>
                        <View style={[s.iconWrap, { backgroundColor: card.color + '15' }]}>
                            <Ionicons name={card.icon} size={18} color={card.color} />
                        </View>
                        <Text style={s.cardValue} numberOfLines={1}>{card.value}</Text>
                        <Text style={s.cardLabel}>{card.label}</Text>
                    </View>
                ))}
            </View>
            <View style={s.row}>
                {secondRow.map((card, i) => (
                    <View key={i} style={s.miniCard}>
                        <Ionicons name={card.icon} size={14} color={card.color} />
                        <Text style={s.miniValue}>{card.value}</Text>
                        <Text style={s.miniLabel}>{card.label}</Text>
                    </View>
                ))}
            </View>
            {/* Top 3 Issues */}
            {metrics.top3Issues?.length > 0 && (
                <View style={s.top3}>
                    <Text style={s.top3Title}>Top 3 Issues</Text>
                    {metrics.top3Issues.map((issue, i) => (
                        <View key={i} style={s.top3Row}>
                            <Text style={s.top3Rank}>#{i + 1}</Text>
                            <Text style={s.top3Name}>{issue.name}</Text>
                            <Text style={s.top3Count}>{issue.count}</Text>
                        </View>
                    ))}
                </View>
            )}
        </View>
    );
}

const s = StyleSheet.create({
    container: { paddingHorizontal: SPACING.lg, marginTop: SPACING.md },
    sectionTitle: { fontSize: FONT_SIZES.sm, fontWeight: '700', color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: SPACING.sm },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
    card: { width: '31%', backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.borderLight, ...SHADOWS.sm },
    iconWrap: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
    cardValue: { fontSize: FONT_SIZES.lg, fontWeight: '800', color: COLORS.text },
    cardLabel: { fontSize: 10, color: COLORS.textTertiary, marginTop: 2 },
    row: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.sm },
    miniCard: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surfaceAlt, borderRadius: RADIUS.md, padding: SPACING.sm, gap: 4 },
    miniValue: { fontSize: FONT_SIZES.sm, fontWeight: '700', color: COLORS.text },
    miniLabel: { fontSize: 9, color: COLORS.textTertiary },
    top3: { marginTop: SPACING.md, backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.borderLight },
    top3Title: { fontSize: FONT_SIZES.xs, fontWeight: '700', color: COLORS.textSecondary, textTransform: 'uppercase', marginBottom: SPACING.sm },
    top3Row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
    top3Rank: { fontSize: FONT_SIZES.sm, fontWeight: '800', color: COLORS.primary, width: 28 },
    top3Name: { flex: 1, fontSize: FONT_SIZES.sm, color: COLORS.text, fontWeight: '500' },
    top3Count: { fontSize: FONT_SIZES.sm, fontWeight: '700', color: COLORS.textSecondary },
});
