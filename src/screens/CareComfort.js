import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar, ScrollView, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from '../services/i18n';
import { getGuideStep } from '../services/guideTranslations';
import Header from '../components/Header';
import StepByStepGuide, { getGuideCompletion } from '../components/StepByStepGuide';
import { YogaIcon, NutritionIcon, WaterIcon, RelaxIcon } from '../components/Icons';
import { COLORS, SPACING, FONT_SIZES, RADIUS, SHADOWS } from '../theme';
import { Ionicons } from '@expo/vector-icons';

const STEP_ICONS = {
    yg: ['body', 'swap-vertical', 'flower', 'arrow-up'],
    nt: ['nutrition', 'cafe', 'sunny', 'close-circle'],
    hy: ['water', 'flask', 'leaf', 'cafe'],
    rx: ['flame', 'cloudy', 'footsteps', 'hand-left'],
};

function getTranslatedSteps(prefix) {
    return [1, 2, 3, 4].map((n, i) => ({
        ...getGuideStep(prefix, n),
        icon: STEP_ICONS[prefix]?.[i] || 'book',
    }));
}

const SECTION_DEFS = [
    { key: 'yoga', IconComp: YogaIcon, color: COLORS.accent, prefix: 'yg' },
    { key: 'nutrition', IconComp: NutritionIcon, color: COLORS.success, prefix: 'nt' },
    { key: 'hydration', IconComp: WaterIcon, color: '#4A90D9', prefix: 'hy' },
    { key: 'relaxation', IconComp: RelaxIcon, color: COLORS.primary, prefix: 'rx' },
];

function useSections() {
    return SECTION_DEFS.map(def => ({
        ...def,
        steps: getTranslatedSteps(def.prefix),
    }));
}

