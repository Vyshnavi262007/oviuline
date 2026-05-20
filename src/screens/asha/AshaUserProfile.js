import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar, ScrollView, TextInput, Linking, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from '../../services/i18n';
import { updateMockUserRisk } from '../../services/api';
import RiskBadge from '../../components/RiskBadge';
import Header from '../../components/Header';
import { COLORS, SPACING, FONT_SIZES, RADIUS, SHADOWS } from '../../theme';

const STATUS_OPTIONS = ['new', 'accepted', 'contacted', 'visited', 'escalated', 'resolved'];

export default function AshaUserProfile({ navigation, route }) {
    const { t } = useTranslation();
    const { user } = route.params || {};
    const [status, setStatus] = useState(user?.status || 'pending');
    const [riskLevel, setRiskLevel] = useState(user?.riskLevel || 'low');
    const [note, setNote] = useState('');
    const [notes, setNotes] = useState([]);

    if (!user) return null;

    const addNote = () => {
        if (!note.trim()) return;
        setNotes(prev => [{ text: note.trim(), time: new Date().toLocaleString() }, ...prev]);
        setNote('');
    };

    return (
        <SafeAreaView style={s.safe}>
            <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
            <Header title={user.name} onBack={() => navigation.goBack()} />
            <ScrollView style={s.scroll} contentContainerStyle={s.content}>
                {/* Profile Summary */}
                <View style={s.profileCard}>
                    <View style={s.avatarRow}>
                        <View style={s.avatar}><Text style={s.avatarText}>{user.name[0]}</Text></View>
                        <View style={s.profileInfo}>
                            <Text style={s.userName}>{user.name}</Text>
                            <Text style={s.userMeta}>{t('age')}: {user.age} | {user.region}</Text>
                        </View>
                        <RiskBadge level={riskLevel} />
                    </View>
                </View>

                {/* Symptoms */}
                <Text style={s.sectionTitle}>{t('symptomsDetected')}</Text>
                <View style={s.tagRow}>
                    {user.lastSymptoms?.map((sym, i) => (
                        <View key={i} style={s.tag}><Text style={s.tagText}>{t(sym)}</Text></View>
                    ))}
                </View>

                {/* Status */}
                <Text style={s.sectionTitle}>{t('status')}</Text>
                <View style={s.statusRow}>
                    {STATUS_OPTIONS.map((opt) => (
                        <TouchableOpacity key={opt} style={[s.statusBtn, status === opt && s.statusActive]} onPress={() => setStatus(opt)}>
                            <Text style={[s.statusText, status === opt && s.statusTextActive]}>{opt}</Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Triage Level Override */}
                <Text style={s.sectionTitle}>Consultation Triage Level</Text>
                <View style={s.statusRow}>
                    {['low', 'medium', 'high'].map((level) => {
                        const bgColors = { low: COLORS.successBg, medium: COLORS.warningBg, high: COLORS.dangerBg };
                        const textColors = { low: COLORS.success, medium: COLORS.warningDark, high: COLORS.danger };
                        const isActive = riskLevel === level;
                        return (
                            <TouchableOpacity key={level}
                                style={[s.statusBtn, isActive && { backgroundColor: bgColors[level], borderColor: textColors[level] }]}
                                onPress={() => {
                                    setRiskLevel(level);
                                    updateMockUserRisk(user.phone, level); // Save to in-memory store so Dashboard auto-updates
                                    Alert.alert('Triage Updated', `Risk level manually changed to ${level.toUpperCase()}`);
                                }}>
                                <Text style={[s.statusText, isActive && { color: textColors[level], fontWeight: '700' }]}>{level.toUpperCase()}</Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                {/* Actions */}
                <Text style={s.sectionTitle}>Actions</Text>
                <View style={s.actionRow}>
                    <TouchableOpacity style={s.actionBtn} onPress={() => Linking.openURL(`tel:${user.phone}`)}>
                        <Text style={s.actionIcon}>📞</Text>
                        <Text style={s.actionText}>Call</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={s.actionBtn} onPress={() => Linking.openURL(`sms:${user.phone}`)}>
                        <Text style={s.actionIcon}>💬</Text>
                        <Text style={s.actionText}>SMS</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[s.actionBtn, { borderColor: COLORS.danger }]} onPress={() => { setStatus('escalated'); Alert.alert('Escalated', 'Case escalated to health center'); }}>
                        <Text style={s.actionIcon}>🏥</Text>
                        <Text style={[s.actionText, { color: COLORS.danger }]}>Escalate</Text>
                    </TouchableOpacity>
                </View>

                {/* Call Logs */}
                {user.callLogs?.length > 0 && (
                    <>
                        <Text style={s.sectionTitle}>Call History</Text>
                        {user.callLogs.map((log, i) => (
                            <View key={i} style={s.logCard}>
                                <View style={s.logRow}><Text style={s.logLabel}>{t('callDuration')}</Text><Text style={s.logValue}>{log.duration}</Text></View>
                                <Text style={s.logSummary}>{log.summary}</Text>
                                <Text style={s.logTime}>{new Date(log.timestamp).toLocaleString()}</Text>
                            </View>
                        ))}
                    </>
                )}

                {/* Notes */}
                <Text style={s.sectionTitle}>{t('addNote')}</Text>
                <View style={s.noteInput}>
                    <TextInput style={s.noteField} placeholder={t('notesPlaceholder')} placeholderTextColor={COLORS.textTertiary} value={note} onChangeText={setNote} multiline />
                    <TouchableOpacity style={s.noteBtn} onPress={addNote}><Text style={s.noteBtnText}>{t('save')}</Text></TouchableOpacity>
                </View>
                {notes.map((n, i) => (
                    <View key={i} style={s.noteCard}><Text style={s.noteText}>{n.text}</Text><Text style={s.noteTime}>{n.time}</Text></View>
                ))}
            </ScrollView>
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    safe: { flex: 1, backgroundColor: COLORS.background },
    scroll: { flex: 1 },
    content: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.md, paddingBottom: SPACING.xxl },
    profileCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.xl, padding: SPACING.lg, ...SHADOWS.md },
    avatarRow: { flexDirection: 'row', alignItems: 'center' },
    avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: COLORS.accentLight, alignItems: 'center', justifyContent: 'center', marginRight: SPACING.md },
    avatarText: { fontSize: FONT_SIZES.xl, fontWeight: '700', color: COLORS.accentDark },
    profileInfo: { flex: 1 },
    userName: { fontSize: FONT_SIZES.lg, fontWeight: '700', color: COLORS.text },
    userMeta: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary },
    sectionTitle: { fontSize: FONT_SIZES.md, fontWeight: '700', color: COLORS.text, marginTop: SPACING.lg, marginBottom: SPACING.sm },
    tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.xs },
    tag: { backgroundColor: COLORS.warningBg, paddingHorizontal: SPACING.sm + 2, paddingVertical: SPACING.xs, borderRadius: RADIUS.full },
    tagText: { fontSize: FONT_SIZES.sm, color: COLORS.warning, fontWeight: '600' },
    statusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.xs },
    statusBtn: { paddingHorizontal: SPACING.sm + 2, paddingVertical: SPACING.xs + 2, borderRadius: RADIUS.full, backgroundColor: COLORS.surfaceAlt, borderWidth: 1, borderColor: COLORS.border },
    statusActive: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
    statusText: { fontSize: FONT_SIZES.xs, fontWeight: '600', color: COLORS.textSecondary, textTransform: 'capitalize' },
    statusTextActive: { color: COLORS.textInverse },
    actionRow: { flexDirection: 'row', gap: SPACING.sm },
    actionBtn: { flex: 1, backgroundColor: COLORS.surface, borderRadius: RADIUS.md, padding: SPACING.md, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
    actionIcon: { fontSize: 24, marginBottom: SPACING.xs },
    actionText: { fontSize: FONT_SIZES.sm, fontWeight: '600', color: COLORS.text },
    logCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.md, padding: SPACING.md, marginBottom: SPACING.sm, borderWidth: 1, borderColor: COLORS.borderLight },
    logRow: { flexDirection: 'row', justifyContent: 'space-between' },
    logLabel: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary },
    logValue: { fontSize: FONT_SIZES.sm, fontWeight: '700', color: COLORS.text },
    logSummary: { fontSize: FONT_SIZES.sm, color: COLORS.text, marginTop: SPACING.xs },
    logTime: { fontSize: FONT_SIZES.xs, color: COLORS.textTertiary, marginTop: SPACING.xs },
    noteInput: { flexDirection: 'row', gap: SPACING.sm },
    noteField: { flex: 1, backgroundColor: COLORS.surface, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, fontSize: FONT_SIZES.md, color: COLORS.text, borderWidth: 1, borderColor: COLORS.border, minHeight: 44 },
    noteBtn: { backgroundColor: COLORS.accent, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, justifyContent: 'center' },
    noteBtnText: { color: COLORS.textInverse, fontWeight: '700' },
    noteCard: { backgroundColor: COLORS.surfaceAlt, borderRadius: RADIUS.md, padding: SPACING.md, marginTop: SPACING.sm },
    noteText: { fontSize: FONT_SIZES.md, color: COLORS.text },
    noteTime: { fontSize: FONT_SIZES.xs, color: COLORS.textTertiary, marginTop: SPACING.xs },
});
