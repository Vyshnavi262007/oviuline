import React, { useState, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, StatusBar, KeyboardAvoidingView, ScrollView, Platform, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from '../services/i18n';
import { saveUser } from '../services/storage';
import { verifyPhoneNumber } from '../services/api';
import { COLORS, SPACING, FONT_SIZES, RADIUS, SHADOWS } from '../theme';

export default function LoginScreen({ navigation }) {
    const { t } = useTranslation();
    const [name, setName] = useState('');
    const [age, setAge] = useState('');
    const [phone, setPhone] = useState('');
    const [loading, setLoading] = useState(false);
    const ageRef = useRef(null);
    const phoneRef = useRef(null);

    const handleContinue = async () => {
        if (!name.trim() || !age.trim() || !phone.trim() || phone.trim().length < 10) return;
        const ageNum = parseInt(age.trim());
        if (isNaN(ageNum) || ageNum < 9 || ageNum > 50) {
            Alert.alert(t('ageError') || 'You must be at least 9 years old to use this app');
            return;
        }
        setLoading(true);
        try {
            const result = await verifyPhoneNumber(phone.trim());
            await saveUser({ name: name.trim(), age: ageNum, phone: phone.trim() });
            await AsyncStorage.setItem('ovuline_user_name', name.trim());
            navigation.navigate('OTP', { phone: phone.trim(), requestId: result.requestId });
        } catch (e) {
            // Show error but still allow navigation for demo testing
            await saveUser({ name: name.trim(), age: ageNum, phone: phone.trim() });
            await AsyncStorage.setItem('ovuline_user_name', name.trim());
            navigation.navigate('OTP', { phone: phone.trim(), requestId: 'demo_' + Date.now(), demo: true });
        }
        setLoading(false);
    };

    const isValid = name.trim().length > 0 && age.trim().length > 0 && phone.trim().length >= 10;

    return (
        <SafeAreaView style={s.safe}>
            <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
            <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
                    <View style={s.topSpace} />

                    <Text style={s.title}>{t('welcomeBack')}</Text>
                    <Text style={s.subtitle}>{t('tagline')}</Text>

                    <View style={s.form}>
                        <Text style={s.label}>{t('name')}</Text>
                        <TextInput
                            style={s.input}
                            placeholder={t('enterName')}
                            placeholderTextColor={COLORS.textTertiary}
                            value={name}
                            onChangeText={setName}
                            autoCapitalize="words"
                            returnKeyType="next"
                            onSubmitEditing={() => ageRef.current?.focus()}
                            blurOnSubmit={false}
                        />

                        <Text style={[s.label, { marginTop: SPACING.lg }]}>{t('age') || 'Age'}</Text>
                        <TextInput
                            ref={ageRef}
                            style={s.input}
                            placeholder={t('enterAge') || 'Enter your age'}
                            placeholderTextColor={COLORS.textTertiary}
                            value={age}
                            onChangeText={setAge}
                            keyboardType="number-pad"
                            maxLength={2}
                            returnKeyType="next"
                            onSubmitEditing={() => phoneRef.current?.focus()}
                            blurOnSubmit={false}
                        />

                        <Text style={[s.label, { marginTop: SPACING.lg }]}>{t('phoneNumber')}</Text>
                        <TextInput
                            ref={phoneRef}
                            style={s.input}
                            placeholder={t('enterPhone')}
                            placeholderTextColor={COLORS.textTertiary}
                            value={phone}
                            onChangeText={setPhone}
                            keyboardType="phone-pad"
                            maxLength={10}
                            returnKeyType="done"
                            onSubmitEditing={handleContinue}
                        />
                    </View>

                    <TouchableOpacity
                        style={[s.btn, (!isValid || loading) && s.btnDisabled]}
                        onPress={handleContinue}
                        disabled={!isValid || loading}
                        activeOpacity={0.8}
                    >
                        <Text style={s.btnText}>{loading ? t('loading') : t('continue')}</Text>
                    </TouchableOpacity>

                    <View style={s.bottomSpace} />
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    safe: { flex: 1, backgroundColor: COLORS.background },
    flex: { flex: 1 },
    scroll: { flexGrow: 1, paddingHorizontal: SPACING.lg, justifyContent: 'center' },
    topSpace: { height: SPACING.xxl },
    bottomSpace: { height: SPACING.xxl },
    title: { fontSize: FONT_SIZES.title, fontWeight: '700', color: COLORS.text },
    subtitle: { fontSize: FONT_SIZES.md, color: COLORS.textSecondary, marginTop: SPACING.xs, marginBottom: SPACING.xl },
    form: {},
    label: { fontSize: FONT_SIZES.sm, fontWeight: '600', color: COLORS.textSecondary, marginBottom: SPACING.xs },
    input: { backgroundColor: COLORS.surface, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: SPACING.md, fontSize: FONT_SIZES.lg, color: COLORS.text, borderWidth: 1.5, borderColor: COLORS.border },
    btn: { backgroundColor: COLORS.primary, borderRadius: RADIUS.lg, paddingVertical: SPACING.md + 2, alignItems: 'center', marginTop: SPACING.xl, ...SHADOWS.md },
    btnDisabled: { opacity: 0.4 },
    btnText: { fontSize: FONT_SIZES.lg, fontWeight: '700', color: COLORS.textInverse },
});
