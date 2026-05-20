import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Speech from 'expo-speech';
import { COLORS, SPACING, FONT_SIZES, RADIUS, SHADOWS } from '../theme';
import { useTranslation } from '../services/i18n';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function StepByStepGuide({ steps, topicKey, color, onClose }) {
    const { t } = useTranslation();
    const [currentStep, setCurrentStep] = useState(0);
    const [completedSteps, setCompletedSteps] = useState(new Set());
    const [isSpeaking, setIsSpeaking] = useState(false);
    const fadeAnim = useRef(new Animated.Value(1)).current;
    const slideAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(1)).current;

    const storageKey = `ovuline_guide_${topicKey}`;

    useEffect(() => {
        loadProgress();
        return () => Speech.stop();
    }, []);

    const loadProgress = async () => {
        try {
            const saved = await AsyncStorage.getItem(storageKey);
            if (saved) setCompletedSteps(new Set(JSON.parse(saved)));
        } catch (e) { }
    };

    const saveProgress = async (newCompleted) => {
        try {
            await AsyncStorage.setItem(storageKey, JSON.stringify([...newCompleted]));
        } catch (e) { }
    };

    const animateTransition = (direction, callback) => {
        Speech.stop();
        setIsSpeaking(false);

        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 0, duration: 150, useNativeDriver: true }),
            Animated.timing(slideAnim, { toValue: direction === 'next' ? -50 : 50, duration: 150, useNativeDriver: true }),
        ]).start(() => {
            callback();
            slideAnim.setValue(direction === 'next' ? 50 : -50);
            Animated.parallel([
                Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
                Animated.timing(slideAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
            ]).start();
        });
    };

    const goNext = () => {
        const newCompleted = new Set(completedSteps);
        newCompleted.add(currentStep);
        setCompletedSteps(newCompleted);
        saveProgress(newCompleted);

        if (currentStep < steps.length - 1) {
            animateTransition('next', () => setCurrentStep(currentStep + 1));
        } else {
            // All done — pulse animation
            Animated.sequence([
                Animated.timing(scaleAnim, { toValue: 1.05, duration: 200, useNativeDriver: true }),
                Animated.timing(scaleAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
            ]).start();
        }
    };

    const goPrev = () => {
        if (currentStep > 0) {
            animateTransition('prev', () => setCurrentStep(currentStep - 1));
        }
    };

    const speakStep = () => {
        if (isSpeaking) {
            Speech.stop();
            setIsSpeaking(false);
        } else {
            const step = steps[currentStep];
            const text = `${step.title}. ${step.body}`;
            Speech.speak(text, {
                language: 'en',
                rate: 0.85,
                onDone: () => setIsSpeaking(false),
                onStopped: () => setIsSpeaking(false),
            });
            setIsSpeaking(true);
        }
    };

    const step = steps[currentStep];
    const progress = ((currentStep + (completedSteps.has(currentStep) ? 1 : 0)) / steps.length) * 100;
    const allDone = completedSteps.size >= steps.length;

    return (
        <View style={s.container}>
            {/* Progress Bar */}
            <View style={s.progressContainer}>
                <View style={s.progressBarBg}>
                    <View style={[s.progressBarFill, { width: `${progress}%`, backgroundColor: color }]} />
                </View>
                <Text style={s.progressText}>
                    {currentStep + 1} / {steps.length}
                </Text>
            </View>

            {/* Step Indicators */}
            <View style={s.stepIndicators}>
                {steps.map((_, i) => (
                    <TouchableOpacity
                        key={i}
                        style={[
                            s.stepDot,
                            i === currentStep && { backgroundColor: color, borderColor: color, transform: [{ scale: 1.2 }] },
                            completedSteps.has(i) && i !== currentStep && { backgroundColor: color + '40', borderColor: color },
                        ]}
                        onPress={() => {
                            const dir = i > currentStep ? 'next' : 'prev';
                            animateTransition(dir, () => setCurrentStep(i));
                        }}
                    >
                        {completedSteps.has(i) && i !== currentStep ? (
                            <Ionicons name="checkmark" size={10} color={color} />
                        ) : (
                            <Text style={[s.stepDotText, i === currentStep && { color: '#FFF' }]}>{i + 1}</Text>
                        )}
                    </TouchableOpacity>
                ))}
            </View>

            {/* Step Card */}
            <Animated.View style={[
                s.stepCard,
                { borderColor: color + '30', opacity: fadeAnim, transform: [{ translateX: slideAnim }, { scale: scaleAnim }] }
            ]}>
                {/* Step Header */}
                <View style={[s.stepNumBadge, { backgroundColor: color }]}>
                    <Text style={s.stepNumText}>{t('step') || 'Step'} {currentStep + 1}</Text>
                </View>

                {/* Icon */}
                {step.icon && (
                    <View style={[s.stepIconWrap, { backgroundColor: color + '15' }]}>
                        <Ionicons name={step.icon} size={32} color={color} />
                    </View>
                )}

                {/* Title */}
                <Text style={s.stepTitle}>{step.title}</Text>

                {/* Body */}
                <Text style={s.stepBody}>{step.body}</Text>

                {/* Did You Know */}
                {step.didYouKnow && (
                    <View style={[s.didYouKnow, { backgroundColor: color + '08', borderColor: color + '20' }]}>
                        <View style={s.didYouKnowHeader}>
                            <Ionicons name="bulb" size={16} color={color} />
                            <Text style={[s.didYouKnowLabel, { color }]}>{t('didYouKnow') || 'Did You Know?'}</Text>
                        </View>
                        <Text style={s.didYouKnowText}>{step.didYouKnow}</Text>
                    </View>
                )}

                {/* Action Tip */}
                {step.actionTip && (
                    <View style={[s.actionTip, { backgroundColor: COLORS.success + '10', borderColor: COLORS.success + '25' }]}>
                        <Ionicons name="hand-left" size={14} color={COLORS.success} />
                        <Text style={s.actionTipText}>{step.actionTip}</Text>
                    </View>
                )}

                {/* Audio Button */}
                <TouchableOpacity style={[s.speakBtn, { borderColor: color + '40' }]} onPress={speakStep}>
                    <Ionicons name={isSpeaking ? 'volume-mute' : 'volume-high'} size={18} color={color} />
                    <Text style={[s.speakText, { color }]}>{isSpeaking ? (t('stopAudio') || 'Stop') : (t('listenStep') || 'Listen')}</Text>
                </TouchableOpacity>
            </Animated.View>

            {/* Navigation Buttons */}
            <View style={s.navRow}>
                <TouchableOpacity
                    style={[s.navBtn, s.prevBtn, currentStep === 0 && s.navBtnDisabled]}
                    onPress={goPrev}
                    disabled={currentStep === 0}
                >
                    <Ionicons name="chevron-back" size={18} color={currentStep === 0 ? COLORS.textTertiary : COLORS.text} />
                    <Text style={[s.navBtnText, currentStep === 0 && { color: COLORS.textTertiary }]}>
                        {t('prevStep') || 'Previous'}
                    </Text>
                </TouchableOpacity>

                {currentStep < steps.length - 1 ? (
                    <TouchableOpacity style={[s.navBtn, s.nextBtn, { backgroundColor: color }]} onPress={goNext}>
                        <Text style={s.nextBtnText}>{t('nextStep') || 'Next'}</Text>
                        <Ionicons name="chevron-forward" size={18} color="#FFF" />
                    </TouchableOpacity>
                ) : (
                    <TouchableOpacity
                        style={[s.navBtn, s.nextBtn, { backgroundColor: allDone ? COLORS.success : color }]}
                        onPress={() => {
                            const newCompleted = new Set(completedSteps);
                            newCompleted.add(currentStep);
                            setCompletedSteps(newCompleted);
                            saveProgress(newCompleted);
                            if (onClose) onClose(true);
                        }}
                    >
                        <Ionicons name={allDone ? 'checkmark-circle' : 'checkmark'} size={18} color="#FFF" />
                        <Text style={s.nextBtnText}>{allDone ? (t('guideComplete') || 'Complete!') : (t('finish') || 'Finish')}</Text>
                    </TouchableOpacity>
                )}
            </View>

            {/* Close Button */}
            <TouchableOpacity style={s.closeBtn} onPress={() => { Speech.stop(); if (onClose) onClose(false); }}>
                <Text style={s.closeText}>{t('closeGuide') || 'Close Guide'}</Text>
            </TouchableOpacity>
        </View>
    );
}

