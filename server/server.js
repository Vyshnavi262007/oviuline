// ========================================
// OVULINE — Backend Server (Vonage OTP + Gemini AI + User DB)
// ========================================
import express from 'express';
import cors from 'cors';
import https from 'https';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { Low } from 'lowdb';
import { JSONFile } from 'lowdb/node';

const __dirname = dirname(fileURLToPath(import.meta.url));

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// === Configuration ===
const VONAGE_API_KEY = process.env.VONAGE_API_KEY || 'YOUR_VONAGE_API_KEY';
const VONAGE_API_SECRET = process.env.VONAGE_API_SECRET || 'YOUR_VONAGE_API_SECRET';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'YOUR_GEMINI_API_KEY';
const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY || 'YOUR_ELEVENLABS_API_KEY';

// === Database (lowdb) ===
const defaultData = { users: {}, cycles: {}, symptoms: {}, callLogs: {}, alerts: [] };
// If deployed on Render with a disk mounted at /opt/render/project/src/server/data, store it there to survive restarts
const dbDir = process.env.RENDER === 'true' ? '/opt/render/project/src/server/data' : __dirname;
const adapter = new JSONFile(join(dbDir, 'db.json'));
const db = new Low(adapter, defaultData);
await db.read();
if (!db.data) db.data = defaultData;
await db.write();

// === Vonage API Helper ===
function vonageRequest(path, body) {
    return new Promise((resolve, reject) => {
        const postData = new URLSearchParams(body).toString();
        const options = {
            hostname: 'api.nexmo.com', path, method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(postData) }
        };
        const req = https.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => { try { resolve(JSON.parse(data)); } catch { resolve({ error: data }); } });
        });
        req.on('error', reject);
        req.write(postData);
        req.end();
    });
}

// === Gemini API Helper ===
async function callGemini(messages, systemPrompt) {
    if (!GEMINI_API_KEY) {
        return { text: 'Gemini API key not configured. Please set GEMINI_API_KEY environment variable.', error: true };
    }

    const contents = messages.map(m => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }]
    }));

    const body = JSON.stringify({
        contents,
        systemInstruction: { parts: [{ text: systemPrompt }] },
        generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 500,
            topP: 0.9,
        }
    });

    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'generativelanguage.googleapis.com',
            path: `/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
        };
        const req = https.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(data);
                    const text = parsed?.candidates?.[0]?.content?.parts?.[0]?.text || 'I could not generate a response.';
                    resolve({ text, raw: parsed });
                } catch (e) {
                    resolve({ text: 'Error parsing AI response.', error: true });
                }
            });
        });
        req.on('error', (e) => resolve({ text: 'AI service unavailable.', error: true }));
        req.write(body);
        req.end();
    });
}

// === Health System Prompt ===
const HEALTH_SYSTEM_PROMPT = `You are Ovuline, a compassionate and knowledgeable menstrual health assistant designed for adolescent girls in rural India. 

RULES:
- Respond in the SAME LANGUAGE the user writes in (Hindi, Tamil, Malayalam, Telugu, Kannada, or English)
- Keep responses SHORT (2-4 sentences max) — these will be read aloud via text-to-speech
- Be warm, reassuring, and non-judgmental
- Use simple, easy-to-understand language appropriate for ages 12-18
- Never diagnose — instead suggest visiting a health worker or PHC for serious symptoms
- For HIGH RISK symptoms (heavy bleeding, severe pain, missed cycles, fever with bleeding), ALWAYS recommend seeking immediate help from an ASHA worker or health centre
- For MEDIUM RISK (dizziness, mild fever), suggest monitoring and home remedies
- For LOW RISK (mild cramps, fatigue), provide comfort tips and reassurance
- Include practical advice like hydration, rest, warm compress, iron-rich foods
- Be culturally sensitive — understand that menstruation can be stigmatized

