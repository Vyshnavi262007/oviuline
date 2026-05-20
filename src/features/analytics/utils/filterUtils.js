// ========================================
// OVULINE — Filter Utilities
// ========================================
// Client-side filtering for health reports.
// All O(n), single-pass.

/**
 * Apply all active filters to raw reports.
 * @param {Array} reports - Raw Firestore documents
 * @param {Object} filters - Active filter state
 * @returns {Array} Filtered reports
 */
export function applyFilters(reports, filters) {
    if (!reports || reports.length === 0) return [];
    if (!filters || Object.keys(filters).length === 0) return reports;

    return reports.filter(r => {
        if (filters.region && filters.region !== 'All' && r.region !== filters.region) return false;
        if (filters.district && filters.district !== 'All' && r.district !== filters.district) return false;
        if (filters.year && filters.year !== 'All' && r.year !== Number(filters.year)) return false;
        if (filters.month && filters.month !== 'All' && r.month !== Number(filters.month)) return false;
        if (filters.problemType && filters.problemType !== 'All' && r.problemType !== filters.problemType) return false;
        if (filters.severity && filters.severity !== 'All' && r.severity !== filters.severity) return false;
        if (filters.ageGroup && filters.ageGroup !== 'All' && r.ageGroup !== filters.ageGroup) return false;
        return true;
    });
}

/**
 * Default filter state.
 */
export const DEFAULT_FILTERS = {
    region: 'All',
    district: 'All',
    year: 'All',
    month: 'All',
    problemType: 'All',
    severity: 'All',
    ageGroup: 'All',
};

/**
 * Build filter options from raw data.
 * @param {Array} reports
 * @returns {Object} Filter options keyed by field name
 */
export function buildFilterOptions(reports) {
    const regions = new Set();
    const districts = new Set();
    const years = new Set();
    const months = new Set();
    const problemTypes = new Set();
    const severities = new Set();
    const ageGroups = new Set();

    for (let i = 0; i < reports.length; i++) {
        const r = reports[i];
        if (r.region) regions.add(r.region);
        if (r.district) districts.add(r.district);
        if (r.year) years.add(String(r.year));
        if (r.month) months.add(String(r.month));
        if (r.problemType) problemTypes.add(r.problemType);
        if (r.severity) severities.add(r.severity);
        if (r.ageGroup) ageGroups.add(r.ageGroup);
    }

    return {
        region: ['All', ...Array.from(regions).sort()],
        district: ['All', ...Array.from(districts).sort()],
        year: ['All', ...Array.from(years).sort().reverse()],
        month: ['All', ...Array.from(months).sort((a, b) => a - b)],
        problemType: ['All', ...Array.from(problemTypes).sort()],
        severity: ['All', ...Array.from(severities).sort()],
        ageGroup: ['All', ...Array.from(ageGroups).sort()],
    };
}

/**
 * Month number to short name.
 */
export const MONTH_NAMES = {
    1: 'Jan', 2: 'Feb', 3: 'Mar', 4: 'Apr', 5: 'May', 6: 'Jun',
    7: 'Jul', 8: 'Aug', 9: 'Sep', 10: 'Oct', 11: 'Nov', 12: 'Dec',
};