export default function CareComfort({ navigation }) {
    const { t } = useTranslation();
    const SECTIONS = useSections();
    const [activeGuide, setActiveGuide] = useState(null);
    const [completions, setCompletions] = useState({});

    useEffect(() => {
        loadCompletions();
    }, []);

    const loadCompletions = async () => {
        const completionData = {};
        for (const section of SECTIONS) {
            completionData[section.key] = await getGuideCompletion(section.key, section.steps.length);
        }
        setCompletions(completionData);
    };

    const SECTION_NAMES = {
        yoga: t('yoga') || 'Yoga & Stretching',
        nutrition: t('nutrition') || 'Iron-Rich Nutrition',
        hydration: t('hydration') || 'Hydration Guide',
        relaxation: t('relaxation') || 'Relaxation & Relief',
    };

    const SECTION_DESCS = {
        yoga: t('yogaDesc') || 'Gentle stretches to ease menstrual cramps',
        nutrition: t('nutritionDesc') || 'Foods to boost your iron levels naturally',
        hydration: t('hydrationDesc') || 'Stay hydrated for better health',
        relaxation: t('relaxationDesc') || 'Breathing exercises and calming techniques',
    };

    return (
        <SafeAreaView style={s.safe}>
            <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
            <Header title={t('careComfort')} onBack={() => navigation.goBack()} />

            <ScrollView style={s.scroll} contentContainerStyle={s.content}>
                {/* Intro Banner */}
                <View style={s.introBanner}>
                    <View style={s.introIconWrap}>
                        <Ionicons name="heart-circle" size={22} color={COLORS.accent} />
                    </View>
                    <View style={s.introInfo}>
                        <Text style={s.introTitle}>{t('guidedWellness') || 'Guided Wellness'}</Text>
                        <Text style={s.introSub}>{t('followSteps') || 'Follow step-by-step guides for relief and care'}</Text>
                    </View>
                </View>

                {/* Section Cards */}
                {SECTIONS.map((section) => {
                    const completion = completions[section.key] || { completed: 0, total: section.steps.length, isComplete: false };
                    return (
                        <TouchableOpacity
                            key={section.key}
                            style={[s.sectionCard, completion.isComplete && { borderColor: COLORS.success + '60' }]}
                            activeOpacity={0.7}
                            onPress={() => setActiveGuide(section)}
                        >
                            <View style={[s.sectionIcon, { backgroundColor: section.color + '15' }]}>
                                <section.IconComp size={26} color={section.color} />
                            </View>
                            <View style={s.sectionContent}>
                                <View style={s.sectionHeader}>
                                    <Text style={s.sectionName}>{SECTION_NAMES[section.key]}</Text>
                                    {completion.isComplete && (
                                        <View style={s.completeBadge}>
                                            <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
                                        </View>
                                    )}
                                </View>
                                <Text style={s.sectionDesc}>{SECTION_DESCS[section.key]}</Text>
                                <View style={s.sectionFooter}>
                                    <View style={s.stepsInfo}>
                                        <Ionicons name="layers" size={12} color={COLORS.textTertiary} />
                                        <Text style={s.stepsCount}>{section.steps.length} {t('steps') || 'steps'}</Text>
                                    </View>
                                    {completion.completed > 0 && !completion.isComplete && (
                                        <View style={s.progressMini}>
                                            <View style={s.progressMiniBg}>
                                                <View style={[s.progressMiniFill, { width: `${(completion.completed / completion.total) * 100}%`, backgroundColor: section.color }]} />
                                            </View>
                                            <Text style={s.progressMiniText}>{completion.completed}/{completion.total}</Text>
                                        </View>
                                    )}
                                    <View style={[s.startBadge, { backgroundColor: section.color + '15' }]}>
                                        <Ionicons name={completion.isComplete ? 'refresh' : 'play'} size={12} color={section.color} />
                                        <Text style={[s.startBadgeText, { color: section.color }]}>
                                            {completion.isComplete ? (t('reviewGuide') || 'Review') : completion.completed > 0 ? (t('continueGuide') || 'Continue') : (t('startGuide') || 'Start')}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>

            {/* Step-by-Step Guide Modal */}
            <Modal visible={!!activeGuide} animationType="slide" presentationStyle="fullScreen">
                <SafeAreaView style={s.modalSafe}>
                    <Header
                        title={activeGuide ? SECTION_NAMES[activeGuide.key] : ''}
                        onBack={() => { setActiveGuide(null); loadCompletions(); }}
                    />
                    {activeGuide && (
                        <ScrollView style={s.scroll} contentContainerStyle={{ paddingBottom: SPACING.xxl }}>
                            <StepByStepGuide
                                steps={activeGuide.steps}
                                topicKey={activeGuide.key}
                                color={activeGuide.color}
                                onClose={() => { setActiveGuide(null); loadCompletions(); }}
                            />
                        </ScrollView>
                    )}
                </SafeAreaView>
            </Modal>
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    safe: { flex: 1, backgroundColor: COLORS.background },
    modalSafe: { flex: 1, backgroundColor: COLORS.background },
    scroll: { flex: 1 },
    content: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.xxl },

    // Intro Banner
    introBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.accentLight, borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.lg, borderWidth: 1, borderColor: COLORS.accent + '20' },
    introIconWrap: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.accent + '15', alignItems: 'center', justifyContent: 'center', marginRight: SPACING.md },
    introInfo: { flex: 1 },
    introTitle: { fontSize: FONT_SIZES.sm, fontWeight: '700', color: COLORS.text },
    introSub: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, marginTop: 2 },

    // Section Card
    sectionCard: { flexDirection: 'row', backgroundColor: COLORS.surface, borderRadius: RADIUS.xl, padding: SPACING.md, marginBottom: SPACING.md, borderWidth: 1.5, borderColor: COLORS.borderLight, ...SHADOWS.sm },
    sectionIcon: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', marginRight: SPACING.md },
    sectionContent: { flex: 1 },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    sectionName: { fontSize: FONT_SIZES.md, fontWeight: '700', color: COLORS.text, flex: 1 },
    sectionDesc: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, marginTop: 2, lineHeight: 16 },
    completeBadge: { marginLeft: SPACING.sm },

    // Footer
    sectionFooter: { flexDirection: 'row', alignItems: 'center', marginTop: SPACING.sm, gap: SPACING.sm },
    stepsInfo: { flexDirection: 'row', alignItems: 'center', gap: 3 },
    stepsCount: { fontSize: FONT_SIZES.xs, color: COLORS.textTertiary },
    progressMini: { flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1 },
    progressMiniBg: { flex: 1, height: 3, backgroundColor: COLORS.borderLight, borderRadius: 2, overflow: 'hidden' },
    progressMiniFill: { height: '100%', borderRadius: 2 },
    progressMiniText: { fontSize: 10, color: COLORS.textTertiary, fontWeight: '600' },
    startBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.sm, paddingVertical: 4, borderRadius: RADIUS.full, gap: 3 },
    startBadgeText: { fontSize: FONT_SIZES.xs, fontWeight: '600' },
});