SYMPTOM ASSESSMENT:
When the user describes symptoms, assess the risk level and respond accordingly:
- HIGH: heavy/prolonged bleeding, severe abdominal pain, high fever, fainting
- MEDIUM: dizziness, moderate pain, irregular cycles, mild fever  
- LOW: mild cramps, headache, fatigue, mood changes

Always end with a caring note.`;

// ========== ROUTES ==========

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', provider: 'vonage+gemini+db' }));

// ========== USER DATA ROUTES ==========

// Save/update user profile
app.post('/api/user/save', async (req, res) => {
    const { phone, name, age, language, ...rest } = req.body;
    if (!phone) return res.status(400).json({ error: 'Phone required' });
    db.data.users[phone] = { phone, name, age, language, ...rest, updatedAt: new Date().toISOString() };
    if (!db.data.users[phone].createdAt) db.data.users[phone].createdAt = new Date().toISOString();
    await db.write();
    res.json({ success: true, user: db.data.users[phone] });
});

// Get user profile
app.get('/api/user/:phone', (req, res) => {
    const user = db.data.users[req.params.phone];
    if (!user) return res.json({ success: false, error: 'User not found' });
    res.json({ success: true, user });
});

// Save cycle data
app.post('/api/cycle/save', async (req, res) => {
    const { phone, ...cycleData } = req.body;
    if (!phone) return res.status(400).json({ error: 'Phone required' });
    db.data.cycles[phone] = { ...cycleData, userId: phone, updatedAt: new Date().toISOString() };
    await db.write();
    res.json({ success: true });
});

// Get cycle data
app.get('/api/cycle/:phone', (req, res) => {
    const cycle = db.data.cycles[req.params.phone];
    if (!cycle) return res.json({ success: false });
    res.json({ success: true, cycle });
});

// Save symptoms
app.post('/api/symptoms/save', async (req, res) => {
    const { phone, entry } = req.body;
    if (!phone) return res.status(400).json({ error: 'Phone required' });
    if (!db.data.symptoms[phone]) db.data.symptoms[phone] = [];
    db.data.symptoms[phone].unshift(entry);
    // Keep last 200 entries
    if (db.data.symptoms[phone].length > 200) db.data.symptoms[phone] = db.data.symptoms[phone].slice(0, 200);
    await db.write();
    res.json({ success: true });
});

// Get symptoms
app.get('/api/symptoms/:phone', (req, res) => {
    res.json({ success: true, symptoms: db.data.symptoms[req.params.phone] || [] });
});

// Save call log
app.post('/api/calls/save', async (req, res) => {
    const { phone, log } = req.body;
    if (!phone) return res.status(400).json({ error: 'Phone required' });
    if (!db.data.callLogs[phone]) db.data.callLogs[phone] = [];
    db.data.callLogs[phone].unshift(log);
    if (db.data.callLogs[phone].length > 100) db.data.callLogs[phone] = db.data.callLogs[phone].slice(0, 100);
    await db.write();
    res.json({ success: true });
});

// Get call logs
app.get('/api/calls/:phone', (req, res) => {
    res.json({ success: true, callLogs: db.data.callLogs[req.params.phone] || [] });
});

// Save daily logs
app.post('/api/daily/save', async (req, res) => {
    const { phone, date, logData } = req.body;
    if (!phone) return res.status(400).json({ error: 'Phone required' });
    const key = `daily_${phone}`;
    if (!db.data[key]) db.data[key] = {};
    db.data[key][date] = { ...logData, date, updatedAt: new Date().toISOString() };
    await db.write();
    res.json({ success: true });
});

// Get all daily logs
app.get('/api/daily/:phone', (req, res) => {
    const key = `daily_${req.params.phone}`;
    res.json({ success: true, logs: db.data[key] || {} });
});

// Bulk sync: restore all data for a user
app.get('/api/user/:phone/all', (req, res) => {
    const phone = req.params.phone;
    res.json({
        success: true,
        user: db.data.users[phone] || null,
        cycle: db.data.cycles[phone] || null,
        symptoms: db.data.symptoms[phone] || [],
        callLogs: db.data.callLogs[phone] || [],
        dailyLogs: db.data[`daily_${phone}`] || {},
    });
});

// --- OTP Routes ---
app.post('/api/verify/send', async (req, res) => {
    const { phone, lang = 'en-us' } = req.body;
    if (!phone) return res.status(400).json({ error: 'Phone number required' });
    try {
        const result = await vonageRequest('/verify/json', {
            api_key: VONAGE_API_KEY, api_secret: VONAGE_API_SECRET,
            number: `91${phone.replace(/\\D/g, '').slice(-10)}`,
            brand: 'Ovuline', code_length: 6, lg: lang
        });
        if (result.status === '0') {
            res.json({ success: true, requestId: result.request_id });
        } else {
            res.json({ success: false, error: result.error_text || 'OTP send failed' });
        }
    } catch (err) {
        res.json({ success: false, error: 'Failed to send OTP. Check network.' });
    }
});

app.post('/api/verify/check', async (req, res) => {
    const { requestId, code } = req.body;
    if (!requestId || !code) return res.status(400).json({ error: 'Request ID and code required' });
    try {
        const result = await vonageRequest('/verify/check/json', {
            api_key: VONAGE_API_KEY, api_secret: VONAGE_API_SECRET,
            request_id: requestId, code
        });
        if (result.status === '0') res.json({ success: true });
        else res.json({ success: false, error: result.error_text || 'Verification failed' });
    } catch (err) {
        res.status(500).json({ success: false, error: 'Verification failed' });
    }
});

// --- Gemini AI Chat Routes ---
app.post('/api/ai/chat', async (req, res) => {
    const { message, language = 'en', history = [] } = req.body;
    if (!message) return res.status(400).json({ error: 'Message required' });

    const langHint = {
        en: 'Respond in English.',
        hi: 'Respond in Hindi (हिन्दी में जवाब दें).',
        ml: 'Respond in Malayalam (മലയാളത്തിൽ മറുപടി നൽകുക).',
        ta: 'Respond in Tamil (தமிழில் பதில் அளிக்கவும்).',
        te: 'Respond in Telugu.',
        kn: 'Respond in Kannada.',
    };

    const systemPrompt = HEALTH_SYSTEM_PROMPT + '\n\n' + (langHint[language] || langHint.en);

    const messages = [
        ...history.map(h => ({ role: h.role, content: h.content })),
        { role: 'user', content: message }
    ];

    const result = await callGemini(messages, systemPrompt);

    let riskLevel = 'low';
    const lower = (message + ' ' + result.text).toLowerCase();
    if (/heavy bleeding|severe pain|faint|emergency|तुरंत|உடனடி|ഉടനെ/.test(lower)) riskLevel = 'high';
    else if (/dizziness|fever|irregular|चक्कर|தலைசுற்றல்|തലചുറ്റൽ/.test(lower)) riskLevel = 'medium';

    res.json({
        success: !result.error,
        response: result.text,
        riskLevel,
        timestamp: new Date().toISOString()
    });
});

// Symptom analysis endpoint
app.post('/api/ai/analyze', async (req, res) => {
    const { symptoms = [], painLevel = 0, language = 'en' } = req.body;
    if (symptoms.length === 0) return res.status(400).json({ error: 'Symptoms required' });

    const prompt = `The user reports the following symptoms: ${symptoms.join(', ')}. Pain level: ${painLevel}/10. 
