import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from '../services/i18n';
import { saveDailyLog, getDailyLog, saveSymptoms } from '../services/storage';
import Header from '../components/Header';
import { PainIcon, BleedingIcon, DizzyIcon, FeverIcon, HeadacheIcon, FatigueIcon, BackPainIcon } from '../components/Icons';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZES, RADIUS, SHADOWS } from '../theme';

const FLOW_LEVELS = [
    { key: 'light', label: 'Light', color: COLORS.flowLight, textColor: COLORS.text },
    { key: 'medium', label: 'Medium', color: COLORS.flowMedium, textColor: '#FFF' },
    { key: 'heavy', label: 'Heavy', color: COLORS.flowHeavy, textColor: '#FFF' },
];

const SYMPTOMS = [
    { key: 'cramps', label: 'Cramps', IconComp: PainIcon },
    { key: 'headache', label: 'Headache', IconComp: HeadacheIcon },
    { key: 'fatigue', label: 'Fatigue', IconComp: FatigueIcon },
    { key: 'dizziness', label: 'Dizziness', IconComp: DizzyIcon },
    { key: 'backPain', label: 'Back pain', IconComp: BackPainIcon },
    { key: 'heavyBleeding', label: 'Heavy bleeding', IconComp: BleedingIcon },
    { key: 'fever', label: 'Fever', IconComp: FeverIcon },
];

const CONDITIONS = [
    { key: 'normal', label: 'Normal' },
    { key: 'lowEnergy', label: 'Low energy' },
    { key: 'severe', label: 'Severe discomfort' },
];

