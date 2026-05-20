import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar, ScrollView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTranslation } from '../services/i18n';
import { saveCycleData, getCycleData } from '../services/storage';
import Header from '../components/Header';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZES, RADIUS, SHADOWS } from '../theme';

const CYCLE_LENGTHS = [21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35];
const PERIOD_LENGTHS = [3, 4, 5, 6, 7];

export default function TrackCycle({ navigation }) {
    const { t } = useTranslation();
    const [lastDate, setLastDate] = useState(new Date());
    const [cycleLength, setCycleLength] = useState(28);
    const [periodLength, setPeriodLength] = useState(5);
    const [showPicker, setShowPicker] = useState(false);
    const [saved, setSaved] = useState(false);
    const [existingData, setExistingData] = useState(null);

    useEffect(() => { loadExisting(); }, []);

    const loadExisting = async () => {
        const phone = await AsyncStorage.getItem('ovuline_user_phone');
        if (!phone) return;
        const data = await getCycleData(phone);
        if (data) {
            setExistingData(data);
            if (data.lastPeriodDate) setLastDate(new Date(data.lastPeriodDate));
            if (data.cycleLength) setCycleLength(data.cycleLength);
            if (data.periodLength) setPeriodLength(data.periodLength);
        }
    };

    const handleSave = async () => {
        const phone = await AsyncStorage.getItem('ovuline_user_phone');
        if (!phone) return;
        await saveCycleData(phone, { lastPeriodDate: lastDate.toISOString(), cycleLength, periodLength });
        setSaved(true);
        setTimeout(() => navigation.goBack(), 1000);
    };

    const nextPeriod = new Date(lastDate);
    nextPeriod.setDate(nextPeriod.getDate() + cycleLength);

    if (saved) {
        return (
            <SafeAreaView style={s.safe}>
                <View style={s.savedWrap}>
                    <View style={s.savedCircle}><Ionicons name="checkmark" size={36} color="#FFF" /></View>
                    <Text style={s.savedTitle}>Saved</Text>
                    <Text style={s.savedSub}>Your cycle data has been updated</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={s.safe}>
            <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
            <Header title={t('trackCycle')} onBack={() => navigation.goBack()} />

            <ScrollView style={s.scroll} contentContainerStyle={s.content}>
                {/* Last period date */}
                <Text style={s.sectionTitle}>Last period start date</Text>
                <TouchableOpacity style={s.dateCard} onPress={() => setShowPicker(true)} activeOpacity={0.7}>
                    <Ionicons name="calendar-outline" size={20} color={COLORS.primary} />
                    <Text style={s.dateText}>{lastDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</Text>
                    <Ionicons name="chevron-down" size={18} color={COLORS.textTertiary} />
                </TouchableOpacity>
                {showPicker && (
                    <DateTimePicker value={lastDate} mode="date" display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                        maximumDate={new Date()} onChange={(e, date) => { setShowPicker(Platform.OS === 'ios'); if (date) setLastDate(date); }} />
                )}

                {/* Cycle length */}
                <Text style={s.sectionTitle}>Cycle length</Text>
                <Text style={s.hint}>Average number of days between periods</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.scroller}>
                    {CYCLE_LENGTHS.map(n => (
                        <TouchableOpacity key={n} style={[s.numChip, cycleLength === n && s.numActive]} onPress={() => setCycleLength(n)}>
                            <Text style={[s.numText, cycleLength === n && s.numActiveText]}>{n}</Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>

                {/* Period length */}
                <Text style={s.sectionTitle}>Period length</Text>
                <Text style={s.hint}>Number of days your period usually lasts</Text>
                <View style={s.periodRow}>
                    {PERIOD_LENGTHS.map(n => (
                        <TouchableOpacity key={n} style={[s.periodChip, periodLength === n && s.periodActive]} onPress={() => setPeriodLength(n)}>
                            <Text style={[s.periodText, periodLength === n && s.periodActiveText]}>{n} days</Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Prediction preview */}
                <View style={s.previewCard}>
                    <Text style={s.previewTitle}>Predicted next period</Text>
                    <Text style={s.previewDate}>{nextPeriod.toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}</Text>
                    <Text style={s.previewSub}>Based on a {cycleLength}-day cycle</Text>
                </View>

                <TouchableOpacity style={s.saveBtn} onPress={handleSave} activeOpacity={0.8}>
                    <Text style={s.saveText}>Save Cycle Data</Text>
                </TouchableOpacity>
            </ScrollView>
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    safe: { flex: 1, backgroundColor: COLORS.background },
    scroll: { flex: 1 },
    content: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.xxl },
    sectionTitle: { fontSize: FONT_SIZES.md, fontWeight: '700', color: COLORS.text, marginTop: SPACING.xl, marginBottom: SPACING.xs },
    hint: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, marginBottom: SPACING.md },
    dateCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surfaceAlt, borderRadius: RADIUS.lg, padding: SPACING.md, borderWidth: 1.5, borderColor: COLORS.border, gap: SPACING.sm },
    dateText: { flex: 1, fontSize: FONT_SIZES.md, fontWeight: '500', color: COLORS.text },
    scroller: { paddingVertical: SPACING.xs },
    numChip: { width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.surfaceAlt, alignItems: 'center', justifyContent: 'center', marginRight: SPACING.sm, borderWidth: 1.5, borderColor: COLORS.borderLight },
    numActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
    numText: { fontSize: FONT_SIZES.md, fontWeight: '600', color: COLORS.text },
    numActiveText: { color: '#FFF' },
    periodRow: { flexDirection: 'row', gap: SPACING.sm },
    periodChip: { flex: 1, paddingVertical: SPACING.md, alignItems: 'center', borderRadius: RADIUS.lg, borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.surfaceAlt },
    periodActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
    periodText: { fontSize: FONT_SIZES.sm, fontWeight: '500', color: COLORS.text },
    periodActiveText: { color: '#FFF' },
    previewCard: { backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.xl, padding: SPACING.lg, marginTop: SPACING.xl },
    previewTitle: { fontSize: FONT_SIZES.sm, fontWeight: '600', color: COLORS.textSecondary },
    previewDate: { fontSize: FONT_SIZES.xxl, fontWeight: '700', color: COLORS.primaryDark, marginTop: SPACING.xs },
    previewSub: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, marginTop: 4 },
    saveBtn: { backgroundColor: COLORS.primary, borderRadius: RADIUS.lg, paddingVertical: SPACING.md + 2, alignItems: 'center', marginTop: SPACING.xl, ...SHADOWS.md },
    saveText: { fontSize: FONT_SIZES.lg, fontWeight: '700', color: '#FFF' },
    savedWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    savedCircle: { width: 70, height: 70, borderRadius: 35, backgroundColor: COLORS.success, alignItems: 'center', justifyContent: 'center' },
    savedTitle: { fontSize: FONT_SIZES.xxl, fontWeight: '700', color: COLORS.text, marginTop: SPACING.lg },
    savedSub: { fontSize: FONT_SIZES.md, color: COLORS.textSecondary, marginTop: SPACING.xs },
});