Please assess the severity (low/medium/high), provide brief advice, and suggest if they need to see a health worker.`;

    const result = await callGemini(
        [{ role: 'user', content: prompt }],
        HEALTH_SYSTEM_PROMPT + '\nRespond in ' + language + '. Keep response under 3 sentences.'
    );

    let riskLevel = 'low';
    const highRisk = ['heavyBleeding', 'severePain', 'missedCycle'];
    const medRisk = ['dizziness', 'fever'];
    if (symptoms.some(s => highRisk.includes(s)) || painLevel >= 7) riskLevel = 'high';
    else if (symptoms.some(s => medRisk.includes(s)) || painLevel >= 4) riskLevel = 'medium';

    res.json({ success: true, analysis: result.text, riskLevel });
});

// === Voice Triage System Prompt ===
const TRIAGE_SYSTEM_PROMPT = `You are a menstrual health triage assistant. Given a user's symptom description, you MUST respond ONLY with valid JSON (no markdown, no backticks).

Response format:
{"severity":"NORMAL|MONITOR|URGENT","symptoms":["symptom1","symptom2"],"painLevel":0-10,"summary":"brief summary","recommendation":"advice text"}

SEVERITY RULES:
- URGENT: fainting, cannot stand, severe/unbearable pain (8-10), heavy bleeding (soaking pad every hour), bleeding >7 days, dizziness+weakness combined, repeated distress words (help, scared, dying), high fever with bleeding
- MONITOR: moderate pain (4-7), dizziness alone, unusual duration, mild fever, discomfort lasting longer than usual, irregular cycles
- NORMAL: mild cramps (1-3), typical duration symptoms, light fatigue, mood changes, minor headache

