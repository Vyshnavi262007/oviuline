// Dashboard Header
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZES, RADIUS, SHADOWS } from '../../../theme';

export default function DashboardHeader({ onBack, totalReports, lastUpdated }) {
    return (
        <View style={s.header}>
            <View style={s.top}>
                <TouchableOpacity onPress={onBack} style={s.backBtn}>
                    <Ionicons name="arrow-back" size={20} color={COLORS.text} />
                </TouchableOpacity>
                <View style={s.titleWrap}>
                    <Text style={s.title}>Health Intelligence</Text>
                    <Text style={s.subtitle}>Rural Women Analytics Dashboard</Text>
                </View>
                <View style={s.liveBadge}>
                    <View style={s.liveDot} />
                    <Text style={s.liveText}>LIVE</Text>
                </View>
            </View>
            <View style={s.meta}>
                <Text style={s.metaText}>📊 {totalReports.toLocaleString()} reports tracked</Text>
                {lastUpdated && <Text style={s.metaText}>Updated: {lastUpdated}</Text>}
            </View>
        </View>
    );
}

const s = StyleSheet.create({
    header: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.sm, paddingBottom: SPACING.md, backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border },
    top: { flexDirection: 'row', alignItems: 'center' },
    backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.surfaceAlt, alignItems: 'center', justifyContent: 'center', marginRight: SPACING.md },
    titleWrap: { flex: 1 },
    title: { fontSize: FONT_SIZES.lg, fontWeight: '800', color: COLORS.text, letterSpacing: -0.3 },
    subtitle: { fontSize: FONT_SIZES.xs, color: COLORS.textTertiary, marginTop: 1 },
    liveBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E8F5E9', paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.full, gap: 4 },
    liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#4CAF50' },
    liveText: { fontSize: 9, fontWeight: '800', color: '#4CAF50', letterSpacing: 0.5 },
    meta: { flexDirection: 'row', justifyContent: 'space-between', marginTop: SPACING.sm },
    metaText: { fontSize: FONT_SIZES.xs, color: COLORS.textTertiary },
});
