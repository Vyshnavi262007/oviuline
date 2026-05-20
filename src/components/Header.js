import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS, SPACING, FONT_SIZES, RADIUS } from '../theme';
import { BackIcon } from './Icons';

export default function Header({ title, onBack, rightElement }) {
    return (
        <View style={s.header}>
            {onBack && (
                <TouchableOpacity style={s.backBtn} onPress={onBack} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                    <BackIcon size={22} color={COLORS.text} />
                </TouchableOpacity>
            )}
            <Text style={[s.title, !onBack && { paddingLeft: 0 }]} numberOfLines={1}>{title}</Text>
            <View style={s.right}>{rightElement}</View>
        </View>
    );
}

const s = StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md, backgroundColor: COLORS.background },
    backBtn: { marginRight: SPACING.sm },
    title: { flex: 1, fontSize: FONT_SIZES.lg, fontWeight: '700', color: COLORS.text },
    right: { marginLeft: SPACING.sm },
});
