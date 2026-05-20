// ========================================
// OVULINE — Health Report Service (Firestore)
// ========================================
// Production-grade analytics data layer.
// Every meaningful health interaction is stored for region-wise,
// district-wise, time-series, and government-level analytics.

import {
    collection,
    addDoc,
    query,
    where,
    orderBy,
    onSnapshot,
    getDocs,
    serverTimestamp,
    Timestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { getDeviceUserId } from './deviceService';

// ========================================
// CONSTANTS
// ========================================

const COLLECTION_NAME = 'healthReports';

/** Valid problem types */
export const PROBLEM_TYPES = [
    'PCOS', 'Anemia', 'Infection', 'Irregular',
    'HeavyBleeding', 'MissedPeriod', 'Cramps',
    'Fatigue', 'MoodDisorder', 'Other',
];

/** Valid severity levels */
export const SEVERITY_LEVELS = ['mild', 'moderate', 'severe'];

/** Valid module sources */
export const MODULE_SOURCES = ['period', 'comfort', 'emergency', 'community', 'voice', 'wellness'];

// ========================================
// AGE GROUP CLASSIFICATION
// ========================================

/**
 * Classifies age into standard demographic groups.
 * @param {number} age
 * @returns {string} Age group label
 */
export function classifyAgeGroup(age) {
    if (!age || typeof age !== 'number') return 'unknown';
    if (age <= 14) return 'under-15';
    if (age <= 20) return '15-20';
    if (age <= 30) return '21-30';
    if (age <= 40) return '31-40';
    if (age <= 50) return '41-50';
    return '50+';
}

// ========================================
// SAVE HEALTH REPORT
// ========================================

/**
 * Saves a health report to Firestore with full enrichment.
 *
 * @param {Object} data
 * @param {string} data.region       - State/region (e.g., "Karnataka")
 * @param {string} data.district     - District name (e.g., "Bangalore Urban")
 * @param {string} data.language     - App language code (e.g., "en", "hi", "ml", "ta")
 * @param {number} data.age          - User age
 * @param {string} data.problemType  - Issue type (PCOS, Anemia, Infection, etc.)
 * @param {string} data.severity     - mild | moderate | severe
 * @param {string} data.moduleSource - Which module triggered this (period, comfort, etc.)
 * @param {Object} [data.metadata]   - Optional additional data
 *
 * @returns {Promise<{success: boolean, reportId?: string, error?: string}>}
 */
export async function saveHealthReport(data) {
    try {
        const userId = await getDeviceUserId();
        const now = new Date();

        const report = {
            // User identity
            userId,

            // Location
            region: data.region || 'Unknown',
            district: data.district || 'Unknown',

            // Demographics
            language: data.language || 'en',
            age: data.age || 0,
            ageGroup: classifyAgeGroup(data.age),

            // Health data
            problemType: data.problemType || 'Other',
            severity: data.severity || 'mild',
            moduleSource: data.moduleSource || 'unknown',

            // Timestamps (explicit for fast queries)
            createdAt: serverTimestamp(),
            year: now.getFullYear(),
            month: now.getMonth() + 1, // 1-indexed
            day: now.getDate(),

            // Optional metadata
            ...(data.metadata ? { metadata: data.metadata } : {}),
        };

        const docRef = await addDoc(collection(db, COLLECTION_NAME), report);

        console.log('[ReportService] ✅ Report saved:', docRef.id);
        return { success: true, reportId: docRef.id };
    } catch (error) {
        console.error('[ReportService] ❌ Error saving report:', error);
        return { success: false, error: error.message };
    }
}

// ========================================
// REAL-TIME LISTENER
// ========================================

/**
 * Subscribes to real-time health report updates with composable filters.
 *
 * @param {Object} filters
 * @param {string} [filters.region]       - Filter by region
 * @param {string} [filters.district]     - Filter by district
 * @param {number} [filters.year]         - Filter by year
 * @param {number} [filters.month]        - Filter by month
 * @param {string} [filters.problemType]  - Filter by problem type
 * @param {string} [filters.severity]     - Filter by severity
 * @param {string} [filters.moduleSource] - Filter by module source
 * @param {string} [filters.ageGroup]     - Filter by age group
 * @param {Function} callback             - Called with array of reports on each update
 *
 * @returns {Function} Unsubscribe function — call this to stop listening
 */
export function listenToHealthReports(filters, callback) {
    try {
        const constraints = buildQueryConstraints(filters);
        const q = query(collection(db, COLLECTION_NAME), ...constraints);

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const reports = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                // Convert Firestore Timestamp to JS Date for convenience
                createdAt: doc.data().createdAt?.toDate?.() || null,
            }));
            callback(reports);
        }, (error) => {
            console.error('[ReportService] Listener error:', error);
            callback([], error);
        });

        return unsubscribe;
    } catch (error) {
        console.error('[ReportService] Error setting up listener:', error);
        return () => { }; // no-op unsubscribe
    }
}

