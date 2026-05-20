// Problem Distribution — Bar Chart
import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { BarChart } from 'react-native-chart-kit';
import { COLORS, SPACING, FONT_SIZES, RADIUS, SHADOWS } from '../../../theme';

const screenWidth = Dimensions.get('window').width - 48;

const chartConfig = {
    backgroundGradientFrom: '#FFFFFF',
    backgroundGradientTo: '#FFFFFF',
    color: (opacity = 1) => `rgba(233, 87, 119, ${opacity})`,
    labelColor: () => '#666',
    barPercentage: 0.6,
    decimalPlaces: 0,
    propsForLabels: { fontSize: 10 },
};

export default function ProblemDistributionChart({ data }) {
    const entries = Object.entries(data || {}).sort((a, b) => b[1] - a[1]).slice(0, 8);
    if (entries.length === 0) return <ChartEmpty title="Problem Distribution" />;

    const chartData = {
        labels: entries.map(([k]) => k.length > 8 ? k.substring(0, 7) + '…' : k),
        datasets: [{ data: entries.map(([, v]) => v) }],
    };

    return (
        <View style={s.card}>
            <Text style={s.title}>Problem Distribution</Text>
            <BarChart
                data={chartData}
                width={screenWidth}
                height={220}
                chartConfig={chartConfig}
                style={s.chart}
                fromZero
                showValuesOnTopOfBars
            />
        </View>
    );
}

function ChartEmpty({ title }) {
    return (
        <View style={s.card}>
            <Text style={s.title}>{title}</Text>
            <View style={s.empty}><Text style={s.emptyText}>No data available</Text></View>
        </View>
    );
}

const s = StyleSheet.create({
    card: { marginHorizontal: SPACING.lg, marginTop: SPACING.md, backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.borderLight, ...SHADOWS.sm },
    title: { fontSize: FONT_SIZES.sm, fontWeight: '700', color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: SPACING.sm },
    chart: { borderRadius: RADIUS.md, marginLeft: -16 },
    empty: { height: 120, justifyContent: 'center', alignItems: 'center' },
    emptyText: { fontSize: FONT_SIZES.sm, color: COLORS.textTertiary },
});
