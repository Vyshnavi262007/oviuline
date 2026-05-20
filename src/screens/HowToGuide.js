import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from '../services/i18n';
import { getGuideStep } from '../services/guideTranslations';
import Header from '../components/Header';
import StepByStepGuide, { getGuideCompletion } from '../components/StepByStepGuide';
import { COLORS, SPACING, FONT_SIZES, RADIUS, SHADOWS } from '../theme';
import { Ionicons } from '@expo/vector-icons';

const HT_ICONS = ['heart-circle', 'calendar', 'analytics', 'clipboard', 'mic', 'alert-circle', 'book'];

function getHowToSteps() {
    return [1, 2, 3, 4, 5, 6, 7].map((n, i) => ({
        ...getGuideStep('ht', n),
        icon: HT_ICONS[i],
    }));
}

export default function HowToGuide({ navigation }) {
    const { t } = useTranslation();
    const steps = getHowToSteps();
    const [completion, setCompletion] = useState({ completed: 0, total: 7, isComplete: false });

    useEffect(() => {
        loadCompletion();
    }, []);

    const loadCompletion = async () => {
        const data = await getGuideCompletion('howToUse', 7);
        setCompletion(data);
    };

    return (
        <SafeAreaView style={s.safe}>
            <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
            <Header title={t('howToUse') || 'How to Use Ovuline'} onBack={() => navigation.goBack()} />

            <ScrollView style={s.scroll} contentContainerStyle={s.content}>
                {/* Welcome Banner */}
                <View style={s.banner}>
                    <View style={s.bannerIconWrap}>
                        <Ionicons name="school" size={28} color={COLORS.primary} />
                    </View>
                    <Text style={s.bannerTitle}>{t('appTutorial') || 'App Tutorial'}</Text>
                    <Text style={s.bannerSub}>
                        {t('learnEverything') || 'Learn how to use every feature of Ovuline in 7 simple steps'}
                    </Text>
                    {completion.completed > 0 && (
                        <View style={s.bannerProgress}>
                            <View style={s.bannerProgressBg}>
                                <View style={[s.bannerProgressFill, { width: `${(completion.completed / completion.total) * 100}%` }]} />
                            </View>
                            <Text style={s.bannerProgressText}>
                                {completion.completed}/{completion.total} {t('completed') || 'completed'}
                            </Text>
                        </View>
                    )}
                </View>

                {/* Step-by-Step Guide */}
                <StepByStepGuide
                    steps={steps}
                    topicKey="howToUse"
                    color={COLORS.primary}
                    onClose={(completed) => {
                        loadCompletion();
                        if (completed) navigation.goBack();
                    }}
                />
            </ScrollView>
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    safe: { flex: 1, backgroundColor: COLORS.background },
    scroll: { flex: 1 },
    content: { paddingBottom: SPACING.xxl },

    // Banner
    banner: { alignItems: 'center', paddingHorizontal: SPACING.lg, paddingVertical: SPACING.lg, marginBottom: SPACING.md },
    bannerIconWrap: { width: 56, height: 56, borderRadius: 28, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.sm },
    bannerTitle: { fontSize: FONT_SIZES.xl, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
    bannerSub: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 20 },
    bannerProgress: { marginTop: SPACING.md, width: '80%' },
    bannerProgressBg: { height: 4, backgroundColor: COLORS.borderLight, borderRadius: 2, overflow: 'hidden', marginBottom: 4 },
    bannerProgressFill: { height: '100%', borderRadius: 2, backgroundColor: COLORS.primary },
    bannerProgressText: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, textAlign: 'center' },
});
