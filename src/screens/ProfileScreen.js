import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation, getLanguage } from '../services/i18n';
import { getUser, getCycleData } from '../services/storage';
import Header from '../components/Header';
import { UserIcon, LogoutIcon, CalendarIcon, LeafIcon, LocationIcon } from '../components/Icons';
import { COLORS, SPACING, FONT_SIZES, RADIUS, SHADOWS } from '../theme';

const LANG_NAMES = { en: 'English', hi: 'हिन्दी', ml: 'മലയാളം', ta: 'தமிழ்', te: 'తెలుగు', kn: 'ಕನ್ನಡ' };

export default function ProfileScreen({ navigation }) {
    const { t, changeLanguage } = useTranslation();
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [cycle, setCycle] = useState(null);
    const lang = getLanguage();

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        const n = await AsyncStorage.getItem('ovuline_user_name');
        const p = await AsyncStorage.getItem('ovuline_user_phone');
        setName(n || 'User');
        setPhone(p || '');
        if (p) {
            const c = await getCycleData(p);
            setCycle(c);
        }
    };

    const handleLogout = () => {
        Alert.alert(t('logout') || 'Log Out', t('logoutConfirm') || 'Are you sure you want to log out?', [
            { text: t('cancel') || 'Cancel', style: 'cancel' },
            {
                text: t('logout') || 'Log Out', style: 'destructive', onPress: async () => {
                    await AsyncStorage.clear();
                    navigation.reset({ index: 0, routes: [{ name: 'Language' }] });
                }
            },
        ]);
    };

    return (
        <SafeAreaView style={s.safe}>
            <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
            <Header title={t('profile') || 'Profile'} onBack={() => navigation.goBack()} />

            <View style={s.content}>
                {/* Avatar */}
                <View style={s.avatarSection}>
                    <View style={s.avatar}>
                        <UserIcon size={40} color={COLORS.primary} />
                    </View>
                    <Text style={s.name}>{name}</Text>
                    <Text style={s.phone}>{phone ? `+91 ${phone}` : ''}</Text>
                </View>

                {/* Info cards */}
                <View style={s.card}>
                    <View style={s.row}>
                        <View style={s.iconWrap}><CalendarIcon size={20} /></View>
                        <View style={s.rowInfo}>
                            <Text style={s.rowLabel}>{t('cycleLength') || 'Cycle Length'}</Text>
                            <Text style={s.rowValue}>{cycle?.cycleLength || 28} {t('days') || 'days'}</Text>
                        </View>
                    </View>
                    <View style={s.divider} />
                    <View style={s.row}>
                        <View style={s.iconWrap}><LeafIcon size={20} /></View>
                        <View style={s.rowInfo}>
                            <Text style={s.rowLabel}>{t('periodLength') || 'Period Length'}</Text>
                            <Text style={s.rowValue}>{cycle?.periodLength || 5} {t('days') || 'days'}</Text>
                        </View>
                    </View>
                    <View style={s.divider} />
                    <View style={s.row}>
                        <View style={s.iconWrap}><LocationIcon size={20} /></View>
                        <View style={s.rowInfo}>
                            <Text style={s.rowLabel}>{t('language') || 'Language'}</Text>
                            <Text style={s.rowValue}>{LANG_NAMES[lang] || 'English'}</Text>
                        </View>
                    </View>
                </View>

                {/* Logout */}
                <TouchableOpacity style={s.logoutBtn} onPress={handleLogout} activeOpacity={0.7}>
                    <LogoutIcon size={20} />
                    <Text style={s.logoutText}>{t('logout') || 'Log Out'}</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    safe: { flex: 1, backgroundColor: COLORS.background },
    content: { flex: 1, paddingHorizontal: SPACING.lg },
    avatarSection: { alignItems: 'center', paddingVertical: SPACING.xl },
    avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center', ...SHADOWS.md },
    name: { fontSize: FONT_SIZES.xxl, fontWeight: '700', color: COLORS.text, marginTop: SPACING.md },
    phone: { fontSize: FONT_SIZES.md, color: COLORS.textSecondary, marginTop: SPACING.xs },
    card: { backgroundColor: COLORS.surface, borderRadius: RADIUS.xl, padding: SPACING.lg, ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.borderLight },
    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: SPACING.sm },
    iconWrap: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.surfaceAlt, alignItems: 'center', justifyContent: 'center', marginRight: SPACING.md },
    rowInfo: { flex: 1 },
    rowLabel: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary },
    rowValue: { fontSize: FONT_SIZES.md, fontWeight: '600', color: COLORS.text, marginTop: 2 },
    divider: { height: 1, backgroundColor: COLORS.borderLight, marginVertical: SPACING.xs },
    logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: SPACING.xl, paddingVertical: SPACING.md, backgroundColor: COLORS.dangerBg, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.danger + '30' },
    logoutText: { fontSize: FONT_SIZES.md, fontWeight: '600', color: COLORS.danger, marginLeft: SPACING.sm },
});
