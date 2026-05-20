import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar, ScrollView, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from '../services/i18n';
import { getGuideStep } from '../services/guideTranslations';
import Header from '../components/Header';
import StepByStepGuide, { getGuideCompletion } from '../components/StepByStepGuide';
import { HygieneIcon, AnemiaIcon, CycleIcon, MentalIcon } from '../components/Icons';
import { COLORS, SPACING, FONT_SIZES, RADIUS, SHADOWS } from '../theme';
import { Ionicons } from '@expo/vector-icons';

const STEP_ICONS = {
    mh: ['shield-checkmark', 'water', 'partly-sunny', 'trash-bin'],
    an: ['eye', 'nutrition', 'sunny', 'medkit'],
    ch: ['calendar', 'analytics', 'pulse', 'alert-circle'],
    mw: ['heart', 'people', 'fitness', 'moon'],
};

function getTranslatedSteps(prefix) {
    return [1, 2, 3, 4].map((n, i) => ({
        ...getGuideStep(prefix, n),
        icon: STEP_ICONS[prefix]?.[i] || 'book',
    }));
}

const TOPIC_DEFS = [
    { key: 'menstrualHygiene', IconComp: HygieneIcon, color: COLORS.accent, prefix: 'mh' },
    { key: 'anemiaAwareness', IconComp: AnemiaIcon, color: COLORS.riskHigh, prefix: 'an' },
    { key: 'cycleHealth', IconComp: CycleIcon, color: COLORS.primary, prefix: 'ch' },
    { key: 'mentalWellbeing', IconComp: MentalIcon, color: COLORS.accent, prefix: 'mw' },
];

function useTopics() {
    return TOPIC_DEFS.map(def => ({
        ...def,
        steps: getTranslatedSteps(def.prefix),
    }));
}

