// ========================================
// OVULINE — Offline Storage Service (AsyncStorage + Server Sync)
// ========================================
import AsyncStorage from '@react-native-async-storage/async-storage';
import { syncUserToServer, syncCycleToServer, syncSymptomsToServer, syncCallLogToServer, syncDailyLogToServer, restoreUserFromServer } from './api';

// Helper to get/set JSON
async function getJSON(key) {
    const v = await AsyncStorage.getItem(key);
    return v ? JSON.parse(v) : null;
}
async function setJSON(key, val) {
    await AsyncStorage.setItem(key, JSON.stringify(val));
}

// === Restore from Server on Login ===
export async function restoreDataFromServer(phone) {
    try {
        const serverData = await restoreUserFromServer(phone);
        if (!serverData) return false;

        // Hydrate AsyncStorage from server data
        if (serverData.user) {
            await setJSON(`user_${phone}`, serverData.user);
            if (serverData.user.name) await AsyncStorage.setItem('ovuline_user_name', serverData.user.name);
        }
        if (serverData.cycle) {
            await setJSON(`cycle_${phone}`, serverData.cycle);
        }
        if (serverData.symptoms?.length > 0) {
            await setJSON(`symptoms_${phone}`, serverData.symptoms);
        }
        if (serverData.callLogs?.length > 0) {
            await setJSON(`callLogs_${phone}`, serverData.callLogs);
        }
        if (serverData.dailyLogs && Object.keys(serverData.dailyLogs).length > 0) {
            await setJSON(`daily_${phone}`, serverData.dailyLogs);
        }
        return true;
    } catch (e) {
        console.log('Restore from server failed:', e);
        return false;
    }
}

// === User Profile ===
export async function saveUser(userData) {
    const user = { ...userData, createdAt: userData.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString() };
    await setJSON(`user_${userData.phone}`, user);
    // Sync to server
    syncUserToServer(user).catch(() => { });
    return user;
}
export async function getUser(phone) { return getJSON(`user_${phone}`); }
export async function getCurrentUser() {
    const phone = await AsyncStorage.getItem('ovuline_user_phone');
    if (!phone) return null;
    return getUser(phone);
}
export async function updateUser(phone, updates) {
    const user = await getUser(phone);
    if (!user) return null;
    const updated = { ...user, ...updates, updatedAt: new Date().toISOString() };
    await setJSON(`user_${phone}`, updated);
    syncUserToServer(updated).catch(() => { });
    return updated;
}

// === Cycle Data ===
export async function saveCycleData(phone, cycleData) {
    const data = { ...cycleData, userId: phone, updatedAt: new Date().toISOString() };
    await setJSON(`cycle_${phone}`, data);
    syncCycleToServer(phone, data).catch(() => { });
    return data;
}
export async function getCycleData(phone) { return getJSON(`cycle_${phone}`); }

// === Symptoms ===
export async function saveSymptoms(phone, symptoms) {
    const id = `${phone}_${Date.now()}`;
    const entry = { id, userId: phone, date: new Date().toISOString(), symptoms, riskFlag: detectRiskFlag(symptoms), createdAt: new Date().toISOString() };
    const history = (await getJSON(`symptoms_${phone}`)) || [];
    history.unshift(entry);
    await setJSON(`symptoms_${phone}`, history);
    syncSymptomsToServer(phone, entry).catch(() => { });
    if (entry.riskFlag === 'high') await createAlert(phone, 'high', 'symptom_alert');
    return entry;
}
export async function getSymptomHistory(phone) {
    return (await getJSON(`symptoms_${phone}`)) || [];
}

// === Call Logs ===
export async function saveCallLog(phone, callData) {
    const id = `call_${phone}_${Date.now()}`;
    const log = { id, userId: phone, language: callData.language || 'en', symptomsDetected: callData.symptomsDetected || [], riskLevel: callData.riskLevel || 'low', duration: callData.duration || 0, summary: callData.summary || '', timestamp: new Date().toISOString() };
    const logs = (await getJSON(`callLogs_${phone}`)) || [];
    logs.unshift(log);
    await setJSON(`callLogs_${phone}`, logs);
    syncCallLogToServer(phone, log).catch(() => { });
    if (log.riskLevel === 'high') await createAlert(phone, 'high', 'call_alert');
    return log;
}
export async function getCallLogs(phone) {
    return (await getJSON(`callLogs_${phone}`)) || [];
}