// Check completion status for a topic (static helper)
export async function getGuideCompletion(topicKey, totalSteps) {
    try {
        const saved = await AsyncStorage.getItem(`ovuline_guide_${topicKey}`);
        if (saved) {
            const completed = JSON.parse(saved);
            return { completed: completed.length, total: totalSteps, isComplete: completed.length >= totalSteps };
        }
    } catch (e) { }
    return { completed: 0, total: totalSteps, isComplete: false };
}

const s = StyleSheet.create({
    container: { flex: 1, paddingHorizontal: SPACING.lg },

    // Progress
    progressContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm },
    progressBarBg: { flex: 1, height: 4, backgroundColor: COLORS.borderLight, borderRadius: 2, overflow: 'hidden', marginRight: SPACING.sm },
    progressBarFill: { height: '100%', borderRadius: 2 },
    progressText: { fontSize: FONT_SIZES.xs, fontWeight: '600', color: COLORS.textSecondary, minWidth: 35, textAlign: 'right' },

    // Step Indicators
    stepIndicators: { flexDirection: 'row', justifyContent: 'center', marginBottom: SPACING.lg, gap: 6 },
    stepDot: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
    stepDotText: { fontSize: 10, fontWeight: '700', color: COLORS.textSecondary },

    // Step Card
    stepCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.xl, padding: SPACING.lg, borderWidth: 1.5, ...SHADOWS.md, marginBottom: SPACING.lg },
    stepNumBadge: { alignSelf: 'flex-start', paddingHorizontal: SPACING.md, paddingVertical: 4, borderRadius: RADIUS.full, marginBottom: SPACING.md },
    stepNumText: { fontSize: FONT_SIZES.xs, fontWeight: '700', color: '#FFF' },
    stepIconWrap: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: SPACING.md },
    stepTitle: { fontSize: FONT_SIZES.lg, fontWeight: '700', color: COLORS.text, marginBottom: SPACING.sm, lineHeight: 24 },
    stepBody: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, lineHeight: 22, marginBottom: SPACING.md },

    // Did You Know
    didYouKnow: { borderRadius: RADIUS.lg, padding: SPACING.md, borderWidth: 1, marginBottom: SPACING.md },
    didYouKnowHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
    didYouKnowLabel: { fontSize: FONT_SIZES.xs, fontWeight: '700', marginLeft: 6 },
    didYouKnowText: { fontSize: FONT_SIZES.sm, color: COLORS.text, lineHeight: 20 },

    // Action Tip
    actionTip: { flexDirection: 'row', alignItems: 'center', borderRadius: RADIUS.md, padding: SPACING.sm, borderWidth: 1, marginBottom: SPACING.md, gap: 8 },
    actionTipText: { fontSize: FONT_SIZES.xs, color: COLORS.success, flex: 1, fontWeight: '500' },

    // Speak Button
    speakBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: RADIUS.full, paddingVertical: 6, paddingHorizontal: SPACING.md, alignSelf: 'center', gap: 6 },
    speakText: { fontSize: FONT_SIZES.xs, fontWeight: '600' },

    // Navigation
    navRow: { flexDirection: 'row', justifyContent: 'space-between', gap: SPACING.sm, marginBottom: SPACING.md },
    navBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: SPACING.md, paddingHorizontal: SPACING.lg, borderRadius: RADIUS.lg, gap: 4 },
    prevBtn: { backgroundColor: COLORS.surfaceAlt, borderWidth: 1, borderColor: COLORS.border },
    nextBtn: { flex: 1, justifyContent: 'center' },
    navBtnDisabled: { opacity: 0.4 },
    navBtnText: { fontSize: FONT_SIZES.sm, fontWeight: '600', color: COLORS.text },
    nextBtnText: { fontSize: FONT_SIZES.sm, fontWeight: '700', color: '#FFF' },

    // Close
    closeBtn: { alignItems: 'center', paddingVertical: SPACING.sm },
    closeText: { fontSize: FONT_SIZES.sm, color: COLORS.textTertiary, fontWeight: '500' },
});
