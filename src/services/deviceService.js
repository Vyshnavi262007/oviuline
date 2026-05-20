// ========================================
// OVULINE — Persistent Device Identity Service
// ========================================
// Generates a UUID once per device and stores it in AsyncStorage.
// Subsequent calls return the same ID — ensuring persistent user tracking
// across app restarts without requiring authentication.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { v4 as uuidv4 } from 'uuid';

const DEVICE_ID_KEY = 'ovuline_device_uuid';
let cachedDeviceId = null;

/**
 * Returns the persistent device-based user ID.
 * Generates a new UUID on first launch, then reuses it forever.
 * @returns {Promise<string>} Unique device identifier
 */
export async function getDeviceUserId() {
    // Return cached value if available (avoids async overhead)
    if (cachedDeviceId) return cachedDeviceId;

    try {
        const stored = await AsyncStorage.getItem(DEVICE_ID_KEY);
        if (stored) {
            cachedDeviceId = stored;
            return stored;
        }

        // First launch — generate new UUID
        const newId = uuidv4();
        await AsyncStorage.setItem(DEVICE_ID_KEY, newId);
        cachedDeviceId = newId;
        return newId;
    } catch (error) {
        console.error('[DeviceService] Error getting device ID:', error);
        // Fallback: generate a temporary ID (won't persist if storage fails)
        const fallback = 'temp_' + uuidv4();
        cachedDeviceId = fallback;
        return fallback;
    }
}

/**
 * Clears the cached device ID (useful for testing).
 */
export function clearDeviceIdCache() {
    cachedDeviceId = null;
}
