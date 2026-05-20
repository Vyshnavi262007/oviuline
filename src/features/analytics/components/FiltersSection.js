// Filters Section — Horizontal scrollable filter chips
import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZES, RADIUS } from '../../../theme';
import { MONTH_NAMES } from '../utils/filterUtils';

export default function FiltersSection({ filters, filterOptions, onFilterChange, onReset }) {
    const hasActiveFilter = Object.values(filters).some(v => v !== 'All');

    const renderFilterRow = (label, field, options) => (
        <View style={s.filterRow} key={field}>
            <Text style={s.filterLabel}>{label}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
                {(options || []).map(opt => {
                    const active = filters[field] === opt;
                    const displayVal = field === 'month' && opt !== 'All' ? (MONTH_NAMES[Number(opt)] || opt) : opt;
                    return (
                        <TouchableOpacity
                            key={opt}
                            style={[s.chip, active && s.chipActive]}
                            onPress={() => onFilterChange(field, opt)}
                        >
                            <Text style={[s.chipText, active && s.chipTextActive]}>{displayVal}</Text>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>
        </View>
    );

    return (
        <View style={s.container}>
            <View style={s.header}>
                <Text style={s.title}>
                    <Ionicons name="filter" size={14} color={COLORS.textSecondary} /> Filters
                </Text>
                {hasActiveFilter && (
                    <TouchableOpacity onPress={onReset} style={s.resetBtn}>
                        <Text style={s.resetText}>Reset All</Text>
                    </TouchableOpacity>
                )}
            </View>
            {renderFilterRow('Region', 'region', filterOptions.region)}
            {renderFilterRow('District', 'district', filterOptions.district)}
            {renderFilterRow('Year', 'year', filterOptions.year)}
            {renderFilterRow('Month', 'month', filterOptions.month)}
            {renderFilterRow('Problem', 'problemType', filterOptions.problemType)}
            {renderFilterRow('Severity', 'severity', filterOptions.severity)}
            {renderFilterRow('Age Group', 'ageGroup', filterOptions.ageGroup)}
        </View>
    );
}

const s = StyleSheet.create({
    container: { paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md, backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, marginHorizontal: SPACING.lg, marginTop: SPACING.md, borderWidth: 1, borderColor: COLORS.borderLight },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.sm },
    title: { fontSize: FONT_SIZES.sm, fontWeight: '700', color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
    resetBtn: { paddingHorizontal: SPACING.sm, paddingVertical: 2 },
    resetText: { fontSize: FONT_SIZES.xs, color: COLORS.primary, fontWeight: '600' },
    filterRow: { marginBottom: SPACING.sm },
    filterLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textTertiary, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.3 },
    chips: { gap: 6, paddingRight: SPACING.md },
    chip: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: RADIUS.full, backgroundColor: COLORS.surfaceAlt, borderWidth: 1, borderColor: COLORS.borderLight },
    chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
    chipText: { fontSize: FONT_SIZES.xs, fontWeight: '500', color: COLORS.textSecondary },
    chipTextActive: { color: '#FFF', fontWeight: '700' },
});