Always respond in the SAME language as the input. Keep recommendation under 2 sentences.`;

// --- Voice Transcription (Gemini Multimodal) ---
app.post('/api/ai/transcribe', async (req, res) => {
    const { audioBase64, language = 'en', mimeType = 'audio/wav' } = req.body;
    if (!audioBase64) return res.status(400).json({ error: 'Audio data required' });

    const langNames = { en: 'English', hi: 'Hindi', ml: 'Malayalam', ta: 'Tamil', te: 'Telugu', kn: 'Kannada' };
    const langName = langNames[language] || 'English';

    const body = JSON.stringify({
        contents: [{
            parts: [
                { inlineData: { mimeType, data: audioBase64 } },
                { text: `Transcribe this audio accurately. The speaker is speaking in ${langName}. Return ONLY the transcribed text, nothing else. If audio is unclear or silent, respond with "[SILENCE]".` }
            ]
        }],
        generationConfig: { temperature: 0.1, maxOutputTokens: 500 },
    });

    return new Promise((resolve) => {
        const options = {
            hostname: 'generativelanguage.googleapis.com',
            path: `/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
        };
        const req2 = https.request(options, (r) => {
            let data = '';
            r.on('data', chunk => data += chunk);
            r.on('end', () => {
                try {
                    const parsed = JSON.parse(data);
                    const text = parsed?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '[SILENCE]';
                    res.json({ success: true, transcript: text });
                } catch (e) {
                    res.json({ success: false, transcript: '[ERROR]', error: 'Transcription failed' });
                }
                resolve();
            });
        });
        req2.on('error', () => { res.json({ success: false, transcript: '[ERROR]' }); resolve(); });
        req2.write(body);
        req2.end();
    });
});

// --- Voice Triage ---
app.post('/api/ai/triage', async (req, res) => {
    const { transcript, language = 'en', history = [] } = req.body;
    if (!transcript) return res.status(400).json({ error: 'Transcript required' });

    const langHint = { en: 'English', hi: 'Hindi (हिन्दी)', ml: 'Malayalam (മലയാളം)', ta: 'Tamil (தமிழ்)' };

    const messages = [
        ...history.map(h => ({ role: h.role, content: h.content })),
        { role: 'user', content: transcript }
    ];

    const result = await callGemini(messages, TRIAGE_SYSTEM_PROMPT + `\n\nRespond in ${langHint[language] || 'English'}.`);

    // Try to parse structured JSON response
    let triage = { severity: 'NORMAL', symptoms: [], painLevel: 0, summary: transcript, recommendation: result.text };
    try {
        const jsonMatch = result.text.match(/\{[\s\S]*\}/);
        if (jsonMatch) triage = { ...triage, ...JSON.parse(jsonMatch[0]) };
    } catch (e) { /* Use defaults with raw text as recommendation */ }

    // Also get a conversational response for TTS
    const convResult = await callGemini(
        [{ role: 'user', content: transcript }],
        HEALTH_SYSTEM_PROMPT + `\n\nRespond in ${langHint[language] || 'English'}. Keep response under 3 sentences for voice playback.`
    );

    res.json({
        success: true,
        severity: triage.severity,
        symptoms: triage.symptoms,
        painLevel: triage.painLevel,
        summary: triage.summary,
        recommendation: triage.recommendation,
        voiceResponse: convResult.text,
        timestamp: new Date().toISOString(),
    });
});


