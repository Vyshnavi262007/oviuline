import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar, ScrollView, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from '../services/i18n';
import { getCycleData, getCycleInsights, getAllDailyLogs, saveDailyLog } from '../services/storage';
import { CalendarIcon, ClipboardIcon, SOSIcon, HeartIcon, LeafIcon, MicIcon, HomeIcon, SettingsIcon, BookIcon } from '../components/Icons';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZES, RADIUS, SHADOWS } from '../theme';

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const FLOW_OPTIONS = [
    { key: 'light', label: 'Light', color: COLORS.flowLight },
    { key: 'medium', label: 'Medium', color: COLORS.flowMedium },
    { key: 'heavy', label: 'Heavy', color: COLORS.flowHeavy },
];
const SYMPTOM_OPTIONS = ['cramps', 'headache', 'fatigue', 'dizziness', 'backPain'];
const CONDITION_OPTIONS = [
    { key: 'normal', label: 'Normal' },
    { key: 'lowEnergy', label: 'Low energy' },
    { key: 'severe', label: 'Severe discomfort' },
];

function toDateKey(y, m, d) {
    return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function computeCycleDays(cycleData) {
    if (!cycleData?.lastPeriodDate) return { periodDays: new Set(), predictedDays: new Set(), fertileDays: new Set(), ovDay: null };
    const start = new Date(cycleData.lastPeriodDate);
    const cLen = cycleData.cycleLength || 28;
    const pLen = cycleData.periodLength || 5;
    const periodDays = new Set();
    const predictedDays = new Set();
    const fertileDays = new Set();

    // Current period
    for (let i = 0; i < pLen; i++) { const d = new Date(start); d.setDate(d.getDate() + i); periodDays.add(d.toDateString()); }
    // Predicted next period
    const nextStart = new Date(start); nextStart.setDate(nextStart.getDate() + cLen);
    for (let i = 0; i < pLen; i++) { const d = new Date(nextStart); d.setDate(d.getDate() + i); predictedDays.add(d.toDateString()); }
    // Fertile window
    const ovDay = new Date(start); ovDay.setDate(ovDay.getDate() + cLen - 14);
    for (let i = -3; i <= 1; i++) { const d = new Date(ovDay); d.setDate(d.getDate() + i); fertileDays.add(d.toDateString()); }

    return { periodDays, predictedDays, fertileDays, ovDay: ovDay.toDateString() };
}

export default function Dashboard({ navigation }) {
    const { t } = useTranslation();
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [cycleData, setCycleData] = useState(null);
    const [insights, setInsights] = useState(null);
    const [dailyLogs, setDailyLogs] = useState({});
    const [selectedDate, setSelectedDate] = useState(null);
    const [showLog, setShowLog] = useState(false);
    const [logFlow, setLogFlow] = useState(null);
    const [logSymptoms, setLogSymptoms] = useState([]);
    const [logCondition, setLogCondition] = useState('normal');
    const [logSpotting, setLogSpotting] = useState(false);

    useFocusEffect(useCallback(() => { loadData(); }, []));

    const loadData = async () => {
        const n = await AsyncStorage.getItem('ovuline_user_name');
        const p = await AsyncStorage.getItem('ovuline_user_phone');
        setName(n || 'User'); setPhone(p || '');
        if (p) {
            const c = await getCycleData(p); if (c) setCycleData(c);
            const i = await getCycleInsights(p); setInsights(i);
            const logs = await getAllDailyLogs(p); setDailyLogs(logs);
        }
    };

    const openDayLog = (dateKey) => {
        setSelectedDate(dateKey);
        const existing = dailyLogs[dateKey];
        setLogFlow(existing?.flow || null);
        setLogSymptoms(existing?.symptoms || []);
        setLogCondition(existing?.condition || 'normal');
        setLogSpotting(existing?.spotting || false);
        setShowLog(true);
    };

    const saveLog = async () => {
        if (!phone || !selectedDate) return;
        await saveDailyLog(phone, selectedDate, { flow: logFlow, symptoms: logSymptoms, condition: logCondition, spotting: logSpotting, cramps: logSymptoms.includes('cramps') });
        setShowLog(false);
        loadData();
    };

    const toggleSymptom = (s) => setLogSymptoms(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);

    // Calendar
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const { periodDays, predictedDays, fertileDays } = computeCycleDays(cycleData);

    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);

    const features = [
        { key: 'trackCycle', icon: <CalendarIcon size={22} color={COLORS.primary} />, screen: 'TrackCycle', bg: COLORS.primaryLight },
        { key: 'logSymptoms', icon: <ClipboardIcon size={22} color={COLORS.primaryDark} />, screen: 'LogSymptoms', bg: '#FFF0ED' },
        { key: 'careComfort', icon: <HeartIcon size={22} color={COLORS.primary} />, screen: 'CareComfort', bg: COLORS.primaryLight },
        { key: 'wellness', icon: <LeafIcon size={22} color={COLORS.accent} />, screen: 'Wellness', bg: COLORS.accentLight },
        { key: 'howToUse', icon: <BookIcon size={22} color={COLORS.primary} />, screen: 'HowToGuide', bg: COLORS.primaryLight },
        { key: 'analytics', icon: <Ionicons name="stats-chart" size={22} color={COLORS.text} />, screen: 'Analytics', bg: '#F0F0F0' },
    ];

    return (
        <SafeAreaView style={s.safe}>
            <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
            <ScrollView style={s.scroll} showsVerticalScrollIndicator={false}>
                {/* Header */}
                <View style={s.header}>
                    <View><Text style={s.greeting}>{t('hello')}, {name}</Text></View>
                    <TouchableOpacity style={s.profileBtn} onPress={() => navigation.navigate('Profile')}>
                        <SettingsIcon size={24} color={COLORS.text} />
                    </TouchableOpacity>
                </View>

                {/* Cycle Insight Card */}
                {insights?.hasData && (
                    <View style={s.insightCard}>
                        {insights.isOnPeriod ? (
                            <>
                                <Text style={s.insightMain}>Day {insights.currentDay} of your period</Text>
                                <Text style={s.insightSub}>Take care of yourself. Stay hydrated.</Text>
                            </>
                        ) : insights.daysUntilNext <= 3 ? (
                            <>
                                <Text style={s.insightMain}>Your period is expected in {insights.daysUntilNext} {insights.daysUntilNext === 1 ? 'day' : 'days'}</Text>
                                <Text style={s.insightSub}>Keep your supplies ready.</Text>
                            </>
                        ) : insights.isDelayed ? (
                            <>
                                <Text style={[s.insightMain, { color: COLORS.riskMedium }]}>Your period appears delayed</Text>
                                <Text style={s.insightSub}>Consider monitoring your symptoms.</Text>
                            </>
                        ) : (
                            <>
                                <Text style={s.insightMain}>Day {insights.currentDay || '—'} of cycle</Text>
                                <Text style={s.insightSub}>Next period expected in {insights.daysUntilNext} days</Text>
                            </>
                        )}
                        {insights.isIrregular && <Text style={s.insightFlag}>Your cycle length may be irregular. Consider tracking for a few months.</Text>}
                        {insights.isHeavierThanUsual && <Text style={s.insightFlag}>Flow appears heavier than usual this cycle.</Text>}
                    </View>
                )}

                {!insights?.hasData && (
                    <TouchableOpacity style={s.insightCard} onPress={() => navigation.navigate('TrackCycle')}>
                        <Text style={s.insightMain}>Start tracking your cycle</Text>
                        <Text style={s.insightSub}>Tap to set your last period date</Text>
                    </TouchableOpacity>
                )}

                {/* Calendar */}
                <View style={s.calCard}>
                    <Text style={s.calTitle}>{MONTH_NAMES[month]} {year}</Text>
                    <View style={s.dayRow}>{DAY_LABELS.map((d, i) => <Text key={i} style={s.dayLabel}>{d}</Text>)}</View>
                    <View style={s.grid}>
                        {cells.map((day, i) => {
                            if (!day) return <View key={i} style={s.emptyCell} />;
                            const dateStr = new Date(year, month, day).toDateString();
                            const dateKey = toDateKey(year, month, day);
                            const isToday = day === today.getDate();
                            const isPeriod = periodDays.has(dateStr);
                            const isPredicted = predictedDays.has(dateStr);
                            const isFertile = fertileDays.has(dateStr);
                            const hasLog = dailyLogs[dateKey];
                            const loggedFlow = hasLog?.flow;
                            return (
                                <TouchableOpacity key={i} style={[s.cell, isToday && s.todayCell, isPeriod && s.periodCell, isPredicted && !isPeriod && s.predictedCell, isFertile && !isPeriod && !isPredicted && s.fertileCell]}
                                    onPress={() => openDayLog(dateKey)} activeOpacity={0.6}>
                                    <Text style={[s.dayNum, isToday && s.todayNum, isPeriod && s.periodNum]}>{day}</Text>
                                    {loggedFlow && <View style={[s.flowDot, { backgroundColor: loggedFlow === 'heavy' ? COLORS.flowHeavy : loggedFlow === 'medium' ? COLORS.flowMedium : COLORS.flowLight }]} />}
                                    {hasLog?.spotting && !loggedFlow && <View style={[s.flowDot, { backgroundColor: COLORS.riskMedium }]} />}
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                    <View style={s.legend}>
                        <View style={s.legendItem}><View style={[s.legendDot, { backgroundColor: COLORS.primary }]} /><Text style={s.legendText}>Period</Text></View>
                        <View style={s.legendItem}><View style={[s.legendDot, { backgroundColor: COLORS.predicted, borderWidth: 1, borderColor: COLORS.primaryMuted }]} /><Text style={s.legendText}>Predicted</Text></View>
                        <View style={s.legendItem}><View style={[s.legendDot, { backgroundColor: COLORS.fertile }]} /><Text style={s.legendText}>Fertile</Text></View>
                    </View>
                </View>


                {/* Talk to Assistant */}
                <TouchableOpacity style={s.aiBtn} activeOpacity={0.8} onPress={() => navigation.navigate('VoiceAssistant')}>
                    <Ionicons name="mic" size={20} color={COLORS.primary} />
                    <Text style={s.aiBtnText}>{t('talkToAssistant')}</Text>
                </TouchableOpacity>

                {/* Features */}
                <View style={s.featureGrid}>
                    {features.map((f) => (
                        <TouchableOpacity key={f.key} style={s.featureCard} activeOpacity={0.7} onPress={() => navigation.navigate(f.screen)}>
                            <View style={[s.featureIcon, { backgroundColor: f.bg }]}>{f.icon}</View>
                            <Text style={s.featureLabel}>{t(f.key)}</Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <View style={{ height: 100 }} />
            </ScrollView>

            {/* Bottom Nav */}
            <View style={s.nav}>
                <TouchableOpacity style={s.navItem}><HomeIcon size={20} color={COLORS.primary} /><Text style={[s.navLabel, { color: COLORS.primary }]}>Home</Text></TouchableOpacity>
                <TouchableOpacity style={s.navItem} onPress={() => navigation.navigate('TrackCycle')}><CalendarIcon size={20} color={COLORS.textTertiary} /><Text style={s.navLabel}>Track</Text></TouchableOpacity>
                <TouchableOpacity style={s.sosCircle} onPress={() => navigation.navigate('Emergency')}><SOSIcon size={20} color="#FFF" /></TouchableOpacity>
                <TouchableOpacity style={s.navItem} onPress={() => navigation.navigate('Wellness')}><LeafIcon size={20} color={COLORS.textTertiary} /><Text style={s.navLabel}>Wellness</Text></TouchableOpacity>
                <TouchableOpacity style={s.navItem} onPress={() => navigation.navigate('Profile')}><SettingsIcon size={20} color={COLORS.textTertiary} /><Text style={s.navLabel}>Profile</Text></TouchableOpacity>
            </View>

            {/* Daily Log Modal */}
            <Modal visible={showLog} transparent animationType="slide">
                <View style={m.overlay}>
                    <View style={m.sheet}>
                        <View style={m.handle} />
                        <Text style={m.title}>{selectedDate}</Text>

                        <Text style={m.label}>Flow</Text>
                        <View style={m.row}>
                            {FLOW_OPTIONS.map(f => (
                                <TouchableOpacity key={f.key} style={[m.chip, logFlow === f.key && { backgroundColor: f.color, borderColor: f.color }]} onPress={() => setLogFlow(logFlow === f.key ? null : f.key)}>
                                    <Text style={[m.chipText, logFlow === f.key && { color: f.key === 'light' ? COLORS.text : '#FFF' }]}>{f.label}</Text>
                                </TouchableOpacity>
                            ))}
                            <TouchableOpacity style={[m.chip, logSpotting && { backgroundColor: COLORS.riskMedium + '20', borderColor: COLORS.riskMedium }]} onPress={() => setLogSpotting(!logSpotting)}>
                                <Text style={[m.chipText, logSpotting && { color: COLORS.riskMedium }]}>Spotting</Text>
                            </TouchableOpacity>
                        </View>

                        <Text style={m.label}>Symptoms</Text>
                        <View style={m.row}>
                            {SYMPTOM_OPTIONS.map(s => (
                                <TouchableOpacity key={s} style={[m.chip, logSymptoms.includes(s) && { backgroundColor: COLORS.primaryLight, borderColor: COLORS.primary }]} onPress={() => toggleSymptom(s)}>
                                    <Text style={[m.chipText, logSymptoms.includes(s) && { color: COLORS.primaryDark }]}>{s.replace(/([A-Z])/g, ' $1').trim()}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        <Text style={m.label}>How do you feel?</Text>
                        <View style={m.row}>
                            {CONDITION_OPTIONS.map(c => (
                                <TouchableOpacity key={c.key} style={[m.chip, logCondition === c.key && { backgroundColor: COLORS.primaryLight, borderColor: COLORS.primary }]} onPress={() => setLogCondition(c.key)}>
                                    <Text style={[m.chipText, logCondition === c.key && { color: COLORS.primaryDark }]}>{c.label}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        <View style={m.actions}>
                            <TouchableOpacity style={m.cancelBtn} onPress={() => setShowLog(false)}><Text style={m.cancelText}>Cancel</Text></TouchableOpacity>
                            <TouchableOpacity style={m.saveBtn} onPress={saveLog}><Text style={m.saveText}>Save</Text></TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    safe: { flex: 1, backgroundColor: COLORS.background },
    scroll: { flex: 1 },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: SPACING.lg, paddingTop: SPACING.lg, paddingBottom: SPACING.sm },
    greeting: { fontSize: FONT_SIZES.xxl, fontWeight: '700', color: COLORS.text },
    profileBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
    insightCard: { marginHorizontal: SPACING.lg, backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.xl, padding: SPACING.lg, marginBottom: SPACING.md },
    insightMain: { fontSize: FONT_SIZES.lg, fontWeight: '600', color: COLORS.text },
    insightSub: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, marginTop: 4 },
    insightFlag: { fontSize: FONT_SIZES.xs, color: COLORS.riskMedium, marginTop: SPACING.sm, fontWeight: '500' },
    calCard: { marginHorizontal: SPACING.lg, backgroundColor: COLORS.surface, borderRadius: RADIUS.xl, padding: SPACING.md, ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.borderLight, marginBottom: SPACING.md },
    calTitle: { fontSize: FONT_SIZES.lg, fontWeight: '700', color: COLORS.text, textAlign: 'center', marginBottom: SPACING.sm },
    dayRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: SPACING.xs },
    dayLabel: { fontSize: FONT_SIZES.xs, fontWeight: '600', color: COLORS.textTertiary, width: '14.28%', textAlign: 'center' },
    grid: { flexDirection: 'row', flexWrap: 'wrap' },
    emptyCell: { width: '14.28%', height: 44 },
    cell: { width: '14.28%', height: 44, alignItems: 'center', justifyContent: 'center' },
    todayCell: { borderWidth: 2, borderColor: COLORS.primary, borderRadius: 22 },
    periodCell: { backgroundColor: COLORS.primaryMuted, borderRadius: 22 },
    predictedCell: { backgroundColor: COLORS.predicted, borderRadius: 22 },
    fertileCell: { backgroundColor: COLORS.fertile, borderRadius: 22 },
    dayNum: { fontSize: FONT_SIZES.sm, color: COLORS.text },
    todayNum: { fontWeight: '700', color: COLORS.primary },
    periodNum: { fontWeight: '700', color: COLORS.primaryDark },
    flowDot: { width: 5, height: 5, borderRadius: 3, marginTop: 1 },
    legend: { flexDirection: 'row', justifyContent: 'center', marginTop: SPACING.sm, gap: SPACING.md },
    legendItem: { flexDirection: 'row', alignItems: 'center' },
    legendDot: { width: 10, height: 10, borderRadius: 5, marginRight: 4 },
    legendText: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary },
    aiBtn: { flexDirection: 'row', backgroundColor: COLORS.primary, borderRadius: RADIUS.lg, paddingVertical: SPACING.md, paddingHorizontal: SPACING.lg, alignItems: 'center', justifyContent: 'center', marginHorizontal: SPACING.lg, marginBottom: SPACING.lg, ...SHADOWS.md },
    aiBtnText: { fontSize: FONT_SIZES.md, fontWeight: '600', color: '#FFF', marginLeft: SPACING.sm },
    featureGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: SPACING.lg - 4 },
    featureCard: { width: '48%', backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.md, margin: '1%', ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.borderLight },
    featureIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.sm },
    featureLabel: { fontSize: FONT_SIZES.sm, fontWeight: '600', color: COLORS.text },
    nav: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', backgroundColor: COLORS.surface, borderTopWidth: 1, borderTopColor: COLORS.borderLight, paddingBottom: 20, paddingTop: SPACING.sm, alignItems: 'center', justifyContent: 'space-around' },
    navItem: { alignItems: 'center' },
    navLabel: { fontSize: 10, color: COLORS.textTertiary, marginTop: 2 },
    sosCircle: { width: 46, height: 46, borderRadius: 23, backgroundColor: COLORS.danger, alignItems: 'center', justifyContent: 'center', marginTop: -16, ...SHADOWS.md },
});

const m = StyleSheet.create({
    overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.3)' },
    sheet: { backgroundColor: COLORS.surface, borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl, padding: SPACING.lg, paddingBottom: SPACING.xxl },
    handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: COLORS.border, alignSelf: 'center', marginBottom: SPACING.md },
    title: { fontSize: FONT_SIZES.lg, fontWeight: '700', color: COLORS.text, marginBottom: SPACING.lg },
    label: { fontSize: FONT_SIZES.sm, fontWeight: '600', color: COLORS.textSecondary, marginBottom: SPACING.sm, marginTop: SPACING.md },
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
    chip: { paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.full, borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.surfaceAlt },
    chipText: { fontSize: FONT_SIZES.sm, fontWeight: '500', color: COLORS.text },
    actions: { flexDirection: 'row', marginTop: SPACING.xl, gap: SPACING.sm },
    cancelBtn: { flex: 1, paddingVertical: SPACING.md, alignItems: 'center', borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.border },
    cancelText: { fontSize: FONT_SIZES.md, fontWeight: '600', color: COLORS.textSecondary },
    saveBtn: { flex: 2, paddingVertical: SPACING.md, alignItems: 'center', borderRadius: RADIUS.lg, backgroundColor: COLORS.primary },
    saveText: { fontSize: FONT_SIZES.md, fontWeight: '600', color: '#FFF' },
});
