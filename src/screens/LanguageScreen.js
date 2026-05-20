import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation, languageOptions } from '../services/i18n';
import { COLORS, SPACING, FONT_SIZES, RADIUS, SHADOWS } from '../theme';

export default function LanguageScreen({ navigation }) {
    const { t, changeLanguage } = useTranslation();

    const handleSelect = async (code) => {
        await changeLanguage(code);
        navigation.navigate('Login');
    };

    return (
        <SafeAreaView style={s.safe}>
            <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
            <View style={s.container}>
                <View style={s.header}>
                    <Text style={s.logo}>Ovuline</Text>
                    <Text style={s.tagline}>Smart menstrual safety</Text>
                </View>

                <Text style={s.title}>Select your language</Text>
                <Text style={s.subtitle}>Choose your preferred language</Text>

                <View style={s.grid}>
                    {languageOptions.slice(0, 4).map((lang) => (
                        <TouchableOpacity key={lang.code} style={s.card} activeOpacity={0.7} onPress={() => handleSelect(lang.code)}>
                            <Text style={s.native}>{lang.native}</Text>
                            <Text style={s.name}>{lang.name}</Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <TouchableOpacity style={s.ashaBtn} onPress={() => navigation.navigate('AshaLogin')}>
                    <Text style={s.ashaText}>ASHA Worker Login</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    safe: { flex: 1, backgroundColor: COLORS.background },
    container: { flex: 1, paddingHorizontal: SPACING.lg, justifyContent: 'center' },
    header: { alignItems: 'center', marginBottom: SPACING.xl },
    logo: { fontSize: FONT_SIZES.title, fontWeight: '700', color: COLORS.primary, letterSpacing: 1 },
    tagline: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, marginTop: SPACING.xs },
    title: { fontSize: FONT_SIZES.xxl, fontWeight: '700', color: COLORS.text, textAlign: 'center' },
    subtitle: { fontSize: FONT_SIZES.md, color: COLORS.textSecondary, textAlign: 'center', marginTop: SPACING.xs, marginBottom: SPACING.xl },
    grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
    card: { width: '48%', backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.lg, marginBottom: SPACING.md, alignItems: 'center', borderWidth: 1.5, borderColor: COLORS.border, ...SHADOWS.sm },
    native: { fontSize: FONT_SIZES.xl, fontWeight: '700', color: COLORS.text, marginBottom: SPACING.xs },
    name: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary },
    ashaBtn: { marginTop: SPACING.xl, alignSelf: 'center', paddingVertical: SPACING.md, paddingHorizontal: SPACING.xl, borderRadius: RADIUS.full, borderWidth: 1.5, borderColor: COLORS.accent },
    ashaText: { fontSize: FONT_SIZES.sm, fontWeight: '600', color: COLORS.accent },
});
