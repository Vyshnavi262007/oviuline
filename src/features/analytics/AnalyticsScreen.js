// ========================================
// OVULINE — Rural Women Health Intelligence Dashboard
// ========================================
// Real-time analytics powered by Firestore onSnapshot.
// Includes Demo Mode for preview when no Firestore data exists.
// Role-protected: only ASHA workers and admins can access.

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZES, RADIUS } from '../../theme';

// Utils
import { applyFilters, DEFAULT_FILTERS, buildFilterOptions } from './utils/filterUtils';
import { countByField, countByMonth, severityDistribution, getSummaryMetrics } from './utils/aggregationUtils';

// Components
import DashboardHeader from './components/DashboardHeader';
import FiltersSection from './components/FiltersSection';
import StatsSummaryCards from './components/StatsSummaryCards';
import ProblemDistributionChart from './components/ProblemDistributionChart';
import AgeGroupChart from './components/AgeGroupChart';
import SeverityChart from './components/SeverityChart';
import MonthlyTrendChart from './components/MonthlyTrendChart';
import RegionComparisonChart from './components/RegionComparisonChart';
import LoadingState from './components/LoadingState';
import EmptyState from './components/EmptyState';

const ALLOWED_ROLES = ['asha', 'admin'];

// ========================================
// DEMO DATA GENERATOR
// ========================================
function generateDemoData() {
    const regions = ['Wayanad', 'Malappuram', 'Idukki', 'Palakkad', 'Kozhikode', 'Thrissur', 'Kannur'];
    const districts = ['Block A', 'Block B', 'Block C', 'Block D'];
    const problems = ['Cramps', 'Heavy Bleeding', 'Irregular Cycle', 'Missed Period', 'Back Pain', 'Fatigue', 'Dizziness', 'Nausea'];
    const severities = ['mild', 'moderate', 'severe'];
    const ageGroups = ['10-14', '15-19', '20-24', '25-29', '30-34', '35-39', '40+'];
    const languages = ['ml', 'hi', 'ta', 'en'];
    const modules = ['voice_elevenlabs', 'symptom_form', 'asha_report'];

    const data = [];
    for (let i = 0; i < 250; i++) {
        const month = Math.floor(Math.random() * 12) + 1;
        const year = Math.random() > 0.3 ? 2026 : 2025;
        data.push({
            id: `demo_${i}`,
            region: regions[Math.floor(Math.random() * regions.length)],
            district: districts[Math.floor(Math.random() * districts.length)],
            language: languages[Math.floor(Math.random() * languages.length)],
            age: Math.floor(Math.random() * 30) + 12,
            ageGroup: ageGroups[Math.floor(Math.random() * ageGroups.length)],
            problemType: problems[Math.floor(Math.random() * problems.length)],
            severity: severities[Math.floor(Math.random() * 3)],
            moduleSource: modules[Math.floor(Math.random() * modules.length)],
            year, month,
            day: Math.floor(Math.random() * 28) + 1,
        });
    }
    return data;
}