// --- Emergency SOS / SMS ---
app.post('/api/emergency/sms', async (req, res) => {
    const { phone, message, recipientNumber, userName } = req.body;
    if (!phone) return res.status(400).json({ error: 'Phone required' });

    // Log the emergency alert
    db.data.alerts.push({
        type: 'emergency_sms',
        from: phone,
        userName: userName || 'Unknown',
        to: recipientNumber || 'demo',
        message: message || 'Emergency SOS',
        timestamp: new Date().toISOString(),
        severity: 'critical',
    });
    await db.write();

    // In production, this would use Vonage/Twilio to actually send SMS
    console.log(`🆘 EMERGENCY SMS from ${phone} (${userName}) to ${recipientNumber}`);
    console.log(`   Message: ${message}`);

    res.json({ success: true, message: 'Emergency alert logged', alertId: Date.now().toString() });
});

// Get all emergency alerts (for ASHA dashboard)
app.get('/api/emergency/alerts', (req, res) => {
    const alerts = db.data.alerts || [];
    res.json({ success: true, alerts: alerts.slice(-50) });
});

// ========================================
// ELEVENLABS PROXY API (SECURE TOKEN)
// ========================================
app.get('/voice/connect', async (req, res) => {
    const agentId = req.query.agent_id;
    if (!agentId) return res.status(400).json({ error: 'agent_id is required' });

    try {
        const response = await new Promise((resolve, reject) => {
            const options = {
                hostname: 'api.elevenlabs.io',
                path: `/v1/convai/conversation/get_signed_url?agent_id=${agentId}`,
                method: 'GET',
                headers: {
                    'xi-api-key': ELEVENLABS_API_KEY
                }
            };
            const request = https.request(options, (res) => {
                let data = '';
                res.on('data', chunk => data += chunk);
                res.on('end', () => {
                    try { resolve(JSON.parse(data)); } catch (e) { reject(e); }
                });
            });
            request.on('error', reject);
            request.end();
        });

        if (response.signed_url) {
            res.json({ signed_url: response.signed_url });
        } else {
            res.status(500).json({ error: 'Failed to get signed URL', details: response });
        }
    } catch (e) {
        console.error('ElevenLabs Proxy Error:', e);
        res.status(500).json({ error: 'Internal server error while fetching voice token.' });
    }
});

// ========== START ==========
const PORT = process.env.PORT || 3001;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n🌸 Ovuline Backend running on http://0.0.0.0:${PORT}`);
    console.log(`\n  POST /api/verify/send   — Send OTP via Vonage`);
    console.log(`  POST /api/verify/check  — Verify OTP`);
    console.log(`  POST /api/ai/chat       — Gemini AI health chat`);
    console.log(`  POST /api/ai/analyze    — Symptom analysis`);
    console.log(`  POST /api/user/save     — Save user profile`);
    console.log(`  GET  /api/user/:phone   — Get user profile`);
    console.log(`  GET  /api/user/:phone/all — Restore all user data`);
    console.log(`  GET  /api/health        — Health check`);
    console.log(`\n  Gemini AI: ${GEMINI_API_KEY ? '✅ Configured' : '⚠️  Set GEMINI_API_KEY env var'}`);
    console.log(`  Vonage:    ${VONAGE_API_KEY !== '0f063292' ? '✅ Custom key' : '🔑 Using default key'}`);
    console.log(`  Database:  ✅ ${join(__dirname, 'db.json')}\n`);
});
