// ========================================
// OVULINE — API Service (Backend Communication)
// ========================================
const BACKEND_URL = 'http://10.1.161.254:3001';

async function backendAvailable() {
    try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 2000);
        const res = await fetch(`${BACKEND_URL}/api/health`, { signal: controller.signal });
        clearTimeout(timeout);
        const data = await res.json();
        return data.status === 'ok';
    } catch { return false; }
}

export async function verifyPhoneNumber(phone) {
    const available = await backendAvailable();
    if (!available) {
        throw new Error('Backend server not reachable. Please start the server.');
    }
    const res = await fetch(`${BACKEND_URL}/api/verify/send`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.error || 'Failed to send OTP');
    return data;
}

export async function confirmOTP(requestId, otp) {
    const res = await fetch(`${BACKEND_URL}/api/verify/check`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId, code: otp }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.error || 'Invalid OTP');
    return data;
}

// === Server Data Sync ===
export async function syncUserToServer(userData) {
    try {
        const available = await backendAvailable();
        if (!available) return null;
        const res = await fetch(`${BACKEND_URL}/api/user/save`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(userData),
        });
        return await res.json();
    } catch { return null; }
}

export async function restoreUserFromServer(phone) {
    try {
        const available = await backendAvailable();
        if (!available) return null;
        const res = await fetch(`${BACKEND_URL}/api/user/${phone}/all`);
        const data = await res.json();
        if (data.success) return data;
        return null;
    } catch { return null; }
}

export async function syncCycleToServer(phone, cycleData) {
    try {
        const available = await backendAvailable();
        if (!available) return null;
        const res = await fetch(`${BACKEND_URL}/api/cycle/save`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone, ...cycleData }),
        });
        return await res.json();
    } catch { return null; }
}

export async function syncSymptomsToServer(phone, entry) {
    try {
        const available = await backendAvailable();
        if (!available) return null;
        const res = await fetch(`${BACKEND_URL}/api/symptoms/save`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone, entry }),
        });
        return await res.json();
    } catch { return null; }
}

export async function syncCallLogToServer(phone, log) {
    try {
        const available = await backendAvailable();
        if (!available) return null;
        const res = await fetch(`${BACKEND_URL}/api/calls/save`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone, log }),
        });
        return await res.json();
    } catch { return null; }
}

export async function syncDailyLogToServer(phone, date, logData) {
    try {
        const available = await backendAvailable();
        if (!available) return null;
        const res = await fetch(`${BACKEND_URL}/api/daily/save`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone, date, logData }),
        });
        return await res.json();
    } catch { return null; }
}

// Mock ASHA workers
const mockAshaWorkers = [
    { ashaId: 'ASHA001', name: 'Priya Sharma', phone: '9876543210', assignedArea: 'Block A', verified: true },
    { ashaId: 'ASHA002', name: 'Lakshmi Devi', phone: '9876543211', assignedArea: 'Block B', verified: true },
];

export async function verifyAshaWorker(ashaId, phone) {
    const worker = mockAshaWorkers.find(w => w.ashaId === ashaId && w.phone === phone);
    if (worker) return { success: true, worker };
    return { success: false, error: 'Invalid ASHA credentials' };
}

let mockUsersList = [
    { phone: '9000000001', name: 'Ananya', age: 15, region: 'Block A', riskLevel: 'high', lastSymptoms: ['severePain', 'heavyBleeding'], lastUpdate: new Date(Date.now() - 3600000).toISOString(), status: 'pending', callLogs: [{ duration: '3:20', summary: 'Reported severe cramps', riskLevel: 'high', timestamp: new Date(Date.now() - 7200000).toISOString() }] },
    { phone: '9000000002', name: 'Meera', age: 14, region: 'Block A', riskLevel: 'medium', lastSymptoms: ['dizziness', 'fatigue'], lastUpdate: new Date(Date.now() - 86400000).toISOString(), status: 'pending', callLogs: [] },
    { phone: '9000000003', name: 'Kavya', age: 16, region: 'Block B', riskLevel: 'low', lastSymptoms: ['headache'], lastUpdate: new Date(Date.now() - 172800000).toISOString(), status: 'reviewed', callLogs: [] },
    { phone: '9000000004', name: 'Divya', age: 13, region: 'Block A', riskLevel: 'high', lastSymptoms: ['heavyBleeding', 'dizziness', 'fever'], lastUpdate: new Date(Date.now() - 1800000).toISOString(), status: 'pending', callLogs: [{ duration: '5:10', summary: 'Urgent - heavy bleeding with fever', riskLevel: 'high', timestamp: new Date(Date.now() - 3600000).toISOString() }] },
];

export function getMockUsers() {
    return [...mockUsersList]; // Return copy to trigger React re-renders if needed
}

export function updateMockUserRisk(phone, newRiskLevel) {
    mockUsersList = mockUsersList.map(u => u.phone === phone ? { ...u, riskLevel: newRiskLevel } : u);
}

export { BACKEND_URL };