export default function LogSymptoms({ navigation }) {
    const { t } = useTranslation();
    const [flow, setFlow] = useState(null);
    const [selectedSymptoms, setSelectedSymptoms] = useState([]);
    const [condition, setCondition] = useState('normal');
    const [spotting, setSpotting] = useState(false);
    const [painLevel, setPainLevel] = useState(0);
    const [saved, setSaved] = useState(false);

    const todayKey = new Date().toISOString().split('T')[0];

    useEffect(() => {
        loadExisting();
    }, []);

    const loadExisting = async () => {
        const phone = await AsyncStorage.getItem('ovuline_user_phone');
        if (!phone) return;
        const existing = await getDailyLog(phone, todayKey);
        if (existing) {
            setFlow(existing.flow || null);
            setSelectedSymptoms(existing.symptoms || []);
            setCondition(existing.condition || 'normal');
            setSpotting(existing.spotting || false);
        }
    };

    const toggleSymptom = (key) => {
        setSelectedSymptoms(prev => prev.includes(key) ? prev.filter(s => s !== key) : [...prev, key]);
    };

    const handleSave = async () => {
        const phone = await AsyncStorage.getItem('ovuline_user_phone');
        if (!phone) return;
        await saveDailyLog(phone, todayKey, { flow, symptoms: selectedSymptoms, condition, spotting, cramps: selectedSymptoms.includes('cramps') });
        if (selectedSymptoms.length > 0) await saveSymptoms(phone, selectedSymptoms);
        setSaved(true);
        setTimeout(() => navigation.goBack(), 1200);
    };

    if (saved) {
        return (
            <SafeAreaView style={s.safe}>
                <View style={s.savedWrap}>
                    <View style={s.savedCircle}><Ionicons name="checkmark" size={36} color="#FFF" /></View>
                    <Text style={s.savedTitle}>Logged successfully</Text>
                    <Text style={s.savedSub}>Your symptoms have been recorded</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={s.safe}>
            <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
            <Header title={t('logSymptoms')} onBack={() => navigation.goBack()} />

            <ScrollView style={s.scroll} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
                {/* Flow */}
                <Text style={s.sectionTitle}>Flow intensity</Text>
                <View style={s.flowRow}>
                    {FLOW_LEVELS.map(f => (
                        <TouchableOpacity key={f.key} style={[s.flowCard, flow === f.key && { backgroundColor: f.color, borderColor: f.color }]} onPress={() => setFlow(flow === f.key ? null : f.key)} activeOpacity={0.7}>
                            <View style={[s.flowCircle, { backgroundColor: f.color }]} />
                            <Text style={[s.flowLabel, flow === f.key && { color: f.textColor, fontWeight: '700' }]}>{f.label}</Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <TouchableOpacity style={[s.spottingChip, spotting && { backgroundColor: COLORS.riskMedium + '15', borderColor: COLORS.riskMedium }]} onPress={() => setSpotting(!spotting)}>
                    <Text style={[s.spottingText, spotting && { color: COLORS.riskMedium }]}>Spotting{spotting ? ' (logged)' : ''}</Text>
                </TouchableOpacity>

                {/* Symptoms */}
                <Text style={s.sectionTitle}>Symptoms</Text>
                <View style={s.symptomGrid}>
                    {SYMPTOMS.map(sym => {
                        const active = selectedSymptoms.includes(sym.key);
                        return (
                            <TouchableOpacity key={sym.key} style={[s.symptomCard, active && s.symptomActive]} onPress={() => toggleSymptom(sym.key)} activeOpacity={0.7}>
                                <View style={[s.symptomIcon, active && { backgroundColor: COLORS.primaryLight }]}><sym.IconComp size={20} color={active ? COLORS.primaryDark : COLORS.textTertiary} /></View>
                                <Text style={[s.symptomLabel, active && { color: COLORS.primaryDark, fontWeight: '600' }]}>{sym.label}</Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                {/* Pain Level */}
                <Text style={s.sectionTitle}>Pain level</Text>
                <View style={s.painRow}>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => (
                        <TouchableOpacity key={n} style={[s.painDot, painLevel >= n && { backgroundColor: n <= 3 ? COLORS.riskLow : n <= 6 ? COLORS.riskMedium : COLORS.riskHigh }]} onPress={() => setPainLevel(n)}>
                            <Text style={[s.painNum, painLevel >= n && { color: '#FFF' }]}>{n}</Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Condition */}
                <Text style={s.sectionTitle}>How do you feel?</Text>
                <View style={s.condRow}>
                    {CONDITIONS.map(c => (
                        <TouchableOpacity key={c.key} style={[s.condChip, condition === c.key && { backgroundColor: COLORS.primaryLight, borderColor: COLORS.primary }]} onPress={() => setCondition(c.key)}>
                            <Text style={[s.condText, condition === c.key && { color: COLORS.primaryDark, fontWeight: '600' }]}>{c.label}</Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <TouchableOpacity style={s.saveBtn} onPress={handleSave} activeOpacity={0.8}>
                    <Text style={s.saveText}>Save Log</Text>
                </TouchableOpacity>
            </ScrollView>
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    safe: { flex: 1, backgroundColor: COLORS.background },
    scroll: { flex: 1 },
    content: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.xxl },
    sectionTitle: { fontSize: FONT_SIZES.md, fontWeight: '700', color: COLORS.text, marginTop: SPACING.xl, marginBottom: SPACING.sm },
    flowRow: { flexDirection: 'row', gap: SPACING.sm },
    flowCard: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surfaceAlt, borderRadius: RADIUS.lg, padding: SPACING.md, borderWidth: 1.5, borderColor: COLORS.border },
    flowCircle: { width: 14, height: 14, borderRadius: 7, marginRight: SPACING.sm },
    flowLabel: { fontSize: FONT_SIZES.sm, fontWeight: '500', color: COLORS.text },
    spottingChip: { alignSelf: 'flex-start', paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.full, borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.surfaceAlt, marginTop: SPACING.sm },
    spottingText: { fontSize: FONT_SIZES.sm, fontWeight: '500', color: COLORS.textSecondary },
    symptomGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
    symptomCard: { width: '31%', backgroundColor: COLORS.surfaceAlt, borderRadius: RADIUS.lg, padding: SPACING.sm + 2, alignItems: 'center', borderWidth: 1.5, borderColor: COLORS.borderLight },
    symptomActive: { borderColor: COLORS.primary, backgroundColor: '#FFF' },
    symptomIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.surfaceAlt, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.xs },
    symptomLabel: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, textAlign: 'center' },
    painRow: { flexDirection: 'row', justifyContent: 'space-between' },
    painDot: { width: 30, height: 30, borderRadius: 15, backgroundColor: COLORS.surfaceAlt, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.borderLight },
    painNum: { fontSize: FONT_SIZES.xs, fontWeight: '600', color: COLORS.textTertiary },
    condRow: { flexDirection: 'row', gap: SPACING.sm },
    condChip: { flex: 1, paddingVertical: SPACING.md, alignItems: 'center', borderRadius: RADIUS.lg, borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.surfaceAlt },
    condText: { fontSize: FONT_SIZES.sm, fontWeight: '500', color: COLORS.textSecondary },
    saveBtn: { backgroundColor: COLORS.primary, borderRadius: RADIUS.lg, paddingVertical: SPACING.md + 2, alignItems: 'center', marginTop: SPACING.xl, ...SHADOWS.md },
    saveText: { fontSize: FONT_SIZES.lg, fontWeight: '700', color: '#FFF' },
    savedWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    savedCircle: { width: 70, height: 70, borderRadius: 35, backgroundColor: COLORS.success, alignItems: 'center', justifyContent: 'center' },
    savedTitle: { fontSize: FONT_SIZES.xxl, fontWeight: '700', color: COLORS.text, marginTop: SPACING.lg },
    savedSub: { fontSize: FONT_SIZES.md, color: COLORS.textSecondary, marginTop: SPACING.xs },
});