export default function Wellness({ navigation }) {
    const { t } = useTranslation();
    const TOPICS = useTopics();
    const [activeGuide, setActiveGuide] = useState(null);
    const [completions, setCompletions] = useState({});

    useEffect(() => {
        loadCompletions();
    }, []);

    const loadCompletions = async () => {
        const completionData = {};
        for (const topic of TOPICS) {
            completionData[topic.key] = await getGuideCompletion(topic.key, topic.steps.length);
        }
        setCompletions(completionData);
    };

    const TOPIC_NAMES = {
        menstrualHygiene: t('menstrualHygiene') || 'Menstrual Hygiene',
        anemiaAwareness: t('anemiaAwareness') || 'Anemia Awareness',
        cycleHealth: t('cycleHealth') || 'Cycle Health',
        mentalWellbeing: t('mentalWellbeing') || 'Mental Wellbeing',
    };

    const TOPIC_DESCS = {
        menstrualHygiene: t('menstrualHygieneDesc') || 'Essential hygiene practices during menstruation',
        anemiaAwareness: t('anemiaAwarenessDesc') || 'Understanding and preventing anemia',
        cycleHealth: t('cycleHealthDesc') || 'Understanding your menstrual cycle',
        mentalWellbeing: t('mentalWellbeingDesc') || 'Taking care of your emotional health',
    };

    return (
        <SafeAreaView style={s.safe}>
            <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
            <Header title={t('wellness')} onBack={() => navigation.goBack()} />

            <ScrollView style={s.scroll} contentContainerStyle={s.content}>
                {/* Intro Banner */}
                <View style={s.introBanner}>
                    <View style={s.introIconWrap}>
                        <Ionicons name="book" size={22} color={COLORS.primary} />
                    </View>
                    <View style={s.introInfo}>
                        <Text style={s.introTitle}>{t('interactiveGuides') || 'Interactive Health Guides'}</Text>
                        <Text style={s.introSub}>{t('tapToStartGuide') || 'Tap any topic to start a step-by-step walkthrough'}</Text>
                    </View>
                </View>

                {/* Topic Cards */}
                {TOPICS.map((topic) => {
                    const completion = completions[topic.key] || { completed: 0, total: topic.steps.length, isComplete: false };
                    return (
                        <TouchableOpacity
                            key={topic.key}
                            style={[s.topicCard, completion.isComplete && { borderColor: COLORS.success + '60' }]}
                            activeOpacity={0.7}
                            onPress={() => setActiveGuide(topic)}
                        >
                            <View style={[s.topicIcon, { backgroundColor: topic.color + '15' }]}>
                                <topic.IconComp size={26} color={topic.color} />
                            </View>
                            <View style={s.topicContent}>
                                <View style={s.topicHeader}>
                                    <Text style={s.topicName}>{TOPIC_NAMES[topic.key]}</Text>
                                    {completion.isComplete && (
                                        <View style={s.completeBadge}>
                                            <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
                                        </View>
                                    )}
                                </View>
                                <Text style={s.topicDesc}>{TOPIC_DESCS[topic.key]}</Text>
                                <View style={s.topicFooter}>
                                    <View style={s.stepsInfo}>
                                        <Ionicons name="layers" size={12} color={COLORS.textTertiary} />
                                        <Text style={s.stepsCount}>{topic.steps.length} {t('steps') || 'steps'}</Text>
                                    </View>
                                    {completion.completed > 0 && !completion.isComplete && (
                                        <View style={s.progressMini}>
                                            <View style={s.progressMiniBg}>
                                                <View style={[s.progressMiniFill, { width: `${(completion.completed / completion.total) * 100}%`, backgroundColor: topic.color }]} />
                                            </View>
                                            <Text style={s.progressMiniText}>{completion.completed}/{completion.total}</Text>
                                        </View>
                                    )}
                                    <View style={[s.startBadge, { backgroundColor: topic.color + '15' }]}>
                                        <Ionicons name={completion.isComplete ? 'refresh' : 'play'} size={12} color={topic.color} />
                                        <Text style={[s.startBadgeText, { color: topic.color }]}>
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
                        title={activeGuide ? TOPIC_NAMES[activeGuide.key] : ''}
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
    introBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.lg, borderWidth: 1, borderColor: COLORS.primary + '20' },
    introIconWrap: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.primary + '15', alignItems: 'center', justifyContent: 'center', marginRight: SPACING.md },
    introInfo: { flex: 1 },
    introTitle: { fontSize: FONT_SIZES.sm, fontWeight: '700', color: COLORS.text },
    introSub: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, marginTop: 2 },

    // Topic Card
    topicCard: { flexDirection: 'row', backgroundColor: COLORS.surface, borderRadius: RADIUS.xl, padding: SPACING.md, marginBottom: SPACING.md, borderWidth: 1.5, borderColor: COLORS.borderLight, ...SHADOWS.sm },
    topicIcon: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', marginRight: SPACING.md },
    topicContent: { flex: 1 },
    topicHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    topicName: { fontSize: FONT_SIZES.md, fontWeight: '700', color: COLORS.text, flex: 1 },
    topicDesc: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, marginTop: 2, lineHeight: 16 },
    completeBadge: { marginLeft: SPACING.sm },

    // Footer
    topicFooter: { flexDirection: 'row', alignItems: 'center', marginTop: SPACING.sm, gap: SPACING.sm },
    stepsInfo: { flexDirection: 'row', alignItems: 'center', gap: 3 },
    stepsCount: { fontSize: FONT_SIZES.xs, color: COLORS.textTertiary },
    progressMini: { flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1 },
    progressMiniBg: { flex: 1, height: 3, backgroundColor: COLORS.borderLight, borderRadius: 2, overflow: 'hidden' },
    progressMiniFill: { height: '100%', borderRadius: 2 },
    progressMiniText: { fontSize: 10, color: COLORS.textTertiary, fontWeight: '600' },
    startBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.sm, paddingVertical: 4, borderRadius: RADIUS.full, gap: 3 },
    startBadgeText: { fontSize: FONT_SIZES.xs, fontWeight: '600' },
});
