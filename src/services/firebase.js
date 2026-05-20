// ========================================
// OVULINE — Firebase Configuration (Modular v9+)
// ========================================
// Replace the config values below with your actual Firebase project credentials
// from: https://console.firebase.google.com → Project Settings → General → Your apps

import { initializeApp } from 'firebase/app';
import {
    getFirestore,
    initializeFirestore,
    persistentLocalCache,
    persistentMultipleTabManager,
    CACHE_SIZE_UNLIMITED,
} from 'firebase/firestore';

// ⚠️  REPLACE THESE WITH YOUR REAL FIREBASE CONFIG
const firebaseConfig = {
    apiKey: 'YOUR_API_KEY',
    authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
    projectId: 'YOUR_PROJECT_ID',
    storageBucket: 'YOUR_PROJECT_ID.firebasestorage.app',
    messagingSenderId: 'YOUR_SENDER_ID',
    appId: 'YOUR_APP_ID',
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore without IndexedDB persistence (crashes Expo)
let db;
try {
    db = getFirestore(app);
} catch (e) {
    console.error('Firebase Init Error:', e);
}

export { app, db };