// ========================================
// ONE-TIME QUERY
// ========================================

/**
 * Fetches health reports once (no real-time updates).
 * Use this for dashboard analytics where live updates aren't needed.
 *
 * @param {Object} filters - Same filter object as listenToHealthReports
 * @returns {Promise<{success: boolean, reports: Array, error?: string}>}
 */
export async function queryHealthReports(filters = {}) {
    try {
        const constraints = buildQueryConstraints(filters);
        const q = query(collection(db, COLLECTION_NAME), ...constraints);
        const snapshot = await getDocs(q);

        const reports = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            createdAt: doc.data().createdAt?.toDate?.() || null,
        }));

        return { success: true, reports };
    } catch (error) {
        console.error('[ReportService] Query error:', error);
        return { success: false, reports: [], error: error.message };
    }
}

// ========================================
// AGGREGATION HELPERS
// ========================================

/**
 * Aggregates reports by a given field (client-side).
 * @param {Array} reports - Array of report objects
 * @param {string} field  - Field to group by (e.g., 'problemType', 'region', 'ageGroup')
 * @returns {Object} Counts keyed by field value
 */
export function aggregateByField(reports, field) {
    const counts = {};
    reports.forEach(report => {
        const key = report[field] || 'Unknown';
        counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
}

/**
 * Aggregates reports by month for time-series charts.
 * @param {Array} reports
 * @returns {Object} Counts keyed by "YYYY-MM"
 */
export function aggregateByMonth(reports) {
    const counts = {};
    reports.forEach(report => {
        const key = `${report.year}-${String(report.month).padStart(2, '0')}`;
        counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
}

/**
 * Calculates severity distribution.
 * @param {Array} reports
 * @returns {{mild: number, moderate: number, severe: number}}
 */
export function severityDistribution(reports) {
    return {
        mild: reports.filter(r => r.severity === 'mild').length,
        moderate: reports.filter(r => r.severity === 'moderate').length,
        severe: reports.filter(r => r.severity === 'severe').length,
    };
}

// ========================================
// INTERNAL: QUERY BUILDER
// ========================================

/**
 * Builds Firestore query constraints from a filters object.
 * @param {Object} filters
 * @returns {Array} Array of Firestore query constraints
 */
function buildQueryConstraints(filters = {}) {
    const constraints = [];

    if (filters.region) constraints.push(where('region', '==', filters.region));
    if (filters.district) constraints.push(where('district', '==', filters.district));
    if (filters.year) constraints.push(where('year', '==', filters.year));
    if (filters.month) constraints.push(where('month', '==', filters.month));
    if (filters.problemType) constraints.push(where('problemType', '==', filters.problemType));
    if (filters.severity) constraints.push(where('severity', '==', filters.severity));
    if (filters.moduleSource) constraints.push(where('moduleSource', '==', filters.moduleSource));
    if (filters.ageGroup) constraints.push(where('ageGroup', '==', filters.ageGroup));
    if (filters.userId) constraints.push(where('userId', '==', filters.userId));

    // Default ordering: newest first
    constraints.push(orderBy('createdAt', 'desc'));

    return constraints;
}