// === Alerts ===
export async function createAlert(userId, riskLevel, alertType) {
    const id = `alert_${userId}_${Date.now()}`;
    const alert = { id, userId, riskLevel, alertType, status: 'pending', timestamp: new Date().toISOString() };
    const alerts = (await getJSON('all_alerts')) || [];
    alerts.unshift(alert);
    await setJSON('all_alerts', alerts);
    return alert;
}
export async function getAlerts(userId) {
    const alerts = (await getJSON('all_alerts')) || [];
    if (!userId) return alerts;
    return alerts.filter(a => a.userId === userId);
}
export async function updateAlert(alertId, updates) {
    const alerts = (await getJSON('all_alerts')) || [];
    const idx = alerts.findIndex(a => a.id === alertId);
    if (idx === -1) return null;
    alerts[idx] = { ...alerts[idx], ...updates };
    await setJSON('all_alerts', alerts);
    return alerts[idx];
}

// === Risk Detection ===
export function detectRiskFlag(symptoms) {
    const highRisk = ['heavyBleeding', 'severePain', 'missedCycle'];
    const medRisk = ['dizziness', 'fever'];
    if (symptoms.some(s => highRisk.includes(s))) return 'high';
    if (symptoms.some(s => medRisk.includes(s))) return 'medium';
    return 'low';
}

// === Daily Period Log ===
export async function saveDailyLog(phone, date, logData) {
    const key = `daily_${phone}`;
    const all = (await getJSON(key)) || {};
    all[date] = { ...logData, date, updatedAt: new Date().toISOString() };
    await setJSON(key, all);
    syncDailyLogToServer(phone, date, all[date]).catch(() => { });
    return all[date];
}

export async function getDailyLog(phone, date) {
    const all = (await getJSON(`daily_${phone}`)) || {};
    return all[date] || null;
}

export async function getAllDailyLogs(phone) {
    return (await getJSON(`daily_${phone}`)) || {};
}

// === Cycle Insights Engine ===
export async function getCycleInsights(phone) {
    const cycle = await getCycleData(phone);
    if (!cycle?.lastPeriodDate) return { hasData: false };

    const now = new Date();
    const lastStart = new Date(cycle.lastPeriodDate);
    const cycleLen = cycle.cycleLength || 28;
    const periodLen = cycle.periodLength || 5;
    const daysSincePeriod = Math.floor((now - lastStart) / 86400000);
    const currentDay = daysSincePeriod + 1;
    const daysUntilNext = cycleLen - daysSincePeriod;
    const nextPeriod = new Date(lastStart);
    nextPeriod.setDate(nextPeriod.getDate() + cycleLen);

    const isOnPeriod = daysSincePeriod >= 0 && daysSincePeriod < periodLen;
    const isDelayed = daysUntilNext < -3;
    const isIrregular = cycleLen < 21 || cycleLen > 35;

    const ovulationDay = cycleLen - 14;
    const fertileStart = ovulationDay - 3;
    const fertileEnd = ovulationDay + 1;
    const isFertile = currentDay >= fertileStart && currentDay <= fertileEnd;

    const logs = await getAllDailyLogs(phone);
    const recentLogs = Object.values(logs).filter(l => {
        const d = new Date(l.date);
        return (now - d) < 90 * 86400000;
    });
    const heavyDays = recentLogs.filter(l => l.flow === 'heavy').length;
    const isHeavierThanUsual = heavyDays > periodLen;

    return {
        hasData: true,
        currentDay: currentDay > 0 && currentDay <= cycleLen ? currentDay : null,
        cycleLength: cycleLen,
        periodLength: periodLen,
        daysUntilNext: Math.max(0, daysUntilNext),
        nextPeriodDate: nextPeriod.toISOString(),
        isOnPeriod,
        isFertile,
        isDelayed,
        isIrregular,
        isHeavierThanUsual,
        lastPeriodDate: cycle.lastPeriodDate,
    };
}

// === Utility ===
export async function clearAllData() {
    await AsyncStorage.clear();
}

// === Symptom Logbook ===
export async function saveSymptomLog(phone, entry) {
    if (!phone) return;
    const key = `symptomLog_${phone}`;
    const logs = (await getJSON(key)) || [];
    logs.unshift({
        id: `log_${Date.now()}`,
        date: new Date().toISOString(),
        symptoms: entry.symptoms || [],
        painLevel: entry.painLevel || 0,
        severity: entry.severity || 'NORMAL',
        transcript: entry.transcript || '',
        summary: entry.summary || '',
        moduleSource: entry.moduleSource || 'voice',
    });
    // Keep last 500 entries
    if (logs.length > 500) logs.length = 500;
    await setJSON(key, logs);
}

export async function getSymptomLogs(phone) {
    if (!phone) return [];
    return (await getJSON(`symptomLog_${phone}`)) || [];
}

// === Alerts shortcut ===
export const saveAlert = createAlert;

