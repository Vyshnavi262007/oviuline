// Monthly Trend — Line Chart
import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { COLORS, SPACING, FONT_SIZES, RADIUS, SHADOWS } from '../../../theme';

const screenWidth = Dimensions.get('window').width - 48;

const chartConfig = {
    backgroundGradientFrom: '#FFFFFF',
    backgroundGradientTo: '#FFFFFF',
    color: (opacity = 1) => `rgba(63, 81, 181, ${opacity})`,
    labelColor: () => '#666',
    strokeWidth: 2,
    decimalPlaces: 0,
    propsForLabels: { fontSize: 10 },
    propsForDots: { r: '4', strokeWidth: '2', stroke: '#3F51B5' },
};

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function MonthlyTrendChart({ data }) {
    const entries = Object.entries(data || {}).sort((a, b) => a[0].localeCompare(b[0])).slice(-12);
    if (entries.length === 0) {
        return (
            <View style={s.card}>
                <Text style={s.title}>Monthly Trend</Text>
                <View style={s.empty}><Text style={s.emptyText}>No data available</Text></View>
            </View>
        );
    }

    const labels = entries.map(([key]) => {
        const parts = key.split('-');
        return MONTH_SHORT[parseInt(parts[1], 10) - 1] || key;
    });
    const values = entries.map(([, v]) => v);

    return (
        <View style={s.card}>
            <Text style={s.title}>Monthly Trend (Last 12 Months)</Text>
            <LineChart
                data={{ labels, datasets: [{ data: values.length > 0 ? values : [0] }] }}
                width={screenWidth}
                height={220}
                chartConfig={chartConfig}
                style={s.chart}
                bezier
                fromZero
            />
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
