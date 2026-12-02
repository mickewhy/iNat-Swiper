export const getObservationMedia = (observation) => [
    ...(observation?.photos || [])
        .filter(({ url }) => url)
        .map(({ id, url }) => ({ id, type: 'photo', url })),
    ...(observation?.sounds || [])
        .filter(({ file_url }) => file_url)
        .map(({ id, file_url }) => ({ id, type: 'sound', file_url })),
];

export const getLicenseDetails = (licenseCode) => {
    const code = licenseCode || 'all-rights-reserved';
    const creativeCommons = /^cc-by(?:-nc)?(?:-sa|-nd)?$/.test(code);
    const url = creativeCommons
        ? `https://creativecommons.org/licenses/${code.slice(3)}/4.0/`
        : code === 'cc0'
            ? 'https://creativecommons.org/publicdomain/zero/1.0/'
            : code === 'public-domain'
                ? 'https://creativecommons.org/publicdomain/mark/1.0/'
                : 'https://www.inaturalist.org/pages/help#licensing';
    return {
        rightsText: code === 'cc0' || code === 'public-domain'
            ? 'no rights reserved'
            : code === 'all-rights-reserved'
                ? 'all rights reserved'
                : 'some rights reserved',
        url,
    };
};

export const getAnnotationVoteChoice = (vote) => {
    if (vote === true || vote === 'up') return true;
    if (vote === false || vote === 'down') return false;
    return undefined;
};

export const getObservationProjectIds = (observation) => [
    ...(observation?.project_ids || []),
    ...(observation?.project_ids_with_curator_id || []),
    ...(observation?.project_ids_without_curator_id || []),
    ...(observation?.project_observations || []).map((association) => association.project_id),
    ...(observation?.non_traditional_projects || []).map((entry) => entry.project?.id),
].filter((id, index, ids) => (
    id != null && ids.findIndex((candidate) => Number(candidate) === Number(id)) === index
));

export const getObservationProjects = (observation) => [
    ...(observation?.projects || []),
    ...(observation?.project_observations || []).map((association) => association.project),
    ...(observation?.non_traditional_projects || []).map((entry) => entry.project),
].filter((project, index, projects) => project?.id
    && projects.findIndex((item) => item?.id === project.id) === index);

const isTaxonApplicable = (term, taxon) => {
    const taxonIds = new Set([
        ...(taxon?.ancestor_ids || []),
        ...(taxon?.id ? [taxon.id] : []),
    ].map(Number));
    const appliesTo = (term.taxon_ids || []).map(Number);
    const excludes = (term.excepted_taxon_ids || []).map(Number);
    const isExcluded = excludes.some((id) => taxonIds.has(id));
    const applies = appliesTo.length === 0
        || appliesTo.includes(1)
        || appliesTo.some((id) => taxonIds.has(id));
    return applies && !isExcluded;
};

export const getApplicableAnnotationValues = (term, taxon) => (term?.values || []).filter((value) => {
    const taxonIds = new Set([
        ...(taxon?.ancestor_ids || []),
        ...(taxon?.id ? [taxon.id] : []),
    ].map(Number));
    const appliesTo = (value.taxon_ids || []).map(Number);
    const excludes = (value.excepted_taxon_ids || []).map(Number);
    const isExcluded = excludes.some((id) => taxonIds.has(id));
    const applies = appliesTo.length === 0
        || appliesTo.includes(1)
        || appliesTo.some((id) => taxonIds.has(id));
    return applies && !isExcluded;
});

export const getPublicObservationCoordinates = (observation) => {
    if (!observation || observation.geoprivacy === 'private' || typeof observation.location !== 'string') {
        return null;
    }

    const [latitudeValue, longitudeValue] = observation.location.split(',');
    if (!latitudeValue || !longitudeValue) return null;

    const latitude = Number(latitudeValue);
    const longitude = Number(longitudeValue);
    if (
        !Number.isFinite(latitude)
        || !Number.isFinite(longitude)
        || latitude < -90
        || latitude > 90
        || longitude < -180
        || longitude > 180
    ) {
        return null;
    }

    return { latitude, longitude };
};

export { isTaxonApplicable };
