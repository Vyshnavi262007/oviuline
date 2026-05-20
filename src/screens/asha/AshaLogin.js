import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, StatusBar, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from '../../services/i18n';
import { verifyAshaWorker } from '../../services/api';
import { COLORS, SPACING, FONT_SIZES, RADIUS, SHADOWS } from '../../theme';

export default function AshaLogin({ navigation }) {
    const { t } = useTranslation();
    const [ashaId, setAshaId] = useState('');
    const [phone, setPhone] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async () => {
        if (!ashaId.trim() || !phone.trim()) { Alert.alert('Error', 'Please fill all fields'); return; }
        setLoading(true);
        const result = await verifyAshaWorker(ashaId.trim(), phone.trim());
        if (result.success) {
            await AsyncStorage.setItem('asha_authenticated', 'true');
            await AsyncStorage.setItem('ovuline_user_role', 'asha'); // CRITICAL for Analytics Auth Guard
            await AsyncStorage.setItem('asha_id', ashaId.trim());
            await AsyncStorage.setItem('asha_name', result.worker.name);
            await AsyncStorage.setItem('asha_area', result.worker.assignedArea);
            navigation.reset({ index: 0, routes: [{ name: 'AshaDashboard' }] });
        } else {
            Alert.alert('Error', result.error || 'Invalid credentials');
        }
        setLoading(false);
    };

    return (
        <SafeAreaView style={s.safe}>
            <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
            <View style={s.container}>
                <TouchableOpacity style={s.backLink} onPress={() => navigation.goBack()}>
                    <Text style={s.backText}>← Back</Text>
                </TouchableOpacity>

                <Text style={s.title}>{t('ashaLogin')}</Text>
                <Text style={s.subtitle}>Enter your ASHA worker credentials</Text>

                <Text style={s.label}>{t('ashaId')}</Text>
                <TextInput style={s.input} placeholder={t('enterAshaId')} placeholderTextColor={COLORS.textTertiary} value={ashaId} onChangeText={setAshaId} autoCapitalize="characters" />

                <Text style={[s.label, { marginTop: SPACING.md }]}>{t('phoneNumber')}</Text>
                <TextInput style={s.input} placeholder={t('enterPhone')} placeholderTextColor={COLORS.textTertiary} value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={10} />

                <Text style={s.hint}>Demo: ASHA001 / 9876543210</Text>

                <TouchableOpacity style={[s.btn, loading && { opacity: 0.6 }]} onPress={handleLogin} disabled={loading} activeOpacity={0.8}>
                    <Text style={s.btnText}>{loading ? t('loading') : t('continue')}</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    safe: { flex: 1, backgroundColor: COLORS.background },
    container: { flex: 1, paddingHorizontal: SPACING.lg, justifyContent: 'center' },
    backLink: { position: 'absolute', top: SPACING.lg, left: SPACING.lg },
    backText: { fontSize: FONT_SIZES.md, color: COLORS.textSecondary },
    title: { fontSize: FONT_SIZES.xxl, fontWeight: '700', color: COLORS.accent },
    subtitle: { fontSize: FONT_SIZES.md, color: COLORS.textSecondary, marginTop: SPACING.xs, marginBottom: SPACING.xl },
    label: { fontSize: FONT_SIZES.sm, fontWeight: '600', color: COLORS.textSecondary, marginBottom: SPACING.xs },
    input: { backgroundColor: COLORS.surface, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: SPACING.md, fontSize: FONT_SIZES.lg, color: COLORS.text, borderWidth: 1.5, borderColor: COLORS.border },
    hint: { fontSize: FONT_SIZES.xs, color: COLORS.textTertiary, marginTop: SPACING.sm },
    btn: { backgroundColor: COLORS.accent, borderRadius: RADIUS.lg, paddingVertical: SPACING.md + 2, alignItems: 'center', marginTop: SPACING.xl, ...SHADOWS.md },
    btnText: { fontSize: FONT_SIZES.lg, fontWeight: '700', color: COLORS.textInverse },
});