export default function AnalyticsScreen({ navigation }) {
    // === State ===
    const [rawReports, setRawReports] = useState(() => generateDemoData());
    const [filters, setFilters] = useState({ ...DEFAULT_FILTERS });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [authorized, setAuthorized] = useState(null);
    const [refreshing, setRefreshing] = useState(false);
    const [lastUpdated, setLastUpdated] = useState('DEMO');
    const [showFilters, setShowFilters] = useState(false);
    const [demoMode, setDemoMode] = useState(true);

    // ========================================
    // ROLE CHECK
    // ========================================
    useEffect(() => {
        checkAuthorization();
    }, []);

    const checkAuthorization = async () => {
        try {
            const role = await AsyncStorage.getItem('ovuline_user_role');
            setAuthorized(ALLOWED_ROLES.includes(role));
        } catch {
            setAuthorized(false);
        }
    };

    // ========================================
    // FIRESTORE REAL-TIME LISTENER
    // ========================================
    useEffect(() => {
        if (authorized !== true) return;
        if (demoMode) return; // Skip Firestore in demo mode

        let unsubscribe = null;

        const connectFirestore = async () => {
            try {
                // Dynamic import to avoid crash if Firebase isn't configured
                const { collection, onSnapshot, orderBy, query } = await import('firebase/firestore');
                const { db } = await import('../../services/firebase');

                if (!db) throw new Error('Firebase not configured');

                const q = query(collection(db, 'healthReports'), orderBy('createdAt', 'desc'));
                unsubscribe = onSnapshot(q,
                    (snapshot) => {
                        const reports = snapshot.docs.map(doc => {
                            const d = doc.data();
                            const { userId, ...rest } = d;
                            return { id: doc.id, ...rest };
                        });
                        setRawReports(reports);
                        setLastUpdated(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
                        setLoading(false);
                        setRefreshing(false);
                        setError(null);
                    },
                    (err) => {
                        console.log('[Analytics] Firestore error:', err.message);
                        // Auto-fallback to demo mode
                        loadDemoData();
                    }
                );
            } catch (e) {
                console.log('[Analytics] Firebase not available:', e.message);
                // Auto-fallback to demo mode
                loadDemoData();
            }
        };

        connectFirestore();
        return () => { if (unsubscribe) unsubscribe(); };
    }, [authorized, demoMode]);

    // ========================================
    // DEMO DATA
    // ========================================
    const loadDemoData = useCallback(() => {
        setDemoMode(true);
        setRawReports(generateDemoData());
        setLastUpdated('DEMO');
        setLoading(false);
        setError(null);
        setRefreshing(false);
    }, []);

    // ========================================
    // DERIVED DATA (all memoized)
    // ========================================
    const filterOptions = useMemo(() => buildFilterOptions(rawReports), [rawReports]);
    const filteredReports = useMemo(() => applyFilters(rawReports, filters), [rawReports, filters]);
    const summaryMetrics = useMemo(() => getSummaryMetrics(filteredReports), [filteredReports]);
    const problemData = useMemo(() => countByField(filteredReports, 'problemType'), [filteredReports]);
    const ageGroupData = useMemo(() => countByField(filteredReports, 'ageGroup'), [filteredReports]);
    const severityData = useMemo(() => severityDistribution(filteredReports), [filteredReports]);
    const monthlyData = useMemo(() => countByMonth(filteredReports), [filteredReports]);
    const regionData = useMemo(() => countByField(filteredReports, 'region'), [filteredReports]);

    // ========================================
    // CALLBACKS
    // ========================================
    const handleFilterChange = useCallback((field, value) => {
        setFilters(prev => ({ ...prev, [field]: value }));
    }, []);

    const handleResetFilters = useCallback(() => {
        setFilters({ ...DEFAULT_FILTERS });
    }, []);

    const handleRefresh = useCallback(() => {
        setRefreshing(true);
        if (demoMode) {
            setRawReports(generateDemoData());
            setTimeout(() => setRefreshing(false), 500);
        } else {
            setTimeout(() => setRefreshing(false), 1000);
        }
    }, [demoMode]);

    // ========================================
    // UNAUTHORIZED STATE
    // ========================================
    if (authorized === null) return <LoadingState />;
    if (authorized === false) {
        return (
            <SafeAreaView style={s.safe}>
                <View style={s.restricted}>
                    <Ionicons name="lock-closed" size={64} color={COLORS.textTertiary} />
                    <Text style={s.restrictedTitle}>Restricted Access</Text>
                    <Text style={s.restrictedSub}>This dashboard is available only to authorized ASHA workers and administrators.</Text>
                    <TouchableOpacity style={s.primaryBtn} onPress={() => navigation.goBack()}>
                        <Text style={s.primaryBtnText}>Go Back</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        );
    }

    // ========================================
    // ERROR STATE
    // ========================================
    if (error && !demoMode) {
        return (
            <SafeAreaView style={s.safe}>
                <DashboardHeader onBack={() => navigation.goBack()} totalReports={0} />
                <View style={s.restricted}>
                    <Ionicons name="cloud-offline" size={64} color={COLORS.textTertiary} />
                    <Text style={s.restrictedTitle}>Connection Error</Text>
                    <Text style={s.restrictedSub}>{error}</Text>
                    <TouchableOpacity style={s.primaryBtn} onPress={loadDemoData}>
                        <Text style={s.primaryBtnText}>Load Demo Data</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[s.primaryBtn, { backgroundColor: COLORS.surfaceAlt, marginTop: 8 }]} onPress={handleRefresh}>
                        <Text style={[s.primaryBtnText, { color: COLORS.text }]}>Retry</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        );
    }

    // ========================================
    // RENDER
    // ========================================
    return (
        <SafeAreaView style={s.safe}>
            <DashboardHeader
                onBack={() => navigation.goBack()}
                totalReports={filteredReports.length}
                lastUpdated={lastUpdated}
            />

            {loading ? (
                <LoadingState />
            ) : rawReports.length === 0 ? (
                <View style={s.restricted}>
                    <EmptyState />
                    <TouchableOpacity style={s.primaryBtn} onPress={loadDemoData}>
                        <Ionicons name="bar-chart" size={16} color="#FFF" />
                        <Text style={s.primaryBtnText}> Load Demo Data</Text>
                    </TouchableOpacity>
                </View>
            ) : (
                <ScrollView
                    style={s.scroll}
                    contentContainerStyle={s.scrollContent}
                    showsVerticalScrollIndicator={false}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[COLORS.primary]} />}
                >
                    {/* Demo Mode Banner */}
                    {demoMode && (
                        <View style={s.demoBanner}>
                            <Ionicons name="flask" size={14} color="#FF9800" />
                            <Text style={s.demoText}>Demo Mode — Showing sample data (250 reports)</Text>
                        </View>
                    )}

                    {/* Filter Toggle */}
                    <TouchableOpacity style={s.filterToggle} onPress={() => setShowFilters(!showFilters)} activeOpacity={0.7}>
                        <Ionicons name="filter" size={16} color={COLORS.primary} />
                        <Text style={s.filterToggleText}>{showFilters ? 'Hide Filters' : 'Show Filters'}</Text>
                        <View style={s.filterCount}>
                            <Text style={s.filterCountText}>{Object.values(filters).filter(v => v !== 'All').length}</Text>
                        </View>
                        <Ionicons name={showFilters ? 'chevron-up' : 'chevron-down'} size={16} color={COLORS.textTertiary} />
                    </TouchableOpacity>

                    {/* Filters */}
                    {showFilters && (
                        <FiltersSection
                            filters={filters}
                            filterOptions={filterOptions}
                            onFilterChange={handleFilterChange}
                            onReset={handleResetFilters}
                        />
                    )}

                    {/* Summary Cards */}
                    <StatsSummaryCards metrics={summaryMetrics} />

                    {/* Charts */}
                    <ProblemDistributionChart data={problemData} />
                    <SeverityChart data={severityData} />
                    <AgeGroupChart data={ageGroupData} />
                    <MonthlyTrendChart data={monthlyData} />
                    <RegionComparisonChart data={regionData} />

                    <View style={{ height: 40 }} />
                </ScrollView>
            )}
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    safe: { flex: 1, backgroundColor: COLORS.background },
    scroll: { flex: 1 },
    scrollContent: { paddingBottom: 20 },
    filterToggle: { flexDirection: 'row', alignItems: 'center', marginHorizontal: SPACING.lg, marginTop: SPACING.md, backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.borderLight, gap: 6 },
    filterToggleText: { flex: 1, fontSize: FONT_SIZES.sm, fontWeight: '600', color: COLORS.primary },
    filterCount: { backgroundColor: COLORS.primary, borderRadius: 10, width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
    filterCountText: { fontSize: 10, fontWeight: '800', color: '#FFF' },
    restricted: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: SPACING.xl },
    restrictedTitle: { fontSize: FONT_SIZES.xl, fontWeight: '800', color: COLORS.text, marginTop: SPACING.lg },
    restrictedSub: { fontSize: FONT_SIZES.sm, color: COLORS.textTertiary, textAlign: 'center', marginTop: SPACING.sm, lineHeight: 20 },
    primaryBtn: { flexDirection: 'row', alignItems: 'center', marginTop: SPACING.xl, backgroundColor: COLORS.primary, borderRadius: RADIUS.lg, paddingVertical: SPACING.md, paddingHorizontal: SPACING.xl },
    primaryBtnText: { fontSize: FONT_SIZES.md, fontWeight: '700', color: '#FFF' },
    demoBanner: { flexDirection: 'row', alignItems: 'center', marginHorizontal: SPACING.lg, marginTop: SPACING.md, backgroundColor: '#FFF8E1', borderRadius: RADIUS.md, padding: SPACING.sm, gap: 6, borderWidth: 1, borderColor: '#FFE082' },
    demoText: { fontSize: FONT_SIZES.xs, fontWeight: '600', color: '#F57F17' },
});
