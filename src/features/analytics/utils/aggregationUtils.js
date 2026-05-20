// ========================================
// OVULINE — Aggregation Utilities
// ========================================
// O(n) aggregation functions for health report analytics.
// All functions take a filtered array of reports and return derived metrics.

/**
 * Count reports by a given field.
 * @param {Array} reports
 * @param {string} field
 * @returns {Object} { fieldValue: count, ... }
 */
export function countByField(reports, field) {
    const map = {};
    for (let i = 0; i < reports.length; i++) {
        const key = reports[i][field] || 'Unknown';
        map[key] = (map[key] || 0) + 1;
    }
    return map;
}

/**
 * Count reports by month key "YYYY-MM".
 * @param {Array} reports
 * @returns {Object} { "2026-01": 12, ... }
 */
export function countByMonth(reports) {
    const map = {};
    for (let i = 0; i < reports.length; i++) {
        const r = reports[i];
        const key = `${r.year}-${String(r.month).padStart(2, '0')}`;
        map[key] = (map[key] || 0) + 1;
    }
    return map;
}

/**
 * Get severity distribution counts.
 * @param {Array} reports
 * @returns {{ mild: number, moderate: number, severe: number }}
 */
export function severityDistribution(reports) {
    let mild = 0, moderate = 0, severe = 0;
    for (let i = 0; i < reports.length; i++) {
        const s = reports[i].severity;
        if (s === 'mild') mild++;
        else if (s === 'moderate') moderate++;
        else if (s === 'severe') severe++;
    }
    return { mild, moderate, severe };
}

/**
 * Get summary metrics for the dashboard cards.
 * @param {Array} reports
 * @returns {Object}
 */
export function getSummaryMetrics(reports) {
    const total = reports.length;
    if (total === 0) {
        return {
            total: 0, severeCases: 0, mostReportedIssue: '-',
            highestAgeGroup: '-', mostAffectedRegion: '-',
            growthPercent: 0, trendDirection: 'stable',
            avgPerMonth: 0, severityRatio: 0,
            top3Issues: [], ageGroupRiskIndex: {},
        };
    }

    // Severe cases
    let severeCases = 0;
    for (let i = 0; i < total; i++) {
        if (reports[i].severity === 'severe') severeCases++;
    }

    // Most reported issue
    const problemCounts = countByField(reports, 'problemType');
    const mostReportedIssue = getTopKey(problemCounts);

    // Highest age group
    const ageCounts = countByField(reports, 'ageGroup');
    const highestAgeGroup = getTopKey(ageCounts);

    // Most affected region
    const regionCounts = countByField(reports, 'region');
    const mostAffectedRegion = getTopKey(regionCounts);

    // Growth: current month vs previous
    const now = new Date();
    const curMonth = now.getMonth() + 1;
    const curYear = now.getFullYear();
    let curCount = 0, prevCount = 0;
    for (let i = 0; i < total; i++) {
        if (reports[i].year === curYear && reports[i].month === curMonth) curCount++;
        if (reports[i].year === curYear && reports[i].month === curMonth - 1) prevCount++;
        if (curMonth === 1 && reports[i].year === curYear - 1 && reports[i].month === 12) prevCount++;
    }
    const growthPercent = prevCount === 0 ? (curCount > 0 ? 100 : 0) : Math.round(((curCount - prevCount) / prevCount) * 100);

    // Trend direction
    const trendDirection = growthPercent > 5 ? 'increasing' : growthPercent < -5 ? 'decreasing' : 'stable';

    // Average per month
    const months = countByMonth(reports);
    const monthKeys = Object.keys(months);
    const avgPerMonth = monthKeys.length > 0 ? Math.round(total / monthKeys.length) : total;

    // Severity ratio
    const severityRatio = total > 0 ? Math.round((severeCases / total) * 100) : 0;

    // Top 3 issues
    const sorted = Object.entries(problemCounts).sort((a, b) => b[1] - a[1]);
    const top3Issues = sorted.slice(0, 3).map(([name, count]) => ({ name, count }));

    // Age group risk index (severe cases per age group)
    const ageGroupRiskIndex = {};
    for (let i = 0; i < total; i++) {
        const ag = reports[i].ageGroup || 'Unknown';
        if (!ageGroupRiskIndex[ag]) ageGroupRiskIndex[ag] = { total: 0, severe: 0 };
        ageGroupRiskIndex[ag].total++;
        if (reports[i].severity === 'severe') ageGroupRiskIndex[ag].severe++;
    }
    for (const ag in ageGroupRiskIndex) {
        const { total: t, severe: sv } = ageGroupRiskIndex[ag];
        ageGroupRiskIndex[ag].riskPct = t > 0 ? Math.round((sv / t) * 100) : 0;
    }

    return {
        total, severeCases, mostReportedIssue,
        highestAgeGroup, mostAffectedRegion,
        growthPercent, trendDirection,
        avgPerMonth, severityRatio,
        top3Issues, ageGroupRiskIndex,
    };
}

/**
 * Get unique values for a field (for filter dropdowns).
 * @param {Array} reports
 * @param {string} field
 * @returns {string[]}
 */
export function getUniqueValues(reports, field) {
    const set = new Set();
    for (let i = 0; i < reports.length; i++) {
        if (reports[i][field]) set.add(reports[i][field]);
    }
    return Array.from(set).sort();
}

/**
 * Sort object entries by value descending, return as array pairs.
 */
export function sortedEntries(obj) {
    return Object.entries(obj).sort((a, b) => b[1] - a[1]);
}

// Internal: get key with highest value
function getTopKey(map) {
    let topKey = '-', topVal = 0;
    for (const key in map) {
        if (map[key] > topVal) { topVal = map[key]; topKey = key; }
    }
    return topKey;
}
