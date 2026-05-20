import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { Audio } from 'expo-av';
import * as Notifications from 'expo-notifications';
import { useTranslation } from '../services/i18n';
import { LocationIcon, MicIcon, BellIcon, CheckIcon, CloseIcon } from '../components/Icons';
import { COLORS, SPACING, FONT_SIZES, RADIUS, SHADOWS } from '../theme';

const PERMS = [
    {
        key: 'location', IconComp: LocationIcon, requestFn: async () => {
            const { status } = await Location.requestForegroundPermissionsAsync();
            return status === 'granted';
        }
    },
    {
        key: 'mic', IconComp: MicIcon, requestFn: async () => {
            const { status } = await Audio.requestPermissionsAsync();
            return status === 'granted';
        }
    },
    {
        key: 'notification', IconComp: BellIcon, requestFn: async () => {
            const { status } = await Notifications.requestPermissionsAsync();
            return status === 'granted';
        }
    },
];

export default function PermissionScreen({ navigation }) {
    const { t } = useTranslation();
    const [granted, setGranted] = useState({});
    const [requesting, setRequesting] = useState(null);

    const requestPermission = async (perm) => {
        setRequesting(perm.key);
        try {
            const result = await perm.requestFn();
            setGranted(prev => ({ ...prev, [perm.key]: result }));
            if (!result) Alert.alert('Permission Denied', 'You can enable this later in Settings.');
        } catch { setGranted(prev => ({ ...prev, [perm.key]: false })); }
        setRequesting(null);
    };

    const handleAllowAll = async () => {
        for (const perm of PERMS) { if (!granted[perm.key]) await requestPermission(perm); }
    };

    const handleContinue = () => { navigation.reset({ index: 0, routes: [{ name: 'Dashboard' }] }); };

    const permLabels = {
        location: { name: t('locationPermission') || 'Location Access', desc: t('locationPermissionDesc') || 'To connect with nearby health workers' },
        mic: { name: t('micPermission') || 'Microphone', desc: t('micPermissionDesc') || 'For voice health assistant' },
        notification: { name: t('notificationPermission') || 'Notifications', desc: t('notificationPermissionDesc') || 'For health reminders and alerts' },
    };

    return (
        <SafeAreaView style={s.safe}>
            <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
            <View style={s.container}>
                <Text style={s.title}>{t('permissionsTitle') || 'App Permissions'}</Text>
                <Text style={s.subtitle}>{t('permissionsSubtitle') || 'These permissions help us keep you safe'}</Text>

                <View style={s.list}>
                    {PERMS.map((perm) => (
                        <TouchableOpacity key={perm.key} style={[s.card, granted[perm.key] === true && s.cardGranted, granted[perm.key] === false && s.cardDenied]}
                            activeOpacity={0.7} onPress={() => requestPermission(perm)} disabled={granted[perm.key] === true || requesting === perm.key}>
                            <View style={s.iconWrap}><perm.IconComp size={22} color={granted[perm.key] === true ? COLORS.success : COLORS.primary} /></View>
                            <View style={s.info}>
                                <Text style={s.permName}>{permLabels[perm.key].name}</Text>
                                <Text style={s.permDesc}>{permLabels[perm.key].desc}</Text>
                            </View>
                            <View style={[s.status, granted[perm.key] === true && s.statusGranted]}>
                                {requesting === perm.key ? <Text style={s.statusDots}>...</Text>
                                    : granted[perm.key] === true ? <CheckIcon size={18} />
                                        : granted[perm.key] === false ? <CloseIcon size={18} />
                                            : <Text style={s.tapText}>Tap</Text>}
                            </View>
                        </TouchableOpacity>
                    ))}
                </View>

                <TouchableOpacity style={s.allowBtn} onPress={handleAllowAll} activeOpacity={0.8}>
                    <Text style={s.allowText}>{t('allowAll') || 'Allow All'}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={handleContinue} style={s.continueBtn} activeOpacity={0.8}>
                    <Text style={s.continueText}>{t('continue') || 'Continue'}</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    safe: { flex: 1, backgroundColor: COLORS.background },
    container: { flex: 1, paddingHorizontal: SPACING.lg, paddingTop: SPACING.xxl },
    title: { fontSize: FONT_SIZES.xxl, fontWeight: '700', color: COLORS.text },
    subtitle: { fontSize: FONT_SIZES.md, color: COLORS.textSecondary, marginTop: SPACING.xs, marginBottom: SPACING.xl },
    list: {},
    card: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.md, borderWidth: 1.5, borderColor: COLORS.border, ...SHADOWS.sm },
    cardGranted: { borderColor: COLORS.success, backgroundColor: '#F0FAF5' },
    cardDenied: { borderColor: COLORS.riskMedium, backgroundColor: '#FFFAF0' },
    iconWrap: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.surfaceAlt, alignItems: 'center', justifyContent: 'center', marginRight: SPACING.md },
    info: { flex: 1 },
    permName: { fontSize: FONT_SIZES.md, fontWeight: '600', color: COLORS.text },
    permDesc: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, marginTop: 2 },
    status: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
    statusGranted: { backgroundColor: COLORS.success, borderColor: COLORS.success },
    statusDots: { color: COLORS.textSecondary, fontWeight: '600' },
    tapText: { color: COLORS.textTertiary, fontSize: FONT_SIZES.xs, fontWeight: '600' },
    allowBtn: { backgroundColor: COLORS.primary, borderRadius: RADIUS.lg, paddingVertical: SPACING.md + 2, alignItems: 'center', marginTop: SPACING.lg, ...SHADOWS.md },
    allowText: { fontSize: FONT_SIZES.lg, fontWeight: '700', color: COLORS.textInverse },
    continueBtn: { alignItems: 'center', marginTop: SPACING.md, paddingVertical: SPACING.md },
    continueText: { fontSize: FONT_SIZES.md, color: COLORS.primary, fontWeight: '600' },
});
