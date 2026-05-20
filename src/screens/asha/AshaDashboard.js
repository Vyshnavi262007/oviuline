import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from '../../services/i18n';
import { getMockUsers } from '../../services/api';
import RiskBadge from '../../components/RiskBadge';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZES, RADIUS, SHADOWS } from '../../theme';

export default function AshaDashboard({ navigation }) {
    const { t } = useTranslation();
    const [ashaName, setAshaName] = useState('');
    const [users, setUsers] = useState([]);
    const [filter, setFilter] = useState('all');

    useEffect(() => {
        (async () => {
            const name = await AsyncStorage.getItem('asha_name');
            setAshaName(name || 'ASHA Worker');
            // Hot-fix for auth: ensure role is set to 'asha' for existing active sessions
            await AsyncStorage.setItem('ovuline_user_role', 'asha');
        })();
    }, []);

    // Re-fetch users every time this screen comes into focus
    useFocusEffect(
        useCallback(() => {
            setUsers(getMockUsers());
        }, [])
    );

    const filteredUsers = users.filter(u => filter === 'all' || u.riskLevel === filter).sort((a, b) => {
        const order = { high: 0, medium: 1, low: 2 };
        return order[a.riskLevel] - order[b.riskLevel];
    });

    const alertCount = users.filter(u => u.riskLevel === 'high' && u.status === 'pending').length;

    const handleLogout = async () => {
        await AsyncStorage.removeItem('asha_authenticated');
        navigation.reset({ index: 0, routes: [{ name: 'Language' }] });
    };

    return (
        <SafeAreaView style={s.safe}>
            <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
            {/* Header */}
            <View style={s.header}>
                <View>
                    <Text style={s.greeting}>{t('hello')}, {ashaName}</Text>
                    <Text style={s.subtitle}>{t('ashaDashboard')}</Text>
                </View>
                <TouchableOpacity onPress={handleLogout} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                    <Text style={s.logoutText}>{t('logout')}</Text>
                </TouchableOpacity>
            </View>

            {/* Alert Summary */}
            {alertCount > 0 && (
                <View style={s.alertBanner}>
                    <Text style={s.alertText}>{alertCount} urgent alert{alertCount > 1 ? 's' : ''} pending</Text>
                </View>
            )}

            <TouchableOpacity style={s.analyticsBtn} onPress={() => navigation.navigate('Analytics')}>
                <Ionicons name="stats-chart" size={20} color={COLORS.primary} />
                <Text style={s.analyticsText}>View Analytics Dashboard</Text>
            </TouchableOpacity>

            {/* Filters */}
            <View style={s.filterRow}>
                {['all', 'high', 'medium', 'low'].map(f => (
                    <TouchableOpacity key={f} style={[s.filterBtn, filter === f && s.filterActive]} onPress={() => setFilter(f)}>
                        <Text style={[s.filterText, filter === f && s.filterTextActive]}>{f === 'all' ? 'All' : t(f)}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            <ScrollView style={s.scroll} contentContainerStyle={s.content}>
                {filteredUsers.map((user) => (
                    <TouchableOpacity key={user.phone} style={s.userCard} activeOpacity={0.7} onPress={() => navigation.navigate('AshaUserProfile', { user })}>
                        <View style={s.userTop}>
                            <View style={s.avatar}><Text style={s.avatarText}>{user.name[0]}</Text></View>
                            <View style={s.userInfo}>
                                <Text style={s.userName}>{user.name}</Text>
                                <Text style={s.userMeta}>{t('age')}: {user.age} | {user.region}</Text>
                            </View>
                            <RiskBadge level={user.riskLevel} />
                        </View>
                        {user.lastSymptoms?.length > 0 && (
                            <Text style={s.symptoms}>{user.lastSymptoms.map(s => t(s)).join(', ')}</Text>
                        )}
                        <Text style={s.time}>{new Date(user.lastUpdate).toLocaleString()}</Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    safe: { flex: 1, backgroundColor: COLORS.background },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md, backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border },
    greeting: { fontSize: FONT_SIZES.xl, fontWeight: '700', color: COLORS.text },
    subtitle: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary },
    logoutText: { fontSize: FONT_SIZES.sm, color: COLORS.danger, fontWeight: '600' },
    alertBanner: { backgroundColor: COLORS.dangerBg, paddingVertical: SPACING.sm, paddingHorizontal: SPACING.lg },
    alertText: { fontSize: FONT_SIZES.sm, fontWeight: '700', color: COLORS.danger, textAlign: 'center' },
    analyticsBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primaryLight, padding: SPACING.md, gap: SPACING.sm, marginHorizontal: SPACING.lg, marginTop: SPACING.md, borderRadius: RADIUS.md },
    analyticsText: { fontSize: FONT_SIZES.md, fontWeight: '600', color: COLORS.primaryDark },
    filterRow: { flexDirection: 'row', paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm, gap: SPACING.sm, marginTop: SPACING.sm },
    filterBtn: { paddingVertical: SPACING.xs + 2, paddingHorizontal: SPACING.md, borderRadius: RADIUS.full, backgroundColor: COLORS.surfaceAlt, borderWidth: 1, borderColor: COLORS.border },
    filterActive: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
    filterText: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, fontWeight: '600' },
    filterTextActive: { color: COLORS.textInverse },
    scroll: { flex: 1 },
    content: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.xxl },
    userCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.sm, borderWidth: 1, borderColor: COLORS.borderLight, ...SHADOWS.sm },
    userTop: { flexDirection: 'row', alignItems: 'center' },
    avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: COLORS.accentLight, alignItems: 'center', justifyContent: 'center', marginRight: SPACING.md },
    avatarText: { fontSize: FONT_SIZES.lg, fontWeight: '700', color: COLORS.accentDark },
    userInfo: { flex: 1 },
    userName: { fontSize: FONT_SIZES.md, fontWeight: '700', color: COLORS.text },
    userMeta: { fontSize: FONT_SIZES.xs, color: COLORS.textTertiary },
    symptoms: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, marginTop: SPACING.sm },
    time: { fontSize: FONT_SIZES.xs, color: COLORS.textTertiary, marginTop: SPACING.xs },
});
