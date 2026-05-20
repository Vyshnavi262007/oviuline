// Empty State Component
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZES, RADIUS } from '../../../theme';

export default function EmptyState({ onRetry }) {
    return (
        <View style={s.container}>
            <Ionicons name="analytics-outline" size={64} color={COLORS.textTertiary} />
            <Text style={s.title}>No Data Available</Text>
            <Text style={s.sub}>Health reports will appear here once data is collected from the field.</Text>
            {onRetry && (
                <TouchableOpacity style={s.btn} onPress={onRetry}>
                    <Ionicons name="refresh" size={16} color="#FFF" />
                    <Text style={s.btnText}>Retry</Text>
                </TouchableOpacity>
            )}
        </View>
    );
}

const s = StyleSheet.create({
    container: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 80, paddingHorizontal: SPACING.xl },
    title: { fontSize: FONT_SIZES.lg, fontWeight: '700', color: COLORS.text, marginTop: SPACING.lg },
    sub: { fontSize: FONT_SIZES.sm, color: COLORS.textTertiary, marginTop: SPACING.sm, textAlign: 'center', lineHeight: 20 },
    btn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.primary, borderRadius: RADIUS.lg, paddingVertical: SPACING.sm, paddingHorizontal: SPACING.lg, marginTop: SPACING.xl },
    btnText: { fontSize: FONT_SIZES.sm, fontWeight: '600', color: '#FFF' },
});
