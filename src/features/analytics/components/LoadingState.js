// Loading State Component
import React from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { COLORS, SPACING, FONT_SIZES } from '../../../theme';

export default function LoadingState() {
    return (
        <View style={s.container}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={s.text}>Loading analytics...</Text>
            <Text style={s.sub}>Fetching real-time health data</Text>
        </View>
    );
}

const s = StyleSheet.create({
    container: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 80 },
    text: { fontSize: FONT_SIZES.lg, fontWeight: '600', color: COLORS.text, marginTop: SPACING.lg },
    sub: { fontSize: FONT_SIZES.sm, color: COLORS.textTertiary, marginTop: SPACING.xs },
});
