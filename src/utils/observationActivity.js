export const getIdentificationStatus = (identification) => {
    const categoryValue = identification.category || identification.status || '';
    const category = typeof categoryValue === 'string' ? categoryValue : '';
    const normalizedCategory = category.toLowerCase();
    const statuses = {
        leading: { label: 'Leading', icon: '\uE027', fontFamily: 'INatIcons', color: '#74ac00' },
        maverick: { label: 'Maverick', icon: '\uF0E7', fontFamily: 'FontAwesome', color: '#d9534f' },
        improving: { label: 'Improving', icon: '\uF091', fontFamily: 'FontAwesome', color: '#74ac00' },
        withdrawn: { label: 'ID Withdrawn', icon: '\uF05E', fontFamily: 'FontAwesome', color: '#333333' },
    };
    const status = statuses[normalizedCategory];

    return identification.current === true ? {
        label: category
            ? category.charAt(0).toUpperCase() + category.slice(1)
            : 'Identification',
        icon: status?.icon || '•',
        fontFamily: status?.fontFamily,
        color: status?.color || '#777',
    } : { label: 'Withdrawn', icon: '\uF05E', fontFamily: 'FontAwesome', color: '#333333' };
};

export const formatIdentificationDate = (date) => {
    if (!date) return 'Date unavailable';
    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return 'Date unavailable';

    const elapsedSeconds = (parsedDate.getTime() - Date.now()) / 1000;
    const intervals = [
        { unit: 'year', seconds: 60 * 60 * 24 * 365 },
        { unit: 'month', seconds: 60 * 60 * 24 * 30 },
        { unit: 'week', seconds: 60 * 60 * 24 * 7 },
        { unit: 'day', seconds: 60 * 60 * 24 },
        { unit: 'hour', seconds: 60 * 60 },
        { unit: 'minute', seconds: 60 },
        { unit: 'second', seconds: 1 },
    ];
    const unitLabels = {
        year: 'y',
        month: 'mo',
        week: 'w',
        day: 'd',
        hour: 'h',
        minute: 'm',
        second: 's',
    };

    for (const interval of intervals) {
        if (Math.abs(elapsedSeconds) >= interval.seconds || interval.unit === 'second') {
            const amount = Math.round(Math.abs(elapsedSeconds) / interval.seconds);
            return `${amount}${unitLabels[interval.unit]} ago`;
        }
    }

    return 'Date unavailable';
};

export const getActivityTimeline = (identifications, comments) => [
    ...identifications.map(item => ({ ...item, activityType: 'identification' })),
    ...comments.map(item => ({ ...item, activityType: 'comment' })),
].sort((a, b) => {
    const dateA = Date.parse(a.created_at);
    const dateB = Date.parse(b.created_at);
    const hasDateA = Number.isFinite(dateA);
    const hasDateB = Number.isFinite(dateB);

    if (!hasDateA && !hasDateB) return 0;
    if (!hasDateA) return 1;
    if (!hasDateB) return -1;
    return dateA - dateB;
});
