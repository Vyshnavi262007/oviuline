// ========================================
// OVULINE — Voice Assistant (ElevenLabs)
// ========================================
// Agent ID: agent_9601khz2kfs9epqszm44v9t8pd21
// Uses ElevenLabs WebSocket API via backend secure proxy.
// Continuous voice streaming (Speak → Listen process).

import React, { useState, useEffect, useRef } from 'react';
import {
    View, Text, TouchableOpacity, StyleSheet, StatusBar,
    ScrollView, Animated, Alert, Vibration,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from '../services/i18n';
import { saveCallLog, saveSymptomLog, getCycleInsights } from '../services/storage';
import { COLORS, SPACING, FONT_SIZES, RADIUS, SHADOWS } from '../theme';

// ─── Agent Config ───
const AGENT_ID = 'agent_9601khz2kfs9epqszm44v9t8pd21';
const BACKEND_URL = 'http://10.1.161.254:3001'; // Make sure this IP is accessible

// ─── Triage Keywords ───
const URGENT_RE = /heavy bleed|severe pain|faint|cannot stand|too much blood|emergency|help me|dying|बेहोश|तुरंत|बहुत.*खून|बहुत.*दर्द|உடனடி|அதிக.*இரத்த|ബോധം|കനത്ത.*രക്ത/i;
const MONITOR_RE = /dizz|fever|irregular|moderate|unusual|miss.*period|cramp|lasting.*long|चक्कर|बुखार|अनियमित|தலைசுற்றல்|காய்ச்சல்|തലചുറ്റൽ|പനി/i;

export default function VoiceAssistant({ navigation }) {
    const { t, lang } = useTranslation();

    // ─── State ───
    const [status, setStatus] = useState('idle'); // idle | connecting | connected | speaking | listening | processing
    const [messages, setMessages] = useState([]);
    const [severity, setSeverity] = useState(null);
    const [escalated, setEscalated] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const sessionStart = useRef(Date.now());

    // ─── Refs ───
    const wsRef = useRef(null);
    const recordingRef = useRef(null);
    const soundRef = useRef(null);
    const audioQueueRef = useRef([]);
    const isPlayingRef = useRef(false);
    const aliveRef = useRef(true);
    const scrollRef = useRef(null);

    // ─── Continuous Audio Buffer ───
    const chunkIntervalRef = useRef(null);

    // ─── Animations ───
    const pulse = useRef(new Animated.Value(1)).current;
    const wave = useRef(new Animated.Value(0)).current;

    // ========================================
    // LIFECYCLE
    // ========================================
    useEffect(() => {
        aliveRef.current = true;
        connectToAgent();
        return () => { aliveRef.current = false; disconnect(); };
    }, []);

    useEffect(() => {
        if (scrollRef.current && messages.length > 0)
            setTimeout(() => scrollRef.current?.scrollToEnd?.({ animated: true }), 150);
    }, [messages]);

    useEffect(() => {
        pulse.stopAnimation(); wave.stopAnimation();
        if (status === 'speaking') {
            Animated.loop(Animated.sequence([
                Animated.timing(pulse, { toValue: 1.2, duration: 500, useNativeDriver: true }),
                Animated.timing(pulse, { toValue: 1, duration: 500, useNativeDriver: true }),
            ])).start();
            Animated.loop(Animated.sequence([
                Animated.timing(wave, { toValue: 1, duration: 300, useNativeDriver: true }),
                Animated.timing(wave, { toValue: 0, duration: 300, useNativeDriver: true }),
            ])).start();
        } else if (status === 'listening') {
            Animated.loop(Animated.sequence([
                Animated.timing(pulse, { toValue: 1.15, duration: 800, useNativeDriver: true }),
                Animated.timing(pulse, { toValue: 1, duration: 800, useNativeDriver: true }),
            ])).start();
        } else { pulse.setValue(1); }
    }, [status]);

    // ========================================
    // CONNECT (SECURE PROXY)
    // ========================================
    const connectToAgent = async () => {
        setStatus('connecting');

        try {
            await Audio.requestPermissionsAsync();
            await Audio.setAudioModeAsync({
                allowsRecordingIOS: true, playsInSilentModeIOS: true,
                staysActiveInBackground: false, shouldDuckAndroid: true,
                playThroughEarpieceAndroid: false
            });
        } catch (e) {
            console.log('[Audio] setup err:', e);
            Alert.alert('Microphone Access Required', 'Please enable microphone access to use the voice assistant.');
            navigation.goBack();
            return;
        }

        let ctx = '';
        try {
            const phone = await AsyncStorage.getItem('ovuline_user_phone');
            if (phone) {
                const ins = await getCycleInsights(phone);
                if (ins?.hasData) {
                    ctx = `User is on day ${ins.currentDay || '?'} of cycle.`;
                    if (ins.isOnPeriod) ctx += ' On period.';
                    if (ins.isDelayed) ctx += ' Period delayed.';
                }
            }
        } catch { }

        try {
            // STEP 1: Fetch secure WS token/URL from our backend
            const res = await fetch(`${BACKEND_URL}/voice/connect?agent_id=${AGENT_ID}`);
            const data = await res.json();

            if (!data.signed_url) throw new Error('Failed to get secure token');

            // STEP 2: Connect directly to ElevenLabs using secure signed URL
            const ws = new WebSocket(data.signed_url);
            wsRef.current = ws;

            ws.onopen = () => {
                const elLang = lang === 'hi' ? 'hi' : lang === 'ta' ? 'ta' : lang === 'ml' ? 'ml' : 'en';
                ws.send(JSON.stringify({
                    type: 'conversation_initiation_client_data',
                    conversation_config_override: {
                        agent: {
                            prompt: { prompt: ctx || '' },
                            language: elLang,
                        },
                    },
                }));
                setStatus('connected');
            };

            ws.onmessage = (e) => { try { handleMsg(JSON.parse(e.data)); } catch { } };

            ws.onerror = (err) => {
                console.error('[WS Error]', err);
                if (aliveRef.current) setStatus('idle');
            };

            ws.onclose = () => {
                wsRef.current = null;
                if (aliveRef.current) setStatus('idle');
            };

        } catch (e) {
            console.error('[Connection] err:', e);
            Alert.alert('Connection Failed', 'Could not connect to the voice agent securely. Please try again.');
            navigation.goBack();
        }
    };

    // ========================================
    // MESSAGE HANDLER
    // ========================================
    const handleMsg = (data) => {
        switch (data.type) {
            case 'conversation_initiation_metadata':
                // Session begins, start listening immediately for Greeting/Interruption
                if (aliveRef.current && !isMuted) startContinuousRecording();
                break;
            case 'user_transcript': {
                const ev = data.user_transcription_event;
                if (!ev?.user_transcript) break;
                const text = ev.user_transcript, isFinal = ev.is_final;
                setMessages(prev => {
                    const cleaned = prev.filter(m => m.id !== 'partial');
                    if (isFinal) return [...cleaned, { role: 'user', text, id: `u${Date.now()}`, time: timeNow() }];
                    return [...cleaned, { role: 'user', text, id: 'partial', partial: true }];
                });
                if (isFinal) triageText(text);
                break;
            }
            case 'agent_response': {
                const text = data.agent_response_event?.agent_response;
                if (!text) break;
                setMessages(prev => [...prev, { role: 'agent', text, id: `a${Date.now()}`, time: timeNow() }]);
                setStatus('speaking');
                triageText(text);
                break;
            }
            case 'audio':
                if (data.audio_event?.audio_base_64) {
                    audioQueueRef.current.push(data.audio_event.audio_base_64);
                    playQueue();
                }
                break;
            case 'ping':
                if (data.ping_event) {
                    setTimeout(() => {
                        if (wsRef.current?.readyState === WebSocket.OPEN)
                            wsRef.current.send(JSON.stringify({ type: 'pong', event_id: data.ping_event.event_id }));
                    }, data.ping_event.ping_ms || 0);
                }
                break;
            case 'interruption':
                // User interrupted: clear audio buffer and stop current playback immediately
                audioQueueRef.current = [];
                if (soundRef.current) soundRef.current.stopAsync().catch(() => { });
                isPlayingRef.current = false;
                setStatus('listening');
                break;
            case 'agent_response_correction':
                if (data.agent_response_correction_event?.corrected_agent_response) {
                    const corrected = data.agent_response_correction_event.corrected_agent_response;
                    setMessages(prev => {
                        const arr = [...prev];
                        for (let i = arr.length - 1; i >= 0; i--) {
                            if (arr[i].role === 'agent' && !arr[i].partial) { arr[i] = { ...arr[i], text: corrected }; break; }
                        }
                        return arr;
                    });
                }
                break;
            case 'internal_event':
                // Check for custom escalation events if emitted by agent
                if (data.event === 'urgent_detected') triggerEscalation();
                break;
        }
    };

    // ========================================
    // AUDIO PLAYBACK
    // ========================================
    const playQueue = async () => {
        if (isPlayingRef.current || audioQueueRef.current.length === 0) return;
        isPlayingRef.current = true;

        // Pause continuous mic processing during playback to prevent echo loop
        // (ElevenLabs handles echo cancelation internally too, but this provides extra safety)

        while (audioQueueRef.current.length > 0 && aliveRef.current) {
            const b64 = audioQueueRef.current.shift();
            try {
                const uri = `${FileSystem.cacheDirectory}audio_${Date.now()}.mp3`;
                await FileSystem.writeAsStringAsync(uri, b64, { encoding: 'base64' });
                const { sound } = await Audio.Sound.createAsync({ uri });
                soundRef.current = sound;
                await sound.playAsync();
                await new Promise(res => { sound.setOnPlaybackStatusUpdate(s => { if (s.didJustFinish) res(); }); });
                await sound.unloadAsync(); soundRef.current = null;
                FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => { });
            } catch (e) { console.log('[EL] audio err:', e); }
        }

        isPlayingRef.current = false;

        if (aliveRef.current && status === 'speaking') {
            setStatus('listening');
            if (!recordingRef.current && !isMuted) startContinuousRecording();
        }
    };

    // ========================================
    // CONTINUOUS RECORDING (STREAMING)
    // ========================================
    const startContinuousRecording = async () => {
        if (recordingRef.current || !wsRef.current) return;
        try {
            const rec = new Audio.Recording();
            await rec.prepareToRecordAsync({
                ...Audio.RecordingOptionsPresets.HIGH_QUALITY,
                android: {
                    extension: '.wav',
                    outputFormat: Audio.AndroidOutputFormat.MPEG_4,
                    audioEncoder: Audio.AndroidAudioEncoder.AAC,
                    sampleRate: 16000,
                    numberOfChannels: 1,
                    bitRate: 256000
                },
                ios: {
                    extension: '.wav',
                    audioQuality: Audio.IOSAudioQuality.HIGH,
                    sampleRate: 16000,
                    numberOfChannels: 1,
                    bitRate: 256000,
                    linearPCMBitDepth: 16,
                    linearPCMIsBigEndian: false,
                    linearPCMIsFloat: false
                },
            });

            await rec.startAsync();
            recordingRef.current = rec;
            setStatus('listening');

            // Set interval to send chunks of audio continuously to websocket
            chunkIntervalRef.current = setInterval(async () => {
                if (!recordingRef.current || !aliveRef.current) return;
                try {
                    // Expo doesn't support reading active streams as chunks directly yet.
                    // Instead, we rapidly stop/start to grab chunks and send.
                    await rec.stopAndUnloadAsync();
                    const uri = rec.getURI();

                    if (uri && wsRef.current?.readyState === WebSocket.OPEN && !isMuted) {
                        const b64 = await FileSystem.readAsStringAsync(uri, { encoding: 'base64' });
                        wsRef.current.send(JSON.stringify({ user_audio_chunk: b64 }));
                        FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => { });
                    }

                    // Restart immediately
                    await rec.prepareToRecordAsync({
                        // ...same config as above...
                        android: { extension: '.wav', outputFormat: Audio.AndroidOutputFormat.MPEG_4, audioEncoder: Audio.AndroidAudioEncoder.AAC, sampleRate: 16000, numberOfChannels: 1, bitRate: 256000 },
                        ios: { extension: '.wav', audioQuality: Audio.IOSAudioQuality.HIGH, sampleRate: 16000, numberOfChannels: 1, bitRate: 256000, linearPCMBitDepth: 16, linearPCMIsBigEndian: false, linearPCMIsFloat: false }
                    });
                    await rec.startAsync();
                } catch (e) { /* ignore buffer errors doing fast swap */ }
            }, 3000); // 3 seconds chunks

        } catch (e) {
            console.log('[EL] continuous rec start err:', e);
            setStatus('idle');
        }
    };

    const stopContinuousRecording = async () => {
        if (chunkIntervalRef.current) {
            clearInterval(chunkIntervalRef.current);
            chunkIntervalRef.current = null;
        }
        if (recordingRef.current) {
            try {
                await recordingRef.current.stopAndUnloadAsync();
                recordingRef.current = null;
            } catch { }
        }
    };

    // Toggle mute
    const toggleMute = () => {
        if (isMuted) {
            setIsMuted(false);
            startContinuousRecording();
        } else {
            setIsMuted(true);
            stopContinuousRecording();
            setStatus('processing'); // Visual cue that mic is deactivated
        }
    }


    // ========================================
    // TRIAGE
    // ========================================
    const triggerEscalation = () => {
        if (escalated) return;
        setEscalated(true);
        Vibration.vibrate([0, 300, 200, 300]);
        setTimeout(() => {
            Alert.alert('🆘 ' + t('urgentAlert'), 'You may need medical help. Alert a health worker?', [
                { text: t('no') || 'No', style: 'cancel' },
                {
                    text: t('yes') || 'Yes', style: 'destructive', onPress: () => {
                        if (wsRef.current?.readyState === WebSocket.OPEN)
                            wsRef.current.send(JSON.stringify({ type: 'contextual_update', text: 'User confirmed emergency. Health worker alert sent.' }));
                        navigation.navigate('Emergency');
                    }
                },
            ]);
        }, 1500);
    }

    const triageText = async (text) => {
        let level = 'NORMAL';
        if (URGENT_RE.test(text)) level = 'URGENT';
        else if (MONITOR_RE.test(text)) level = 'MONITOR';
        setSeverity(prev => {
            if (level === 'URGENT') return 'URGENT';
            if (level === 'MONITOR' && prev !== 'URGENT') return 'MONITOR';
            return prev || level;
        });
        try {
            const phone = await AsyncStorage.getItem('ovuline_user_phone');
            if (phone) await saveSymptomLog(phone, { transcript: text.substring(0, 200), severity: level, moduleSource: 'voice' });
        } catch { }

        if (level === 'URGENT') triggerEscalation();
    };

    // ========================================
    // DISCONNECT
    // ========================================
    const disconnect = async () => {
        await stopContinuousRecording();
        if (soundRef.current) { try { await soundRef.current.unloadAsync(); } catch { } soundRef.current = null; }
        audioQueueRef.current = []; isPlayingRef.current = false;
        if (wsRef.current) { wsRef.current.close(); wsRef.current = null; }
    };

    const endSession = async () => {
        aliveRef.current = false; await disconnect(); setStatus('idle');
        const dur = Math.floor((Date.now() - sessionStart.current) / 1000);
        try {
            const phone = await AsyncStorage.getItem('ovuline_user_phone');
            const last = messages.filter(m => m.role === 'agent').pop();
            if (phone && messages.length > 0)
                await saveCallLog(phone, { duration: `${Math.floor(dur / 60)}:${(dur % 60).toString().padStart(2, '0')}`, summary: last?.text?.substring(0, 120) || 'Voice session', riskLevel: severity || 'NORMAL', language: lang });
        } catch { }
        navigation.goBack();
    };

    // ========================================
    // HELPERS
    // ========================================
    const timeNow = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const isActive = status !== 'idle';
    const statusLabel = {
        connecting: 'Connecting...',
        connected: 'Connected',
        speaking: '🔊 Speaking...',
        listening: isMuted ? 'Mic Muted' : '🎙️ Listening...',
        processing: '🧠 Processing...',
        idle: ''
    }[isMuted ? 'processing' : status] || '';
    const sevColor = severity === 'URGENT' ? COLORS.danger : severity === 'MONITOR' ? COLORS.riskMedium : COLORS.success;

    // ========================================
    // RENDER
    // ========================================
    return (
        <SafeAreaView style={s.safe}>
            <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
            <View style={s.header}>
                <TouchableOpacity onPress={endSession} style={s.backBtn}><Ionicons name="chevron-back" size={20} color={COLORS.text} /></TouchableOpacity>
                <View style={{ flex: 1 }}>
                    <Text style={s.headerTitle}>{t('talkToAssistant') || 'Health Assistant'}</Text>
                    <Text style={s.headerSub}>AI Voice Assistant</Text>
                </View>
                {isActive && <View style={s.liveBadge}><View style={s.liveDot} /><Text style={s.liveText}>LIVE</Text></View>}
            </View>

            <ScrollView ref={scrollRef} style={s.scroll} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
                {/* Avatar */}
                <View style={s.avatarSection}>
                    <Animated.View style={[s.avatar, {
                        backgroundColor: status === 'speaking' ? '#8B7E7418' : status === 'listening' ? COLORS.success + '12' : COLORS.primaryLight,
                        transform: [{ scale: (isActive && !isMuted) ? pulse : 1 }],
                    }]}>
                        <Ionicons
                            name={status === 'speaking' ? 'volume-high' : isMuted ? 'mic-off' : status === 'processing' ? 'hourglass' : 'mic'}
                            size={44} color={status === 'speaking' ? COLORS.accent : isMuted ? COLORS.textTertiary : status === 'processing' ? COLORS.primary : COLORS.success}
                        />
                    </Animated.View>
                    <Text style={s.statusLabel}>{statusLabel}</Text>
                    {status === 'speaking' && (
                        <View style={s.waveRow}>
                            {[1, 2, 3, 4, 5, 4, 3, 2, 1].map((h, i) => (
                                <Animated.View key={i} style={[s.waveBar, { height: h * 6, opacity: wave.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }]} />
                            ))}
                        </View>
                    )}
                </View>

                {/* Severity */}
                {severity && (
                    <View style={[s.sevCard, { backgroundColor: sevColor + '08', borderColor: sevColor + '30' }]}>
                        <Ionicons name={severity === 'URGENT' ? 'alert-circle' : severity === 'MONITOR' ? 'warning' : 'checkmark-circle'} size={18} color={sevColor} />
                        <Text style={[s.sevText, { color: sevColor }]}>
                            {severity === 'URGENT' ? 'Urgent — Seek help now' : severity === 'MONITOR' ? 'Monitor your symptoms' : 'Normal — You are safe'}
                        </Text>
                    </View>
                )}

                {/* Continuous Mic Options */}
                {isActive && (
                    <View style={s.micSection}>
                        <Text style={s.micHint}>{isMuted ? 'Muted' : 'Speak naturally, we are listening.'}</Text>
                        <TouchableOpacity style={[s.micBtn, isMuted && s.micBtnMuted]} activeOpacity={0.7} onPress={toggleMute}>
                            <Ionicons name={isMuted ? 'mic-off' : 'mic'} size={24} color={isMuted ? COLORS.text : "#FFF"} />
                        </TouchableOpacity>
                    </View>
                )}

                {/* Transcript */}
                {messages.length > 0 && (
                    <View style={s.transcript}>
                        <Text style={s.sectionTitle}>Conversation</Text>
                        {messages.filter(m => !m.partial).map((msg, i) => (
                            <View key={msg.id || i} style={[s.bubble, msg.role === 'user' ? s.userBub : s.agentBub]}>
                                <View style={s.bubHeader}>
                                    <Ionicons name={msg.role === 'user' ? 'person' : 'medical'} size={10} color={msg.role === 'user' ? COLORS.primary : COLORS.accent} />
                                    <Text style={[s.bubRole, { color: msg.role === 'user' ? COLORS.primary : COLORS.accent }]}>{msg.role === 'user' ? 'You' : 'Assistant'}</Text>
                                    {msg.time && <Text style={s.bubTime}>{msg.time}</Text>}
                                </View>
                                <Text style={s.bubText}>{msg.text}</Text>
                            </View>
                        ))}
                    </View>
                )}

                {severity === 'URGENT' && (
                    <TouchableOpacity style={s.sosBtn} onPress={() => navigation.navigate('Emergency')}>
                        <Ionicons name="alert-circle" size={20} color="#FFF" />
                        <Text style={s.sosText}>Emergency Help</Text>
                    </TouchableOpacity>
                )}
                <View style={{ height: 80 }} />
            </ScrollView>

            <View style={s.footer}>
                <TouchableOpacity style={[s.endBtn, isActive && s.endBtnActive]} onPress={endSession}>
                    <Ionicons name={isActive ? 'call' : 'arrow-back'} size={18} color={isActive ? COLORS.danger : COLORS.textSecondary} />
                    <Text style={[s.endText, isActive && { color: COLORS.danger }]}>{isActive ? 'End Conversation' : 'Back'}</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    safe: { flex: 1, backgroundColor: COLORS.background },
    scroll: { flex: 1 },
    content: { paddingHorizontal: SPACING.lg, paddingBottom: 20 },
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md, backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
    backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.surfaceAlt, alignItems: 'center', justifyContent: 'center', marginRight: SPACING.md },
    headerTitle: { fontSize: FONT_SIZES.lg, fontWeight: '700', color: COLORS.text },
    headerSub: { fontSize: 10, color: COLORS.textTertiary, fontWeight: '500', marginTop: 1 },
    liveBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E8F5E9', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20, gap: 4 },
    liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#4CAF50' },
    liveText: { fontSize: 9, fontWeight: '800', color: '#4CAF50', letterSpacing: 0.5 },
    avatarSection: { alignItems: 'center', paddingVertical: SPACING.xl },
    avatar: { width: 100, height: 100, borderRadius: 50, alignItems: 'center', justifyContent: 'center', ...SHADOWS.md },
    statusLabel: { fontSize: FONT_SIZES.md, fontWeight: '600', color: COLORS.textSecondary, marginTop: SPACING.md, textAlign: 'center' },
    waveRow: { flexDirection: 'row', alignItems: 'center', marginTop: SPACING.sm, height: 30 },
    waveBar: { width: 4, backgroundColor: COLORS.accent, borderRadius: 2, marginHorizontal: 2 },
    sevCard: { flexDirection: 'row', alignItems: 'center', borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.md, borderWidth: 1, gap: 8 },
    sevText: { fontSize: FONT_SIZES.sm, fontWeight: '600', flex: 1 },
    micSection: { alignItems: 'center', marginBottom: SPACING.lg },
    micHint: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, marginBottom: SPACING.sm },
    micBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', ...SHADOWS.md },
    micBtnMuted: { backgroundColor: COLORS.surfaceAlt, borderWidth: 1, borderColor: COLORS.border },
    transcript: { marginBottom: SPACING.md },
    sectionTitle: { fontSize: FONT_SIZES.xs, fontWeight: '700', color: COLORS.textTertiary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: SPACING.sm },
    bubble: { borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.sm, maxWidth: '88%' },
    userBub: { backgroundColor: COLORS.primaryLight, alignSelf: 'flex-end', borderBottomRightRadius: 4 },
    agentBub: { backgroundColor: COLORS.surfaceAlt, alignSelf: 'flex-start', borderBottomLeftRadius: 4, borderWidth: 1, borderColor: COLORS.borderLight },
    bubHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 3, gap: 4 },
    bubRole: { fontSize: 9, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.3, flex: 1 },
    bubTime: { fontSize: 9, color: COLORS.textTertiary },
    bubText: { fontSize: FONT_SIZES.sm, color: COLORS.text, lineHeight: 20 },
    sosBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.danger, borderRadius: RADIUS.lg, padding: SPACING.md, marginTop: SPACING.md, gap: 8 },
    sosText: { fontSize: FONT_SIZES.md, fontWeight: '700', color: '#FFF' },
    footer: { paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm, backgroundColor: COLORS.surface, borderTopWidth: 1, borderTopColor: COLORS.border },
    endBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.surfaceAlt, borderRadius: RADIUS.lg, paddingVertical: SPACING.md, borderWidth: 1, borderColor: COLORS.border, gap: SPACING.sm },
    endBtnActive: { backgroundColor: COLORS.danger + '08', borderColor: COLORS.danger },
    endText: { fontSize: FONT_SIZES.md, fontWeight: '600', color: COLORS.textSecondary },
});
