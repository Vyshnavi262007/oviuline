// Region Comparison — Multi-bar Chart
import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { BarChart } from 'react-native-chart-kit';
import { COLORS, SPACING, FONT_SIZES, RADIUS, SHADOWS } from '../../../theme';

const screenWidth = Dimensions.get('window').width - 48;

const chartConfig = {
    backgroundGradientFrom: '#FFFFFF',
    backgroundGradientTo: '#FFFFFF',
    color: (opacity = 1) => `rgba(0, 188, 212, ${opacity})`,
    labelColor: () => '#666',
    barPercentage: 0.5,
    decimalPlaces: 0,
    propsForLabels: { fontSize: 9 },
};

export default function RegionComparisonChart({ data }) {
    const entries = Object.entries(data || {}).sort((a, b) => b[1] - a[1]).slice(0, 10);
    if (entries.length === 0) {
        return (
            <View style={s.card}>
                <Text style={s.title}>Region Comparison</Text>
                <View style={s.empty}><Text style={s.emptyText}>No data available</Text></View>
            </View>
        );
    }

    const chartData = {
        labels: entries.map(([k]) => k.length > 10 ? k.substring(0, 9) + '…' : k),
        datasets: [{ data: entries.map(([, v]) => v) }],
    };

    return (
        <View style={s.card}>
            <Text style={s.title}>Region Comparison (Top 10)</Text>
            <BarChart
                data={chartData}
                width={screenWidth}
                height={220}
                chartConfig={chartConfig}
                style={s.chart}
                fromZero
                showValuesOnTopOfBars
                verticalLabelRotation={30}
            />
            {/* Region table */}
            <View style={s.table}>
                {entries.map(([region, count], i) => (
                    <View key={i} style={s.tableRow}>
                        <Text style={s.tableRank}>#{i + 1}</Text>
                        <Text style={s.tableRegion}>{region}</Text>
                        <Text style={s.tableCount}>{count}</Text>
                    </View>
                ))}
            </View>
        </View>
    );
}

const s = StyleSheet.create({
    card: { marginHorizontal: SPACING.lg, marginTop: SPACING.md, backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.borderLight, ...SHADOWS.sm },
    title: { fontSize: FONT_SIZES.sm, fontWeight: '700', color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: SPACING.sm },
    chart: { borderRadius: RADIUS.md, marginLeft: -16 },
    empty: { height: 120, justifyContent: 'center', alignItems: 'center' },
    emptyText: { fontSize: FONT_SIZES.sm, color: COLORS.textTertiary },
    table: { marginTop: SPACING.sm, borderTopWidth: 1, borderTopColor: COLORS.borderLight, paddingTop: SPACING.sm },
    tableRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 3 },
    tableRank: { width: 28, fontSize: FONT_SIZES.xs, fontWeight: '700', color: COLORS.textTertiary },
    tableRegion: { flex: 1, fontSize: FONT_SIZES.sm, color: COLORS.text },
    tableCount: { fontSize: FONT_SIZES.sm, fontWeight: '700', color: COLORS.textSecondary },
});
