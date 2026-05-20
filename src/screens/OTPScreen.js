import React, { useState, useRef, useEffect, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, StatusBar, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from '../services/i18n';
import { confirmOTP } from '../services/api';
import { restoreDataFromServer } from '../services/storage';
import { COLORS, SPACING, FONT_SIZES, RADIUS, SHADOWS } from '../theme';

export default function OTPScreen({ navigation, route }) {
    const { t } = useTranslation();
    const { phone, requestId, demo } = route.params || {};
    const [otp, setOtp] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [timer, setTimer] = useState(30);
    const inputRef = useRef(null);

    useEffect(() => {
        setTimeout(() => inputRef.current?.focus(), 300);
        const interval = setInterval(() => setTimer(prev => prev > 0 ? prev - 1 : 0), 1000);
        return () => clearInterval(interval);
    }, []);

    const handleVerify = useCallback(async (code) => {
        const otpCode = code || otp;
        if (otpCode.length < 6 || loading) return;
        setLoading(true);
        setError('');
        try {
            if (demo) {
                // Demo mode — accept any 6 digits
                await AsyncStorage.setItem('ovuline_user_phone', phone);
                await restoreDataFromServer(phone);
                navigation.navigate('Permissions');
            } else {
                const result = await confirmOTP(requestId, otpCode);
                if (result.success) {
                    await AsyncStorage.setItem('ovuline_user_phone', phone);
                    await restoreDataFromServer(phone);
                    navigation.navigate('Permissions');
                } else {
                    setError(t('invalidOTP') || 'Invalid OTP. Try again.');
                    setOtp('');
                    setTimeout(() => inputRef.current?.focus(), 100);
                }
            }
        } catch (e) {
            setError(e.message || 'Verification failed. Try again.');
            setOtp('');
            setTimeout(() => inputRef.current?.focus(), 100);
        }
        setLoading(false);
    }, [requestId, demo, phone, loading, navigation]);

    const handleOtpChange = (text) => {
        const clean = text.replace(/[^0-9]/g, '').slice(0, 6);
        setOtp(clean);
        setError('');
        // Auto-verify when 6 digits entered
        if (clean.length === 6) {
            setTimeout(() => handleVerify(clean), 200);
        }
    };

    return (
        <SafeAreaView style={s.safe}>
            <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
            <View style={s.container}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
                    <Text style={s.backText}>← Back</Text>
                </TouchableOpacity>

                <Text style={s.title}>{t('verifyOTP')}</Text>
                <Text style={s.subtitle}>{t('otpSent')} +91 {phone}</Text>

                {/* OTP Input - single field with auto-fill */}
                <View style={s.otpContainer}>
                    <TextInput
                        ref={inputRef}
                        style={s.hiddenInput}
                        value={otp}
                        onChangeText={handleOtpChange}
                        keyboardType="number-pad"
                        maxLength={6}
                        autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
                        textContentType="oneTimeCode"
                        caretHidden
                    />
                    <TouchableOpacity style={s.otpRow} onPress={() => inputRef.current?.focus()} activeOpacity={1}>
                        {[0, 1, 2, 3, 4, 5].map(i => (
                            <View key={i} style={[s.otpBox, otp[i] ? s.otpFilled : (i === otp.length ? s.otpActive : {})]}>
                                <Text style={s.otpDigit}>{otp[i] || ''}</Text>
                                {!otp[i] && i === otp.length && <View style={s.cursor} />}
                            </View>
                        ))}
                    </TouchableOpacity>
                </View>

                {error ? <Text style={s.errorText}>{error}</Text> : null}
                {demo && <Text style={s.demoHint}>Demo mode — enter any 6 digits</Text>}

                <TouchableOpacity
                    style={[s.btn, (otp.length < 6 || loading) && s.btnDisabled]}
                    onPress={() => handleVerify()}
                    disabled={otp.length < 6 || loading}
                    activeOpacity={0.8}
                >
                    <Text style={s.btnText}>{loading ? t('verifying') : t('verifyOTP')}</Text>
                </TouchableOpacity>

                <TouchableOpacity disabled={timer > 0} style={s.resendBtn}>
                    <Text style={[s.resendText, timer > 0 && { color: COLORS.textTertiary }]}>
                        {timer > 0 ? `${t('resendIn')} ${timer}s` : t('resendOTP')}
                    </Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    safe: { flex: 1, backgroundColor: COLORS.background },
    container: { flex: 1, paddingHorizontal: SPACING.lg, justifyContent: 'center' },
    backBtn: { position: 'absolute', top: SPACING.lg, left: SPACING.lg },
    backText: { fontSize: FONT_SIZES.md, color: COLORS.textSecondary },
    title: { fontSize: FONT_SIZES.xxl, fontWeight: '700', color: COLORS.text },
    subtitle: { fontSize: FONT_SIZES.md, color: COLORS.textSecondary, marginTop: SPACING.xs, marginBottom: SPACING.xl },
    otpContainer: { position: 'relative', marginBottom: SPACING.md },
    hiddenInput: { position: 'absolute', width: '100%', height: 60, opacity: 0, zIndex: 2 },
    otpRow: { flexDirection: 'row', justifyContent: 'space-between' },
    otpBox: { width: 50, height: 58, backgroundColor: COLORS.surface, borderRadius: RADIUS.md, borderWidth: 1.5, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
    otpFilled: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight + '15' },
    otpActive: { borderColor: COLORS.accent },
    otpDigit: { fontSize: FONT_SIZES.xxl, fontWeight: '700', color: COLORS.text },
    cursor: { width: 2, height: 24, backgroundColor: COLORS.primary },
    errorText: { textAlign: 'center', fontSize: FONT_SIZES.sm, color: COLORS.danger, marginBottom: SPACING.sm },
    demoHint: { textAlign: 'center', fontSize: FONT_SIZES.xs, color: COLORS.accent, marginBottom: SPACING.lg },
    btn: { backgroundColor: COLORS.primary, borderRadius: RADIUS.lg, paddingVertical: SPACING.md + 2, alignItems: 'center', ...SHADOWS.md },
    btnDisabled: { opacity: 0.4 },
    btnText: { fontSize: FONT_SIZES.lg, fontWeight: '700', color: COLORS.textInverse },
    resendBtn: { alignItems: 'center', marginTop: SPACING.lg },
    resendText: { fontSize: FONT_SIZES.md, color: COLORS.primary, fontWeight: '600' },
});
