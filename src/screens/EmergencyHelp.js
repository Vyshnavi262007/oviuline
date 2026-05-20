import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar, Vibration, Animated, Linking, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Speech from 'expo-speech';
import { useTranslation, getLanguage } from '../services/i18n';
import { saveAlert } from '../services/storage';
import Header from '../components/Header';
import { SOSIcon, PhoneIcon, SMSIcon, HospitalIcon, CheckIcon } from '../components/Icons';
import { COLORS, SPACING, FONT_SIZES, RADIUS, SHADOWS } from '../theme';

// Demo PHC numbers (random for demo purposes)
const DEMO_PHC_NUMBERS = ['+911234567890', '+919876543210', '+919988776655'];
const getDemoPHCNumber = () => DEMO_PHC_NUMBERS[Math.floor(Math.random() * DEMO_PHC_NUMBERS.length)];

export default function EmergencyHelp({ navigation }) {
    const { t } = useTranslation();
    const lang = getLanguage();
    const [triggered, setTriggered] = useState(false);
    const [countdown, setCountdown] = useState(5);
    const [sent, setSent] = useState(false);
    const scaleAnim = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        Animated.loop(Animated.sequence([
            Animated.timing(scaleAnim, { toValue: 1.08, duration: 800, useNativeDriver: true }),
            Animated.timing(scaleAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        ])).start();
    }, []);

    useEffect(() => {
        if (!triggered) return;
        if (countdown <= 0) { triggerSOS(); return; }
        const timer = setTimeout(() => setCountdown(c => c - 1), 1000);
        return () => clearTimeout(timer);
    }, [triggered, countdown]);

    const triggerSOS = async () => {
        Vibration.vibrate([0, 500, 200, 500, 200, 500]);
        const phone = await AsyncStorage.getItem('ovuline_user_phone');
        if (phone) await saveAlert(phone, { type: 'sos', severity: 'critical' });
        setSent(true);

        const reassurance = {
            en: 'Help has been requested. Stay calm. Your ASHA worker has been alerted. Please sit safely and wait for assistance.',
            hi: 'मदद का अनुरोध किया गया है। शांत रहें। आपकी आशा कार्यकर्ता को सूचित कर दिया गया है।',
            ml: 'സഹായം അഭ്യർത്ഥിച്ചു. ശാന്തമായിരിക്കുക. നിങ്ങളുടെ ആശ പ്രവർത്തകയെ അറിയിച്ചിട്ടുണ്ട്.',
            ta: 'உதவி கோரப்பட்டது. அமைதியாக இருங்கள். உங்கள் ஆஷா பணியாளருக்கு அறிவிக்கப்பட்டுள்ளது.',
        };
        Speech.speak(reassurance[lang] || reassurance.en, { language: lang === 'hi' ? 'hi-IN' : lang === 'ml' ? 'ml-IN' : lang === 'ta' ? 'ta-IN' : 'en-IN', rate: 0.85 });
    };

    const cancel = () => { setTriggered(false); setCountdown(5); };

    // === Demo: Call PHC ===
    const handleCallPHC = () => {
        const demoNumber = getDemoPHCNumber();
        Alert.alert(
            t('callPHC') || 'Call Health Centre',
            `${t('demoCallInfo') || 'Demo: Calling Primary Health Centre'}\n\n📞 ${demoNumber}`,
            [
                { text: t('cancel') || 'Cancel', style: 'cancel' },
                { text: t('callNow') || 'Call Now', onPress: () => Linking.openURL(`tel:${demoNumber}`) },
            ]
        );
    };

    // === Demo: Send Emergency SMS ===
    const handleSendSMS = async () => {
        const demoNumber = getDemoPHCNumber();
        const userName = await AsyncStorage.getItem('ovuline_user_name') || 'User';

        const smsMessages = {
            en: `🆘 EMERGENCY — ${userName} needs urgent menstrual health assistance. Please respond immediately. Sent via Ovuline App.`,
            hi: `🆘 आपातकाल — ${userName} को तुरंत मासिक स्वास्थ्य सहायता चाहिए। कृपया तुरंत जवाब दें। ओवुलाइन ऐप से भेजा गया।`,
            ml: `🆘 അടിയന്തരം — ${userName}-ന് അടിയന്തര ആർത്തവ ആരോഗ്യ സഹായം ആവശ്യമാണ്. ദയവായി ഉടൻ പ്രതികരിക്കുക. ഓവുലൈൻ ആപ്പിൽ നിന്ന്.`,
            ta: `🆘 அவசரம் — ${userName}-க்கு அவசர மாதவிடாய் சுகாதார உதவி தேவை. உடனடியாக பதிலளிக்கவும். ஓவுலைன் ஆப்பிலிருந்து.`,
        };
        const message = smsMessages[lang] || smsMessages.en;

        Alert.alert(
            t('sendSMS') || 'Send Support SMS',
            `${t('demoSMSInfo') || 'Demo: Sending emergency SMS to PHC'}\n\n📱 ${demoNumber}\n\n💬 "${message.substring(0, 80)}..."`,
            [
                { text: t('cancel') || 'Cancel', style: 'cancel' },
                {
                    text: t('sendNow') || 'Send Now',
                    onPress: () => {
                        Linking.openURL(`sms:${demoNumber}?body=${encodeURIComponent(message)}`);
                        Alert.alert('✅', t('smsSent') || 'Emergency SMS opened in messaging app');
                    }
                },
            ]
        );
    };

    const emergencySteps = [
        t('step1') || 'Stay calm and sit down safely',
        t('step2') || 'Call your nearest health centre',
        t('step3') || 'Keep warm and hydrated',
        t('step4') || 'Note your symptoms clearly',
        t('step5') || 'Wait for medical help to arrive',
    ];

    return (
        <SafeAreaView style={s.safe}>
            <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
            <Header title={t('emergencyHelp')} onBack={() => navigation.goBack()} />

            <View style={s.container}>
                {!triggered && !sent && (
                    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                        <TouchableOpacity style={s.sosCircle} onPress={() => setTriggered(true)} activeOpacity={0.8}>
                            <SOSIcon size={32} color="#FFF" />
                            <Text style={s.sosText}>SOS</Text>
                            <Text style={s.sosSub}>{t('pressForEmergency') || 'Press for emergency'}</Text>
                        </TouchableOpacity>
                    </Animated.View>
                )}

                {triggered && !sent && (
                    <View style={s.countdownWrap}>
                        <Text style={s.countdownNum}>{countdown}</Text>
                        <Text style={s.countdownLabel}>{t('sendingIn') || 'Sending alert in...'}</Text>
                        <TouchableOpacity style={s.cancelBtn} onPress={cancel}><Text style={s.cancelText}>{t('cancel') || 'Cancel'}</Text></TouchableOpacity>
                    </View>
                )}

                {sent && (
                    <View style={s.sentWrap}>
                        <View style={s.sentCircle}><CheckIcon size={36} /></View>
                        <Text style={s.sentTitle}>{t('alertSent') || 'Alert Sent'}</Text>
                        <Text style={s.sentSub}>{t('ashaAlerted') || 'Your ASHA worker has been notified'}</Text>
                    </View>
                )}

                <View style={s.actions}>
                    <TouchableOpacity style={s.actionCard} onPress={handleCallPHC}><PhoneIcon size={22} /><Text style={s.actionLabel}>{t('callPHC') || 'Call Health Centre'}</Text></TouchableOpacity>
                    <TouchableOpacity style={s.actionCard} onPress={handleSendSMS}><SMSIcon size={22} /><Text style={s.actionLabel}>{t('sendSMS') || 'Send Support SMS'}</Text></TouchableOpacity>
                </View>

                <View style={s.stepsCard}>
                    <Text style={s.stepsTitle}>{t('urgentCareSteps') || 'Urgent Care Steps'}</Text>
                    {emergencySteps.map((step, i) => (
                        <View key={i} style={s.stepRow}>
                            <View style={s.stepNum}><Text style={s.stepNumText}>{i + 1}</Text></View>
                            <Text style={s.stepText}>{step}</Text>
                        </View>
                    ))}
                </View>
            </View>
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    safe: { flex: 1, backgroundColor: COLORS.background },
    container: { flex: 1, alignItems: 'center', paddingHorizontal: SPACING.lg, paddingTop: SPACING.xl },
    sosCircle: { width: 180, height: 180, borderRadius: 90, backgroundColor: COLORS.danger, alignItems: 'center', justifyContent: 'center', ...SHADOWS.lg },
    sosText: { fontSize: 32, fontWeight: '800', color: '#FFF', marginTop: SPACING.xs },
    sosSub: { fontSize: FONT_SIZES.xs, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
    countdownWrap: { alignItems: 'center' },
    countdownNum: { fontSize: 72, fontWeight: '800', color: COLORS.danger },
    countdownLabel: { fontSize: FONT_SIZES.md, color: COLORS.textSecondary, marginTop: SPACING.sm },
    cancelBtn: { marginTop: SPACING.lg, paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md, backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.border },
    cancelText: { fontSize: FONT_SIZES.md, fontWeight: '600', color: COLORS.text },
    sentWrap: { alignItems: 'center' },
    sentCircle: { width: 70, height: 70, borderRadius: 35, backgroundColor: COLORS.success, alignItems: 'center', justifyContent: 'center' },
    sentTitle: { fontSize: FONT_SIZES.xxl, fontWeight: '700', color: COLORS.success, marginTop: SPACING.md },
    sentSub: { fontSize: FONT_SIZES.md, color: COLORS.textSecondary, marginTop: SPACING.xs },
    actions: { flexDirection: 'row', width: '100%', marginTop: SPACING.xl },
    actionCard: { flex: 1, backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.md, alignItems: 'center', marginHorizontal: 4, borderWidth: 1, borderColor: COLORS.borderLight, ...SHADOWS.sm },
    actionLabel: { fontSize: FONT_SIZES.sm, fontWeight: '500', color: COLORS.text, marginTop: SPACING.xs, textAlign: 'center' },
    stepsCard: { width: '100%', backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.lg, marginTop: SPACING.lg, borderWidth: 1, borderColor: COLORS.borderLight },
    stepsTitle: { fontSize: FONT_SIZES.md, fontWeight: '700', color: COLORS.text, marginBottom: SPACING.md },
    stepRow: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm },
    stepNum: { width: 26, height: 26, borderRadius: 13, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', marginRight: SPACING.sm },
    stepNumText: { fontSize: FONT_SIZES.xs, fontWeight: '700', color: '#FFF' },
    stepText: { fontSize: FONT_SIZES.sm, color: COLORS.text, flex: 1 },
});
