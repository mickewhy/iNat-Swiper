import AsyncStorage from '@react-native-async-storage/async-storage';
import { createSwipeDeck, SwipeDeckMotion } from '@react-native-motion-kit/swipe-deck';
import axios from 'axios';
import { useFonts } from 'expo-font';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as Linking from 'expo-linking';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, Keyboard, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import ObservationCard from '../components/ObservationCard';
import ObservationMap from '../components/ObservationMap';
import TaxonSearch from '../components/TaxonSearch';

const PAGE_SIZE = 30;
const PREFETCH_THRESHOLD = 8;
const ObservationDeck = createSwipeDeck({
    motion: SwipeDeckMotion.tinder({
        nextScale: 0.94,
        nextTranslateY: Platform.OS === 'ios' ? 40 : 60,
        dismiss: { threshold: 50 },
    }),
});
const inatIconsFont = require('../../assets/fonts/inaturalisticons.ttf');
const fontAwesomeFont = require('../../assets/fonts/fontawesome-webfont.ttf');
const INAT_API_URL = 'https://api.inaturalist.org/v1';

function SwipeFeedbackOverlay({ direction, progress, fontsLoaded }) {
    const leftOpacity = useAnimatedStyle(() => ({
        opacity: direction.value === -1 ? Math.min(0.25 + progress.value * 2, 0.85) : 0,
    }));
    const rightOpacity = useAnimatedStyle(() => ({
        opacity: direction.value === 1 ? Math.min(0.25 + progress.value * 2, 0.85) : 0,
    }));

    return (
        <View pointerEvents="none" style={styles.swipeFeedbackOverlay}>
            <Animated.View style={[styles.swipeFeedbackSide, styles.swipeFeedbackLeft, leftOpacity]}>
                <LinearGradient
                    colors={['rgba(55, 55, 55, 0.5)', 'rgba(55, 55, 55, 0)']}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={[styles.swipeFeedbackGradient, styles.swipeFeedbackLeft]}
                />
                <View style={[styles.swipeFeedbackLabel, styles.swipeFeedbackLabelLeft]}>
                    <Text style={[
                        styles.swipeFeedbackIcon,
                        fontsLoaded ? styles.swipeFeedbackFontAwesome : styles.swipeFeedbackIconFallback,
                    ]}>
                        {fontsLoaded ? '\uF06E' : '◉'}
                    </Text>
                    <Text style={styles.swipeFeedbackText}>Mark as reviewed</Text>
                </View>
            </Animated.View>
            <Animated.View style={[styles.swipeFeedbackSide, styles.swipeFeedbackRight, rightOpacity]}>
                <LinearGradient
                    colors={['rgba(116, 172, 0, 0)', 'rgba(116, 172, 0, 0.5)']}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={[styles.swipeFeedbackGradient, styles.swipeFeedbackRight]}
                />
                <View style={[styles.swipeFeedbackLabel, styles.swipeFeedbackLabelRight]}>
                    <Text style={[
                        styles.swipeFeedbackIcon,
                        fontsLoaded ? styles.swipeFeedbackInatIcon : styles.swipeFeedbackIconFallback,
                    ]}>
                        {fontsLoaded ? '\uE008' : 'ID'}
                    </Text>
                    <Text style={styles.swipeFeedbackText}>Suggest an identification</Text>
                </View>
            </Animated.View>
        </View>
    );
}

const getApiErrorMessage = (error) => {
    const responseData = error?.response?.data;
    const messages = responseData?.errors || responseData?.error;
    if (Array.isArray(messages)) return messages.join(', ');
    if (typeof messages === 'string') return messages;
    return error?.message || 'The request could not be completed.';
};

const getLicenseDetails = (licenseCode) => {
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

const getAnnotationVoteChoice = (vote) => {
    if (vote === true || vote === 'up') return true;
    if (vote === false || vote === 'down') return false;
    return undefined;
};

const getObservationProjectIds = (observation) => [
    ...(observation?.project_ids || []),
    ...(observation?.project_ids_with_curator_id || []),
    ...(observation?.project_ids_without_curator_id || []),
    ...(observation?.project_observations || []).map((association) => association.project_id),
    ...(observation?.non_traditional_projects || []).map((entry) => entry.project?.id),
].filter((id, index, ids) => (
    id != null && ids.findIndex((candidate) => Number(candidate) === Number(id)) === index
));

const getObservationProjects = (observation) => [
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

const getApplicableAnnotationValues = (term, taxon) => (term?.values || []).filter((value) => {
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

const getPublicObservationCoordinates = (observation) => {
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

const getIdentificationStatus = (identification) => {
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

const formatIdentificationDate = (date) => {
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

const getActivityTimeline = (identifications, comments) => [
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

export default function SwiperScreen({ filters, onOpenFilters }) {
    const [fontsLoaded, fontError] = useFonts({
        INatIcons: inatIconsFont,
        FontAwesome: fontAwesomeFont,
    });
    const swipeInteraction = ObservationDeck.useDeckInteraction();
    const [observations, setObservations] = useState([]);
    const [photoIndexes, setPhotoIndexes] = useState({});
    const [observationsError, setObservationsError] = useState(false);
    const [token, setToken] = useState(null);
    const [loading, setLoading] = useState(true);
    const observationsRef = useRef([]);
    const pageRef = useRef(0);
    const fetchingMoreRef = useRef(false);
    const hasMoreRef = useRef(true);
    const requestIdRef = useRef(0);
    const mountedRef = useRef(false);
    const identificationRequestIdRef = useRef(0);
    const identificationCacheRef = useRef(new Map());
    const identificationListRef = useRef(null);
    const identificationListHeightRef = useRef(0);
    const identificationListOffsetRef = useRef(0);
    const keyboardScrollAnchorRef = useRef(null);
    const detailsRequestIdRef = useRef(0);
    const projectSearchRequestIdRef = useRef(0);

    // State for the Modal and IDs
    const [modalVisible, setModalVisible] = useState(false);
    const [mapModalVisible, setMapModalVisible] = useState(false);
    const [detailsModalVisible, setDetailsModalVisible] = useState(false);
    const [activeObs, setActiveObs] = useState(null);
    const [identifications, setIdentifications] = useState([]);
    const [observationComments, setObservationComments] = useState([]);
    const [identificationsLoading, setIdentificationsLoading] = useState(false);
    const [identificationsError, setIdentificationsError] = useState(false);
    const [identificationSubmitting, setIdentificationSubmitting] = useState(false);
    const [taxonResultsVisible, setTaxonResultsVisible] = useState(false);
    const [favoritedObservationIds, setFavoritedObservationIds] = useState({});
    const [favoriteActionId, setFavoriteActionId] = useState(null);
    const [commentExpanded, setCommentExpanded] = useState(false);
    const [selectedTaxon, setSelectedTaxon] = useState(null);
    const [comment, setComment] = useState('');
    const [detailsObservation, setDetailsObservation] = useState(null);
    const [detailsLoading, setDetailsLoading] = useState(false);
    const [detailsError, setDetailsError] = useState('');
    const [annotationTerms, setAnnotationTerms] = useState([]);
    const [annotationTermsError, setAnnotationTermsError] = useState('');
    const [annotationAttributeId, setAnnotationAttributeId] = useState(null);
    const [annotationValueId, setAnnotationValueId] = useState(null);
    const [showAttributeOptions, setShowAttributeOptions] = useState(false);
    const [showValueOptions, setShowValueOptions] = useState(false);
    const [annotationActionId, setAnnotationActionId] = useState(null);
    const [annotationError, setAnnotationError] = useState('');
    const [annotationSubmitting, setAnnotationSubmitting] = useState(false);
    const [currentUserId, setCurrentUserId] = useState(null);
    const [projects, setProjects] = useState([]);
    const [observationProjectsError, setObservationProjectsError] = useState('');
    const [userProjectResults, setUserProjectResults] = useState([]);
    const [projectsLoading, setProjectsLoading] = useState(false);
    const [projectsError, setProjectsError] = useState('');
    const [projectQuery, setProjectQuery] = useState('');
    const [projectActionId, setProjectActionId] = useState(null);
    const [projectActionError, setProjectActionError] = useState('');
    const [userAddedProjectAssociations, setUserAddedProjectAssociations] = useState({});
    const [copyrightLinkError, setCopyrightLinkError] = useState('');
    const activePhotos = activeObs?.photos || [];
    const activePhotoIndex = Math.min(
        photoIndexes[activeObs?.id] || 0,
        Math.max(activePhotos.length - 1, 0)
    );
    const activeObsCoordinates = getPublicObservationCoordinates(activeObs);
    const selectedAnnotationTerm = annotationTerms.find(
        (term) => Number(term.id) === Number(annotationAttributeId)
    );
    const selectedAnnotationValue = getApplicableAnnotationValues(
        selectedAnnotationTerm,
        detailsObservation?.taxon
    ).find(
        (value) => Number(value.id) === Number(annotationValueId)
    );
    const availableAnnotationTerms = annotationTerms.filter(
        (term) => isTaxonApplicable(term, detailsObservation?.taxon)
            && getApplicableAnnotationValues(term, detailsObservation?.taxon).length > 0
    );
    const swiperCards = useMemo(
        () => observations.map((observation) => ({
            id: observation.id,
            photos: (observation.photos || []).map(({ url }) => ({ url })),
            taxon: observation.taxon && {
                preferred_common_name: observation.taxon.preferred_common_name,
                name: observation.taxon.name,
            },
            species_guess: observation.species_guess,
            user: observation.user && { login: observation.user.login },
            identificationCount: observation.identifications?.length || 0,
            photoIndex: photoIndexes[observation.id] || 0,
        })),
        [observations, photoIndexes]
    );

    useEffect(() => {
        if (fontError) {
            console.error('Failed to load iNaturalist icon font:', fontError);
        }
    }, [fontError]);

    useEffect(() => {
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
            requestIdRef.current += 1;
        };
    }, []);

    useEffect(() => {
        if (!modalVisible || !commentExpanded) return undefined;

        const subscription = Keyboard.addListener('keyboardDidShow', () => {
            if (!keyboardScrollAnchorRef.current) return;
            keyboardScrollAnchorRef.current.keyboardShown = true;
            requestAnimationFrame(() => requestAnimationFrame(() => {
                const anchor = keyboardScrollAnchorRef.current;
                if (!anchor?.keyboardShown) return;
                const heightChange = anchor.height - identificationListHeightRef.current;
                const offset = Math.max(anchor.offset + heightChange, 0);
                identificationListRef.current?.scrollTo({ y: offset, animated: false });
                identificationListOffsetRef.current = offset;
                keyboardScrollAnchorRef.current = null;
            }));
        });

        return () => subscription.remove();
    }, [modalVisible, commentExpanded]);

    const handleComposerFocus = () => {
        keyboardScrollAnchorRef.current = {
            height: identificationListHeightRef.current,
            offset: identificationListOffsetRef.current,
        };
        setCommentExpanded(true);
    };

    const fetchObservations = useCallback(async (apiToken, page, append, requestId) => {
        try {
            if (!append) {
                setLoading(true);
                setObservationsError(false);
                setObservations([]);
                setPhotoIndexes({});
            }

            const requestParams = { reviewed: false, per_page: PAGE_SIZE, page, ...filters };
            const url = new URL('https://api.inaturalist.org/v1/observations');
            Object.keys(requestParams).forEach(key => url.searchParams.append(key, requestParams[key]));
            console.log("Fetching from URL:", url.toString());
            const response = await axios.get('https://api.inaturalist.org/v1/observations', {
                params: requestParams,
                headers: { Authorization: apiToken },
                timeout: 20000,
            });
            if (!mountedRef.current || requestId !== requestIdRef.current) return;

            const results = response.data.results;
            hasMoreRef.current = results.length === PAGE_SIZE;
            pageRef.current = page;

            if (append) {
                const updatedObservations = [...observationsRef.current, ...results];
                observationsRef.current = updatedObservations;
                setObservations(updatedObservations);
            } else {
                observationsRef.current = results;
                setObservations(results);
            }
        } catch (error) {
            console.error("Error fetching observations:", error);
            if (!append && mountedRef.current && requestId === requestIdRef.current) {
                setObservationsError(true);
            }
        } finally {
            if (mountedRef.current && requestId === requestIdRef.current) {
                if (!append) setLoading(false);
                if (append) fetchingMoreRef.current = false;
            }
        }
    }, [filters]);

    const setupApp = useCallback(async (requestId) => {
        const savedToken = await AsyncStorage.getItem('iNatToken');
        if (!mountedRef.current || requestId !== requestIdRef.current) return;
        setToken(savedToken);
        if (savedToken) {
            fetchObservations(savedToken, 1, false, requestId);
        } else {
            setLoading(false);
        }
    }, [fetchObservations]);

    useEffect(() => {
        requestIdRef.current += 1;
        const requestId = requestIdRef.current;
        pageRef.current = 0;
        fetchingMoreRef.current = false;
        hasMoreRef.current = true;
        observationsRef.current = [];
        setupApp(requestId);
        return () => {
            requestIdRef.current += 1;
        };
    }, [filters, setupApp]);

    const loadMoreObservations = () => {
        if (!token || !hasMoreRef.current) return;
        if (fetchingMoreRef.current) return;

        fetchingMoreRef.current = true;
        fetchObservations(token, pageRef.current + 1, true, requestIdRef.current);
    };

    const handleSwipe = (index) => {
        if (index >= observationsRef.current.length - PREFETCH_THRESHOLD) {
            loadMoreObservations();
        }
    };

    const handleSwipeLeft = async (index) => {
        const obs = observations[index];
        try {
            await axios.post(
                `https://api.inaturalist.org/v1/observations/${obs.id}/review`,
                {},
                { headers: { Authorization: token } }
            );
            console.log(`Marked ${obs.id} as reviewed.`);
        } catch (error) {
            console.error("Failed to mark as reviewed:", error);
        }
    };

    const toggleObservationFavorite = async () => {
        if (!activeObs || !token || favoriteActionId) return;
        const observationId = String(activeObs.id);
        const isFavorited = !!favoritedObservationIds[observationId];

        setFavoriteActionId(observationId);
        try {
            if (isFavorited) {
                await axios.delete(
                    `${INAT_API_URL}/observations/${observationId}/unfave`,
                    { headers: { Authorization: token } }
                );
            } else {
                await axios.post(
                    `${INAT_API_URL}/observations/${observationId}/fave`,
                    {},
                    { headers: { Authorization: token } }
                );
            }
            setFavoritedObservationIds((currentIds) => ({
                ...currentIds,
                [observationId]: !isFavorited,
            }));
        } catch (error) {
            console.error('Failed to update observation favorite:', error);
        } finally {
            setFavoriteActionId(null);
        }
    };

    const handleSwipeRight = async (index) => {
        const obs = observations[index];
        console.log(`Wants to ID observation: ${obs.id}`);
        const requestId = ++identificationRequestIdRef.current;
        setActiveObs(obs);
        setModalVisible(true);
        setIdentificationSubmitting(false);
        setSelectedTaxon(null);
        setComment('');
        setCommentExpanded(false);
        setIdentificationsError(false);

        const observationId = String(obs.id);
        const cachedHistory = identificationCacheRef.current.get(observationId);
        if (cachedHistory) {
            setIdentifications(cachedHistory.identifications);
            setObservationComments(cachedHistory.comments);
            setIdentificationsLoading(false);
        } else if (Array.isArray(obs.identifications) && Array.isArray(obs.comments)) {
            const history = {
                identifications: obs.identifications,
                comments: obs.comments,
            };
            identificationCacheRef.current.set(observationId, history);
            setIdentifications(history.identifications);
            setObservationComments(history.comments);
            setIdentificationsLoading(false);
        } else {
            setIdentifications([]);
            setObservationComments([]);
            setIdentificationsLoading(true);
            fetchIdentificationHistory(obs, requestId);
        }
    };

    const fetchIdentificationHistory = async (observation, requestId) => {
        try {
            const response = await axios.get(
                `https://api.inaturalist.org/v1/observations/${observation.id}`,
                { headers: { Authorization: token } }
            );
            if (!mountedRef.current || requestId !== identificationRequestIdRef.current) return;

            const detailedObservation = Array.isArray(response.data?.results)
                ? response.data.results[0]
                : response.data;
            if (
                !Array.isArray(detailedObservation?.identifications)
                || !Array.isArray(detailedObservation?.comments)
            ) {
                throw new Error(`Comment and identification history missing for observation ${observation.id}`);
            }

            const history = {
                identifications: detailedObservation.identifications,
                comments: detailedObservation.comments,
            };
            identificationCacheRef.current.set(String(observation.id), history);
            setIdentifications(history.identifications);
            setObservationComments(history.comments);
        } catch (error) {
            if (!mountedRef.current || requestId !== identificationRequestIdRef.current) return;
            console.error('Failed to fetch identification history:', error);
            setIdentificationsError(true);
        } finally {
            if (mountedRef.current && requestId === identificationRequestIdRef.current) {
                setIdentificationsLoading(false);
            }
        }
    };

    const loadObservationDetails = async (observation) => {
        const requestId = ++detailsRequestIdRef.current;
        setDetailsModalVisible(true);
        setDetailsObservation(observation);
        setDetailsLoading(true);
        setDetailsError('');
        setAnnotationTerms([]);
        setAnnotationTermsError('');
        setAnnotationError('');
        setCopyrightLinkError('');
        setProjectsError('');
        setObservationProjectsError('');
        setProjectActionError('');
        setCurrentUserId(null);
        setProjects([]);
        setUserProjectResults([]);
        setProjectQuery('');
        setAnnotationAttributeId(null);
        setAnnotationValueId(null);
        setShowAttributeOptions(false);
        setShowValueOptions(false);

        try {
            const response = await axios.get(
                `${INAT_API_URL}/observations/${observation.id}`,
                {
                    headers: { Authorization: token },
                    params: { include_new_projects: true },
                }
            );
            if (!mountedRef.current || requestId !== detailsRequestIdRef.current) return;

            const detailedObservation = Array.isArray(response.data?.results)
                ? response.data.results[0]
                : response.data;
            if (!detailedObservation?.id) {
                throw new Error('Observation details were not returned by iNaturalist.');
            }
            setDetailsObservation(detailedObservation);

            const observationProjects = getObservationProjects(detailedObservation);
            setProjects(observationProjects);
            const knownProjectIds = new Set(observationProjects.map((project) => Number(project.id)));
            const projectIds = getObservationProjectIds(detailedObservation)
                .filter((id) => !knownProjectIds.has(Number(id)));
            if (projectIds.length) {
                try {
                    const projectResponses = await Promise.all(projectIds.map((projectId) => (
                        axios.get(`${INAT_API_URL}/projects/${projectId}`)
                    )));
                    if (!mountedRef.current || requestId !== detailsRequestIdRef.current) return;
                    const fetchedProjects = projectResponses.map((projectResponse) => {
                        const projectData = projectResponse.data;
                        return Array.isArray(projectData?.results) ? projectData.results[0] : projectData;
                    }).filter((project) => project?.id);
                    setProjects((current) => [
                        ...current,
                        ...fetchedProjects.filter((project) => (
                            !current.some((item) => Number(item.id) === Number(project.id))
                        )),
                    ]);
                } catch (error) {
                    if (!mountedRef.current || requestId !== detailsRequestIdRef.current) return;
                    console.error('Failed to load observation projects:', error);
                    setObservationProjectsError(getApiErrorMessage(error));
                }
            }
        } catch (error) {
            if (!mountedRef.current || requestId !== detailsRequestIdRef.current) return;
            console.error('Failed to load observation details:', error);
            setDetailsError(getApiErrorMessage(error));
        } finally {
            if (mountedRef.current && requestId === detailsRequestIdRef.current) {
                setDetailsLoading(false);
            }
        }

        try {
            const response = await axios.get(`${INAT_API_URL}/controlled_terms`, {
                params: { per_page: 30 },
            });
            if (!mountedRef.current || requestId !== detailsRequestIdRef.current) return;
            setAnnotationTerms(response.data?.results || []);
        } catch (error) {
            if (!mountedRef.current || requestId !== detailsRequestIdRef.current) return;
            console.error('Failed to load annotation options:', error);
            setAnnotationTermsError(getApiErrorMessage(error));
        }

        try {
            const response = await axios.get(`${INAT_API_URL}/users/me`, {
                headers: { Authorization: token },
            });
            if (!mountedRef.current || requestId !== detailsRequestIdRef.current) return;
            const user = response.data?.user
                || (Array.isArray(response.data?.results) ? response.data.results[0] : response.data);
            if (!user?.id) throw new Error('Your iNaturalist account could not be identified.');
            setCurrentUserId(user.id);
        } catch (error) {
            if (!mountedRef.current || requestId !== detailsRequestIdRef.current) return;
            console.error('Failed to load the signed-in iNaturalist user:', error);
            setProjectsError(`Could not load your projects: ${getApiErrorMessage(error)}`);
        }
    };

    useEffect(() => {
        if (!detailsModalVisible || !currentUserId) return undefined;
        const requestId = ++projectSearchRequestIdRef.current;
        const query = projectQuery.trim();
        if (query.length < 2) {
            const timeout = setTimeout(() => {
                if (requestId === projectSearchRequestIdRef.current) {
                    setUserProjectResults([]);
                    setProjectsLoading(false);
                    setProjectsError('');
                }
            }, 0);
            return () => {
                clearTimeout(timeout);
                projectSearchRequestIdRef.current += 1;
            };
        }
        const timeout = setTimeout(async () => {
            setProjectsLoading(true);
            setProjectsError('');
            try {
                const response = await axios.get(`${INAT_API_URL}/projects`, {
                    params: {
                        member_id: currentUserId,
                        per_page: 10,
                        ...(query.length >= 2 ? { q: query } : {}),
                    },
                    headers: { Authorization: token },
                });
                if (requestId === projectSearchRequestIdRef.current) {
                    setUserProjectResults(response.data?.results || []);
                }
            } catch (error) {
                if (requestId === projectSearchRequestIdRef.current) {
                    console.error('Failed to search your projects:', error);
                    setProjectsError(`Could not search your projects: ${getApiErrorMessage(error)}`);
                }
            } finally {
                if (requestId === projectSearchRequestIdRef.current) {
                    setProjectsLoading(false);
                }
            }
        }, query ? 400 : 0);

        return () => {
            clearTimeout(timeout);
            projectSearchRequestIdRef.current += 1;
        };
    }, [detailsModalVisible, currentUserId, projectQuery, token]);

    const refreshDetailsObservation = async () => {
        if (!activeObs) return;
        const requestId = detailsRequestIdRef.current;
        const response = await axios.get(
            `${INAT_API_URL}/observations/${activeObs.id}`,
            { headers: { Authorization: token } }
        );
        if (!mountedRef.current || requestId !== detailsRequestIdRef.current) return;
        const detailedObservation = Array.isArray(response.data?.results)
            ? response.data.results[0]
            : response.data;
        if (!detailedObservation?.id) {
            throw new Error('Updated observation details were not returned by iNaturalist.');
        }
        setDetailsObservation(detailedObservation);
    };

    const openCopyrightLicense = async (url) => {
        try {
            await Linking.openURL(url);
        } catch (error) {
            console.error('Failed to open copyright license:', error);
            setCopyrightLinkError('Could not open the license link.');
        }
    };

    const voteOnAnnotation = async (annotation, vote) => {
        if (!currentUserId || annotationActionId) return;
        const annotationKey = annotation.id || annotation.uuid;
        if (!annotationKey) {
            setAnnotationError('This annotation cannot be voted on because it has no identifier.');
            return;
        }
        setAnnotationActionId(annotationKey);
        setAnnotationError('');
        const existingVote = annotation.votes?.find((item) => (
            Number(item.voter_id || item.user_id) === Number(currentUserId)
        ));
        const existingChoice = getAnnotationVoteChoice(existingVote?.vote);
        const isRemovingVote = existingChoice === vote;
        try {
            if (isRemovingVote) {
                await axios.delete(`${INAT_API_URL}/votes/unvote/annotation/${annotationKey}`, {
                    headers: { Authorization: token },
                });
            } else {
                await axios.post(
                    `${INAT_API_URL}/votes/vote/annotation/${annotationKey}`,
                    { vote: vote ? 'up' : 'down' },
                    { headers: { Authorization: token } }
                );
            }
            const previousScore = Number(annotation.vote_score) || 0;
            const previousValue = existingChoice === undefined ? 0 : (existingChoice ? 1 : -1);
            const newValue = isRemovingVote ? 0 : (vote ? 1 : -1);
            setDetailsObservation((current) => ({
                ...current,
                annotations: (current?.annotations || []).map((item) => {
                    if ((item.id || item.uuid) !== annotationKey) return item;
                    const votes = (item.votes || []).filter((itemVote) => (
                        Number(itemVote.voter_id || itemVote.user_id) !== Number(currentUserId)
                    ));
                    if (!isRemovingVote) votes.push({ voter_id: currentUserId, vote });
                    return { ...item, votes, vote_score: previousScore + newValue - previousValue };
                }),
            }));
        } catch (error) {
            console.error('Failed to vote on annotation:', error);
            setAnnotationError(`Could not save your vote: ${getApiErrorMessage(error)}`);
        } finally {
            setAnnotationActionId(null);
        }
    };

    const submitAnnotation = async () => {
        if (!activeObs || !annotationAttributeId || !annotationValueId || annotationSubmitting) return;
        setAnnotationSubmitting(true);
        setAnnotationError('');
        try {
            const response = await axios.post(`${INAT_API_URL}/annotations`, {
                annotation: {
                    resource_type: 'Observation',
                    resource_id: activeObs.id,
                    controlled_attribute_id: annotationAttributeId,
                    controlled_value_id: annotationValueId,
                },
            }, { headers: { Authorization: token } });
            const responseData = response.data?.results?.[0]
                || response.data?.annotation
                || response.data;
            const newAnnotation = {
                ...responseData,
                uuid: responseData?.uuid,
                controlled_attribute_id: responseData?.controlled_attribute_id || annotationAttributeId,
                controlled_value_id: responseData?.controlled_value_id || annotationValueId,
                user_id: currentUserId,
                user: responseData?.user || { id: currentUserId },
                votes: responseData?.votes || [],
                vote_score: responseData?.vote_score || 0,
            };
            if (!newAnnotation.uuid && !newAnnotation.id) {
                throw new Error('iNaturalist did not return an annotation identifier.');
            }
            const newAnnotationKey = newAnnotation.id || newAnnotation.uuid;
            setDetailsObservation((current) => ({
                ...current,
                annotations: [
                    newAnnotation,
                    ...(current?.annotations || []).filter(
                        (item) => (item.id || item.uuid) !== newAnnotationKey
                    ),
                ],
            }));
            try {
                await refreshDetailsObservation();
            } catch (error) {
                console.error('Annotation was added, but observation details could not be refreshed:', error);
                setAnnotationError(`Annotation was added, but the list could not be refreshed: ${getApiErrorMessage(error)}`);
            }
            setDetailsObservation((current) => {
                const annotations = current?.annotations || [];
                return annotations.some((item) => (item.id || item.uuid) === newAnnotationKey)
                    ? current
                    : { ...current, annotations: [newAnnotation, ...annotations] };
            });
            setAnnotationAttributeId(null);
            setAnnotationValueId(null);
            setShowAttributeOptions(false);
            setShowValueOptions(false);
        } catch (error) {
            console.error('Failed to suggest annotation:', error);
            setAnnotationError(`Could not add that annotation: ${getApiErrorMessage(error)}`);
        } finally {
            setAnnotationSubmitting(false);
        }
    };

    const removeAnnotation = async (annotation) => {
        const annotationKey = annotation.id || annotation.uuid;
        if (!annotationKey || !currentUserId || annotationActionId) return;
        setAnnotationActionId(annotationKey);
        setAnnotationError('');
        try {
            await axios.delete(`${INAT_API_URL}/annotations/${annotationKey}`, {
                headers: { Authorization: token },
            });
            setDetailsObservation((current) => ({
                ...current,
                annotations: (current?.annotations || []).filter(
                    (item) => (item.id || item.uuid) !== annotationKey
                ),
            }));
        } catch (error) {
            console.error('Failed to remove annotation:', error);
            setAnnotationError(`Could not remove annotation: ${getApiErrorMessage(error)}`);
        } finally {
            setAnnotationActionId(null);
        }
    };

    const addObservationToProject = async (project) => {
        if (!activeObs || projectActionId) return;
        setProjectActionId(project.id);
        setProjectActionError('');
        try {
            const response = await axios.post(`${INAT_API_URL}/project_observations`, {
                observation_id: activeObs.id,
                project_id: project.id,
            }, { headers: { Authorization: token } });
            const association = response.data?.project_observation
                || response.data?.results?.[0]
                || response.data;
            const associationKey = `${activeObs.id}:${project.id}`;
            setUserAddedProjectAssociations((current) => ({
                ...current,
                [associationKey]: association?.id || null,
            }));
            setDetailsObservation((current) => ({
                ...current,
                project_ids: [...new Set([...getObservationProjectIds(current), project.id])],
                project_observations: [
                    ...(current?.project_observations || []).filter(
                        (item) => Number(item.project_id || item.project?.id) !== Number(project.id)
                    ),
                    { ...(association || {}), project_id: project.id, project },
                ],
            }));
            setProjects((current) => current.some((item) => Number(item.id) === Number(project.id))
                ? current
                : [...current, project]);
            setUserProjectResults((current) => current.filter((item) => item.id !== project.id));
        } catch (error) {
            console.error('Failed to add observation to project:', error);
            setProjectActionError(
                `Could not add this observation to ${project.title}: ${getApiErrorMessage(error)}`
            );
        } finally {
            setProjectActionId(null);
        }
    };

    const removeObservationFromProject = async (project) => {
        if (!activeObs
            || projectActionId) return;
        const associationKey = `${activeObs.id}:${project.id}`;
        if (!Object.prototype.hasOwnProperty.call(userAddedProjectAssociations, associationKey)) return;
        setProjectActionId(project.id);
        setProjectActionError('');
        try {
            let associationId = userAddedProjectAssociations[associationKey];
            if (!associationId) {
                const observationResponse = await axios.get(
                    `${INAT_API_URL}/observations/${activeObs.id}`,
                    {
                        headers: { Authorization: token },
                        params: { include_new_projects: true },
                    }
                );
                const observationData = Array.isArray(observationResponse.data?.results)
                    ? observationResponse.data.results[0]
                    : observationResponse.data;
                associationId = observationData?.project_observations?.find(
                    (item) => Number(item.project_id || item.project?.id) === Number(project.id)
                )?.id;
            }
            if (!associationId) {
                throw new Error('The project membership could not be found for removal.');
            }
            await axios.delete(`${INAT_API_URL}/project_observations/${associationId}`, {
                headers: { Authorization: token },
            });
            setUserAddedProjectAssociations((current) => {
                const next = { ...current };
                delete next[associationKey];
                return next;
            });
            setDetailsObservation((current) => ({
                ...current,
                project_ids: getObservationProjectIds(current).filter(
                    (id) => Number(id) !== Number(project.id)
                ),
                project_ids_with_curator_id: (current?.project_ids_with_curator_id || []).filter(
                    (id) => Number(id) !== Number(project.id)
                ),
                project_ids_without_curator_id: (current?.project_ids_without_curator_id || []).filter(
                    (id) => Number(id) !== Number(project.id)
                ),
                project_observations: (current?.project_observations || []).filter(
                    (item) => Number(item.project_id || item.project?.id) !== Number(project.id)
                ),
                non_traditional_projects: (current?.non_traditional_projects || []).filter(
                    (item) => Number(item.project?.id) !== Number(project.id)
                ),
            }));
            setProjects((current) => current.filter(
                (item) => Number(item.id) !== Number(project.id)
            ));
        } catch (error) {
            console.error('Failed to remove observation from project:', error);
            setProjectActionError(
                `Could not remove this observation from ${project.title}: ${getApiErrorMessage(error)}`
            );
        } finally {
            setProjectActionId(null);
        }
    };

    const handleSwipeTop = async (index) => {
        const obs = observations[index];
        if (!obs) return;

        const observationUrl = `https://www.inaturalist.org/observations/${obs.id}`;
        try {
            await Linking.openURL(observationUrl);
        } catch (error) {
            console.error('Failed to open observation on iNaturalist:', error);
        }
    }

    ObservationDeck.useDeckEventListener('swipe', ({ index, direction }) => {
        if (direction === 'left') handleSwipeLeft(index);
        if (direction === 'right') handleSwipeRight(index);
        if (direction === 'up') handleSwipeTop(index);
        handleSwipe(index);
    });
    ObservationDeck.useDeckEventListener('endReached', loadMoreObservations);

    const submitIdentification = async () => {
        if (!selectedTaxon || !activeObs || identificationSubmitting) {
            if (!selectedTaxon) {
                alert("Please select a taxon first!");
            }
            return;
        }

        const requestId = identificationRequestIdRef.current;
        setIdentificationSubmitting(true);
        try {
            await axios.post(
                'https://api.inaturalist.org/v1/identifications',
                {
                    identification: {
                        observation_id: activeObs.id,
                        taxon_id: selectedTaxon.id,
                        body: comment // The comment is optional, sent in the "body" field
                    }
                },
                { headers: { Authorization: token } }
            );

            if (!mountedRef.current || requestId !== identificationRequestIdRef.current) return;
            console.log(`Successfully identified ${activeObs.id} as ${selectedTaxon.name}`);
            setSelectedTaxon(null);
            setComment('');
            setCommentExpanded(false);
            Keyboard.dismiss();
            setIdentificationsLoading(true);
            setIdentificationsError(false);
            await fetchIdentificationHistory(activeObs, requestId);
        } catch (error) {
            console.error("Failed to submit ID:", error);
            alert("Failed to submit ID. Check console.");
        } finally {
            if (mountedRef.current && requestId === identificationRequestIdRef.current) {
                setIdentificationSubmitting(false);
            }
        }
    };

    const closeModal = () => {
        identificationRequestIdRef.current += 1;
        setCommentExpanded(false);
        Keyboard.dismiss();
        setModalVisible(false);
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#74ac00" />
                <Text style={styles.loadingText}>
                    {loading ? 'Loading Observations...' : 'Loading...'}
                </Text>
            </View>
        );
    }

    if (observations.length === 0) {
        return (
            <View style={styles.container}>
                <View pointerEvents="box-none" style={styles.headerContainer}>
                    <TouchableOpacity style={styles.filterButton} onPress={onOpenFilters}>
                        <Text style={styles.filterButtonText}>Filters</Text>
                    </TouchableOpacity>
                </View>

                {/* EMPTY STATE CONTENT */}
                <View style={styles.emptyContainer}>
                    <View style={styles.emptyTextWrapper}>
                        <Text style={styles.emptyTitle}>
                            {observationsError ? 'Could not load observations' : "Sorry, that doesn't exist!"}
                        </Text>
                        <Text style={styles.emptySubtitle}>
                            {observationsError
                                ? 'Please check your connection and try again.'
                                : "Even our dedicated search mole couldn't find anything!"}
                        </Text>
                    </View>
                    <Image
                        source={require('../../assets/images/404mole.png')}
                        style={styles.emptyLogo}
                    />
                </View>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* FILTER BUTTON */}
            <View pointerEvents="box-none" style={styles.headerContainer}>
                <TouchableOpacity style={styles.filterButton} onPress={onOpenFilters}>
                    <Text style={styles.filterButtonText}>Filters</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.swiperWrapper}>
                <ObservationDeck.Root
                    data={swiperCards}
                    getKey={(card) => String(card.id)}
                    allowedDirections={['left', 'right', 'up']}
                    visibleCardCount={10}
                    containerStyle={styles.deckContainer}
                >
                    <ObservationDeck.Card
                        interactive
                        style={styles.deckCard}
                    >
                        {({ item, index }) => (
                            <View style={styles.cardContainer}>
                                <ObservationCard
                                    observation={item}
                                    fontsLoaded={fontsLoaded}
                                    photoIndex={item.photoIndex}
                                    onPhotoTap={(locationX, width) => {
                                        if (width <= 0) return;
                                        setPhotoIndexes((currentIndexes) => {
                                            const photos = item.photos || [];
                                            const currentIndex = currentIndexes[item.id] || 0;
                                            const nextIndex = locationX < width / 2
                                                ? Math.max(0, currentIndex - 1)
                                                : Math.min(photos.length - 1, currentIndex + 1);
                                            if (nextIndex === currentIndex) return currentIndexes;
                                            return { ...currentIndexes, [item.id]: nextIndex };
                                        });
                                    }}
                                />
                            </View>
                        )}
                    </ObservationDeck.Card>
                </ObservationDeck.Root>
            </View>
            <View style={styles.swipeHintBar}>
                <View style={styles.swipeHintItem}>
                    <Text style={styles.swipeHintArrow}>←</Text>
                    <Text style={styles.swipeHintText}>Swipe left to skip</Text>
                </View>
                <View style={styles.swipeHintDivider} />
                <View style={styles.swipeHintItem}>
                    <Text style={styles.swipeHintText}>Swipe right to identify</Text>
                    <Text style={styles.swipeHintArrow}>→</Text>
                </View>
            </View>
            <SwipeFeedbackOverlay
                direction={swipeInteraction.direction}
                progress={swipeInteraction.progress}
                fontsLoaded={fontsLoaded}
            />

            {/* SUGGEST ID MODAL (Appears on Swipe Right) */}
            <Modal
                visible={modalVisible && !mapModalVisible && !detailsModalVisible}
                animationType="slide"
                transparent={false}
                statusBarTranslucent
                onRequestClose={closeModal}
            >
                <SafeAreaView style={styles.fullScreenModal}>
                    <KeyboardAvoidingView
                        style={styles.modalKeyboardAvoiding}
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    >
                    <View style={styles.modalContent}>
                        <View style={styles.modalTitleRow}>
                            <Text style={styles.modalTitle}>Suggest an Identification</Text>
                            <TouchableOpacity
                                style={styles.mapCloseButton}
                                onPress={closeModal}
                                accessibilityRole="button"
                                accessibilityLabel="Close suggest identification"
                            >
                                <Text style={[styles.mapCloseIcon, !fontsLoaded && styles.mapCloseFallback]}>
                                    {fontsLoaded ? '\uF00D' : '×'}
                                </Text>
                            </TouchableOpacity>
                        </View>

                        <ScrollView
                            ref={identificationListRef}
                            style={styles.identificationList}
                            nestedScrollEnabled
                            scrollEnabled={!taxonResultsVisible}
                            keyboardShouldPersistTaps="handled"
                            onLayout={({ nativeEvent }) => {
                                identificationListHeightRef.current = nativeEvent.layout.height;
                            }}
                            onScroll={({ nativeEvent }) => {
                                identificationListOffsetRef.current = nativeEvent.contentOffset.y;
                            }}
                            scrollEventThrottle={16}
                            onScrollBeginDrag={() => {
                                setCommentExpanded(false);
                                Keyboard.dismiss();
                            }}
                        >
                            {activePhotos.length > 0 && (
                                <View style={styles.modalPhotoFrame}>
                                    <ExpoImage
                                        source={{
                                            uri: activePhotos[activePhotoIndex]?.url?.replace('square', 'medium'),
                                        }}
                                        style={styles.modalPhoto}
                                        contentFit="cover"
                                        cachePolicy="memory-disk"
                                        transition={150}
                                    />
                                    <View style={styles.modalPhotoIndicators} pointerEvents="none">
                                        {activePhotos.map((_, index) => (
                                            <View
                                                key={index}
                                                style={[
                                                    styles.modalPhotoIndicator,
                                                    {
                                                        backgroundColor: index === activePhotoIndex
                                                            ? '#74ac00'
                                                            : 'rgba(255,255,255,0.75)',
                                                    },
                                                ]}
                                            />
                                        ))}
                                    </View>
                                    <TouchableOpacity
                                        style={styles.modalPhotoTapLeft}
                                        onPress={() => setPhotoIndexes((current) => ({
                                            ...current,
                                            [activeObs.id]: Math.max(activePhotoIndex - 1, 0),
                                        }))}
                                        disabled={activePhotoIndex === 0}
                                        accessibilityRole="button"
                                        accessibilityLabel="Previous observation photo"
                                    />
                                    <TouchableOpacity
                                        style={styles.modalPhotoTapRight}
                                        onPress={() => setPhotoIndexes((current) => ({
                                            ...current,
                                            [activeObs.id]: Math.min(activePhotoIndex + 1, activePhotos.length - 1),
                                        }))}
                                        disabled={activePhotoIndex === activePhotos.length - 1}
                                        accessibilityRole="button"
                                        accessibilityLabel="Next observation photo"
                                    />
                                </View>
                            )}

                            {activePhotos.length > 0 && (
                                <View style={styles.photoActivitySeparator} />
                            )}

                            {identificationsLoading ? (
                                <ActivityIndicator size="small" color="#74ac00" style={styles.historyLoading} />
                            ) : identificationsError ? (
                                <View style={styles.historyMessage}>
                                    <Text style={styles.historyMessageText}>
                                        Could not load identification history.
                                    </Text>
                                    <TouchableOpacity
                                        onPress={() => {
                                            if (activeObs) {
                                                setIdentificationsLoading(true);
                                                setIdentificationsError(false);
                                                fetchIdentificationHistory(
                                                    activeObs,
                                                    identificationRequestIdRef.current
                                                );
                                            }
                                        }}
                                        accessibilityRole="button"
                                    >
                                        <Text style={styles.retryText}>Try again</Text>
                                    </TouchableOpacity>
                                </View>
                            ) : identifications.length + observationComments.length === 0 ? (
                                <Text style={styles.historyMessageText}>No previous activity.</Text>
                            ) : (
                                <>
                                    {getActivityTimeline(identifications, observationComments).map((activity, index) => {
                                        const isIdentification = activity.activityType === 'identification';
                                        const taxon = activity.taxon || {};
                                        const commonName = taxon.preferred_common_name;
                                        const scientificName = taxon.name;
                                        const user = activity.user || {};
                                        const avatarUrl = user.user_icon_url
                                            || user.icon_url
                                            || (typeof user.icon === 'string' ? user.icon : user.icon?.url);
                                        const status = isIdentification
                                            ? getIdentificationStatus(activity)
                                            : null;
                                        const isWithdrawn = isIdentification && activity.current === false;
                                        const body = typeof activity.body === 'string'
                                            ? activity.body.trim()
                                            : '';

                                        return (
                                            <View
                                                key={`${activity.activityType}-${activity.id || `${user.login || 'user'}-${activity.created_at || index}`}`}
                                                style={styles.identificationRow}
                                            >
                                                {avatarUrl ? (
                                                    <Image source={{ uri: avatarUrl }} style={styles.identificationAvatar} />
                                                ) : (
                                                    <View style={styles.identificationAvatarFallback}>
                                                        <Text style={styles.avatarInitial}>
                                                            {(user.login || '?').charAt(0).toUpperCase()}
                                                        </Text>
                                                    </View>
                                                )}
                                                <View style={styles.identificationDetails}>
                                                    <Text style={styles.identificationUser}>
                                                        <Text style={styles.identificationUsername}>
                                                            {user.login || user.name || 'Unknown user'}
                                                        </Text>
                                                        {isIdentification
                                                            ? (body ? ' commented' : ' suggested an ID')
                                                            : ' commented'}
                                                    </Text>
                                                    {isIdentification && (
                                                        <Text style={[
                                                            styles.identificationTaxon,
                                                            isWithdrawn && styles.withdrawnTaxon,
                                                        ]}>
                                                            {commonName || scientificName || 'Unknown taxon'}
                                                        </Text>
                                                    )}
                                                    {isIdentification && scientificName && commonName && (
                                                        <Text style={[
                                                            styles.identificationScientificName,
                                                            isWithdrawn && styles.withdrawnTaxon,
                                                        ]}>
                                                            {scientificName}
                                                        </Text>
                                                    )}
                                                    {body ? (
                                                        <Text style={styles.identificationComment}>{body}</Text>
                                                    ) : null}
                                                    <Text style={styles.identificationDate}>
                                                        {formatIdentificationDate(activity.created_at)}
                                                    </Text>
                                                </View>
                                                {status && status.label !== 'Supporting' && (
                                                    <View style={[
                                                        styles.identificationStatus,
                                                        {
                                                            backgroundColor: `${status.color}15`,
                                                            borderRadius: 8,
                                                            paddingVertical: 10,
                                                            paddingHorizontal: 4,
                                                        },
                                                    ]}>
                                                        <View style={[styles.statusIcon, { backgroundColor: status.color }]}>
                                                            <Text style={[
                                                                styles.statusIconText,
                                                                fontsLoaded && status.fontFamily && { fontFamily: status.fontFamily },
                                                            ]}>
                                                                {fontsLoaded ? status.icon : '•'}
                                                            </Text>
                                                        </View>
                                                        <Text style={[styles.statusLabel, { color: status.color }]}>
                                                            {status.label}
                                                        </Text>
                                                    </View>
                                                )}
                                            </View>
                                        );
                                    })}
                                </>
                            )}
                        </ScrollView>

                        <View style={styles.composer}>
                            <View style={commentExpanded && styles.expandedSpeciesSearch}>
                                <TaxonSearch
                                    onSelectTaxon={(taxon) => setSelectedTaxon(taxon)}
                                    onFocus={handleComposerFocus}
                                    compact
                                    resultsPlacement="above"
                                    onResultsVisibilityChange={setTaxonResultsVisible}
                                />
                            </View>
                            {commentExpanded && (
                                <TextInput
                                    style={styles.commentInput}
                                    placeholder="Tell us why..."
                                    placeholderTextColor="#888"
                                    value={comment}
                                    onChangeText={setComment}
                                    multiline={true}
                                    onFocus={handleComposerFocus}
                                />
                            )}
                        </View>

                        <View style={styles.modalButtons}>
                            {/* Website Button */}
                            <TouchableOpacity
                                style={styles.modalButton}
                                onPress={() => {
                                    handleSwipeTop(swiperCards.findIndex((card) => card.id === activeObs?.id));
                                }}
                                accessibilityRole="button"
                                accessibilityLabel="Open observation on iNaturalist"
                            >
                                <Text style={[styles.modalButtonIcon, !fontsLoaded && styles.modalButtonFallback]}>
                                    {fontsLoaded ? '\uF0AC' : 'Web'}
                                </Text>
                            </TouchableOpacity>

                            {/* Map Button */}
                            <TouchableOpacity
                                style={styles.modalButton}
                                onPress={() => {
                                    setCommentExpanded(false);
                                    Keyboard.dismiss();
                                    setMapModalVisible(true);
                                }}
                                accessibilityRole="button"
                                accessibilityLabel="Show observation map"
                            >
                                <Text style={[styles.modalButtonIcon, !fontsLoaded && styles.modalButtonFallback]}>
                                    {fontsLoaded ? '\uF278' : 'Map'}
                                </Text>
                            </TouchableOpacity>

                            {/* Info Button */}
                            <TouchableOpacity
                                style={styles.modalButton}
                                onPress={() => {
                                    setCommentExpanded(false);
                                    Keyboard.dismiss();
                                    if (activeObs) loadObservationDetails(activeObs);
                                }}
                                accessibilityRole="button"
                                accessibilityLabel="Show observation annotations, projects, and copyright"
                            >
                                <Text style={[styles.modalButtonIcon, !fontsLoaded && styles.modalButtonFallback]}>
                                    {fontsLoaded ? '\uF129' : 'Info'}
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[
                                    styles.submitButton,
                                    (!selectedTaxon || identificationSubmitting) && styles.submitButtonDisabled,
                                ]}
                                onPress={submitIdentification}
                                disabled={!selectedTaxon || identificationSubmitting}
                                accessibilityRole="button"
                            >
                                <Text style={styles.submitButtonText}>
                                    {identificationSubmitting ? 'Submitting...' : 'Submit ID'}
                                </Text>
                            </TouchableOpacity>

                            {/* Favorite Button */}
                            <TouchableOpacity
                                style={[
                                    styles.modalButton,
                                    favoritedObservationIds[String(activeObs?.id)] && styles.favoriteButtonSelected,
                                ]}
                                onPress={toggleObservationFavorite}
                                disabled={
                                    !activeObs
                                    || !token
                                    || !!favoriteActionId
                                }
                                accessibilityRole="button"
                                accessibilityLabel={
                                    favoritedObservationIds[String(activeObs?.id)]
                                        ? 'Remove observation from favorites'
                                        : 'Favorite observation'
                                }
                            >
                                {favoriteActionId === String(activeObs?.id) ? (
                                    <ActivityIndicator size="small" color="#c48a00" />
                                ) : (
                                    <Text
                                        style={[
                                            styles.modalButtonIcon,
                                            styles.favoriteButtonIcon,
                                            favoritedObservationIds[String(activeObs?.id)] && styles.favoriteButtonIconSelected,
                                            !fontsLoaded && styles.modalButtonFallback,
                                        ]}
                                    >
                                        {fontsLoaded
                                            ? (favoritedObservationIds[String(activeObs?.id)] ? '\uF005' : '\uF006')
                                            : (favoritedObservationIds[String(activeObs?.id)] ? 'Saved' : 'Fav')}
                                    </Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                    </KeyboardAvoidingView>
                </SafeAreaView>
            </Modal>
            <Modal
                visible={detailsModalVisible}
                animationType="slide"
                onRequestClose={() => {
                    detailsRequestIdRef.current += 1;
                    setDetailsModalVisible(false);
                }}
            >
                <View style={styles.detailsScreen}>
                    <View style={styles.detailsHeader}>
                        <Text style={styles.detailsTitle}>Observation details</Text>
                        <TouchableOpacity
                            style={styles.mapCloseButton}
                            onPress={() => {
                                detailsRequestIdRef.current += 1;
                                setDetailsModalVisible(false);
                            }}
                            accessibilityRole="button"
                            accessibilityLabel="Close observation details"
                        >
                            <Text style={[styles.mapCloseIcon, !fontsLoaded && styles.mapCloseFallback]}>
                                {fontsLoaded ? '\uF00D' : '×'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                    <ScrollView
                        style={styles.detailsScroll}
                        contentContainerStyle={styles.detailsContent}
                        keyboardShouldPersistTaps="handled"
                    >
                        {detailsLoading && (
                            <ActivityIndicator size="small" color="#74ac00" style={styles.historyLoading} />
                        )}
                        {detailsError ? (
                            <Text style={styles.detailsError}>{detailsError}</Text>
                        ) : null}

                        <Text style={styles.detailsSectionTitle}>Annotations</Text>
                        {annotationTermsError ? (
                            <Text style={styles.detailsError}>
                                Annotation options are unavailable: {annotationTermsError}
                            </Text>
                        ) : null}
                        {(detailsObservation?.annotations || []).length === 0 ? (
                            <Text style={styles.detailsMuted}>No annotations yet.</Text>
                        ) : (
                            (detailsObservation?.annotations || []).map((annotation, index) => {
                                const annotationTerm = annotationTerms.find(
                                    (term) => Number(term.id) === Number(annotation.controlled_attribute_id)
                                );
                                const annotationValue = annotationTerm?.values?.find(
                                    (value) => Number(value.id) === Number(annotation.controlled_value_id)
                                );
                                const annotationKey = annotation.id || annotation.uuid || index;
                                const userVote = getAnnotationVoteChoice(annotation.votes?.find((item) => (
                                    Number(item.voter_id || item.user_id) === Number(currentUserId)
                                ))?.vote);
                                const votes = annotation.votes || [];
                                const agreeCount = votes.filter(
                                    (item) => getAnnotationVoteChoice(item.vote) === true
                                ).length;
                                const disagreeCount = votes.filter(
                                    (item) => getAnnotationVoteChoice(item.vote) === false
                                ).length;
                                return (
                                    <View key={String(annotationKey)} style={styles.annotationCard}>
                                        <Text style={styles.annotationHeading}>
                                            {annotationTerm?.label || `Annotation ${annotation.controlled_attribute_id}`}
                                            {': '}
                                            {annotationValue?.label || `Value ${annotation.controlled_value_id}`}
                                        </Text>
                                        <View style={styles.annotationAuthorRow}>
                                            <Text style={styles.detailsMuted}>
                                                {annotation.user?.login || 'an iNaturalist user'}
                                            </Text>
                                        </View>
                                        {Number(annotation.user_id || annotation.user?.id) === Number(currentUserId)
                                            && (
                                                <TouchableOpacity
                                                    style={styles.annotationRemoveButton}
                                                    onPress={() => removeAnnotation(annotation)}
                                                    disabled={annotationActionId === annotationKey}
                                                    accessibilityRole="button"
                                                    accessibilityLabel="Remove your annotation"
                                                >
                                                    <Text style={[
                                                        styles.annotationRemoveIcon,
                                                        annotationActionId === annotationKey && styles.actionIconDisabled,
                                                    ]}>
                                                        {fontsLoaded ? '\uF00D' : '×'}
                                                    </Text>
                                                </TouchableOpacity>
                                            )}
                                        <View style={styles.annotationVotes}>
                                            <TouchableOpacity
                                                style={[
                                                    styles.annotationVoteButton,
                                                    userVote === true && styles.annotationVoteSelected,
                                                ]}
                                                onPress={() => voteOnAnnotation(annotation, true)}
                                                disabled={!currentUserId || annotationActionId === annotationKey}
                                                accessibilityRole="button"
                                                accessibilityLabel="Agree with annotation"
                                            >
                                                <Text style={[styles.annotationVoteIcon, styles.annotationAgreeIcon]}>
                                                    {'\uF06C'}
                                                </Text>
                                                <Text style={styles.annotationVoteText}>{agreeCount}</Text>
                                            </TouchableOpacity>
                                            <TouchableOpacity
                                                style={[
                                                    styles.annotationVoteButton,
                                                    userVote === false && styles.annotationVoteSelected,
                                                ]}
                                                onPress={() => voteOnAnnotation(annotation, false)}
                                                disabled={!currentUserId || annotationActionId === annotationKey}
                                                accessibilityRole="button"
                                                accessibilityLabel="Disagree with annotation"
                                            >
                                                <View style={styles.annotationDisagreeIconContainer}>
                                                    <Text style={[styles.annotationVoteIcon, styles.annotationDisagreeIcon]}>
                                                        {'\uF06C'}
                                                    </Text>
                                                    <View style={styles.annotationDisagreeBadge}>
                                                        <Text style={styles.annotationDisagreeBadgeIcon}>{'\uF00D'}</Text>
                                                    </View>
                                                </View>
                                                <Text style={styles.annotationVoteText}>{disagreeCount}</Text>
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                );
                            })
                        )}

                        <Text style={styles.detailsSubheading}>Suggest an annotation</Text>
                        <TouchableOpacity
                            style={styles.detailSelect}
                            onPress={() => {
                                setShowAttributeOptions((visible) => !visible);
                                setShowValueOptions(false);
                            }}
                            accessibilityRole="button"
                        >
                            <Text style={styles.detailSelectText}>
                                {selectedAnnotationTerm?.label || 'Choose an annotation'}
                            </Text>
                        </TouchableOpacity>
                        {showAttributeOptions && (
                            <View style={styles.detailOptions}>
                                {availableAnnotationTerms.map((term) => (
                                    <TouchableOpacity
                                        key={term.id}
                                        style={styles.detailOption}
                                        onPress={() => {
                                            setAnnotationAttributeId(term.id);
                                            setAnnotationValueId(null);
                                            setShowAttributeOptions(false);
                                            setShowValueOptions(true);
                                        }}
                                        accessibilityRole="button"
                                    >
                                        <Text style={styles.detailOptionText}>{term.label}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}
                        {selectedAnnotationTerm && (
                            <>
                                <TouchableOpacity
                                    style={styles.detailSelect}
                                    onPress={() => setShowValueOptions((visible) => !visible)}
                                    accessibilityRole="button"
                                >
                                    <Text style={styles.detailSelectText}>
                                        {selectedAnnotationValue?.label || 'Choose a value'}
                                    </Text>
                                </TouchableOpacity>
                                {showValueOptions && (
                                    <View style={styles.detailOptions}>
                                        {getApplicableAnnotationValues(
                                            selectedAnnotationTerm,
                                            detailsObservation?.taxon
                                        ).map((value) => (
                                            <TouchableOpacity
                                                key={value.id}
                                                style={styles.detailOption}
                                                onPress={() => {
                                                    setAnnotationValueId(value.id);
                                                    setShowValueOptions(false);
                                                }}
                                                accessibilityRole="button"
                                            >
                                                <Text style={styles.detailOptionText}>{value.label}</Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                )}
                            </>
                        )}
                        <TouchableOpacity
                            style={[
                                styles.submitButton,
                                styles.detailsActionButton,
                                (!annotationAttributeId || !annotationValueId || annotationSubmitting)
                                && styles.submitButtonDisabled,
                            ]}
                            onPress={submitAnnotation}
                            disabled={!annotationAttributeId || !annotationValueId || annotationSubmitting}
                            accessibilityRole="button"
                        >
                            <Text style={styles.submitButtonText}>
                                {annotationSubmitting ? 'Adding…' : 'Suggest annotation'}
                            </Text>
                        </TouchableOpacity>
                        {annotationError ? <Text style={styles.detailsError}>{annotationError}</Text> : null}

                        <Text style={styles.detailsSectionTitle}>Projects</Text>
                        <TextInput
                            style={styles.projectSearchInput}
                            value={projectQuery}
                            onChangeText={setProjectQuery}
                            placeholder="Search your projects..."
                            placeholderTextColor="#888"
                            accessibilityLabel="Search projects you belong to"
                        />
                        {projectsLoading && <ActivityIndicator size="small" color="#74ac00" />}
                        {projectsError ? <Text style={styles.detailsError}>{projectsError}</Text> : null}
                        {userProjectResults.map((project) => {
                            const alreadyAdded = getObservationProjectIds(detailsObservation).some(
                                (id) => Number(id) === Number(project.id)
                            );
                            return (
                                <View key={project.id} style={styles.projectRow}>
                                    <Image
                                        source={{
                                            uri: project.icon_url
                                                || project.icon
                                                || 'https://www.inaturalist.org/attachment_defaults/general/span2.png',
                                        }}
                                        style={styles.projectIcon}
                                        accessibilityLabel={`${project.title} project icon`}
                                    />
                                    <Text style={styles.projectName}>{project.title}</Text>
                                    {alreadyAdded ? (
                                        Object.prototype.hasOwnProperty.call(
                                            userAddedProjectAssociations,
                                            `${activeObs?.id}:${project.id}`
                                        ) ? (
                                            <TouchableOpacity
                                                style={styles.projectRemoveButton}
                                                onPress={() => removeObservationFromProject(project)}
                                                disabled={projectActionId === project.id}
                                                accessibilityRole="button"
                                                accessibilityLabel={`Remove observation from ${project.title}`}
                                            >
                                                <Text style={[
                                                    styles.projectRemoveIcon,
                                                    projectActionId === project.id && styles.actionIconDisabled,
                                                ]}>
                                                    {fontsLoaded ? '\uF00D' : '×'}
                                                </Text>
                                            </TouchableOpacity>
                                        ) : (
                                            <Text style={styles.projectAdded}>Added</Text>
                                        )
                                    ) : (
                                        <TouchableOpacity
                                            style={styles.projectAddButton}
                                            onPress={() => addObservationToProject(project)}
                                            disabled={projectActionId === project.id}
                                            accessibilityRole="button"
                                            accessibilityLabel={`Add observation to ${project.title}`}
                                        >
                                            <Text style={styles.projectAddText}>
                                                {projectActionId === project.id ? 'Adding…' : 'Add'}
                                            </Text>
                                        </TouchableOpacity>
                                    )}
                                </View>
                            );
                        })}
                        {userProjectResults.length === 0 && !projectsLoading && !projectsError ? (
                            projectQuery.trim().length > 0 ? (
                                <Text style={styles.detailsMuted}>
                                    {projectQuery.trim().length === 1
                                        ? 'Enter at least 2 characters to search your projects.'
                                        : 'No matching projects found in your memberships.'}
                                </Text>
                            ) : null
                        ) : null}
                        {projectActionError ? <Text style={styles.detailsError}>{projectActionError}</Text> : null}

                        {observationProjectsError ? (
                            <Text style={styles.detailsError}>
                                Could not load this observation&apos;s projects: {observationProjectsError}
                            </Text>
                        ) : projects.length === 0 ? (
                            <Text style={styles.detailsMuted}>No projects listed for this observation.</Text>
                        ) : (
                            projects.map((project) => (
                                <View key={project.id} style={styles.existingProjectRow}>
                                    <Image
                                        source={{
                                            uri: project.icon_url
                                                || project.icon
                                                || 'https://www.inaturalist.org/attachment_defaults/general/span2.png',
                                        }}
                                        style={styles.projectIcon}
                                        accessibilityLabel={`${project.title || 'Project'} icon`}
                                    />
                                    <Text style={styles.existingProjectName}>
                                        {project.title || `Project ${project.id}`}
                                    </Text>
                                    {Object.prototype.hasOwnProperty.call(
                                        userAddedProjectAssociations,
                                        `${activeObs?.id}:${project.id}`
                                    ) ? (
                                        <TouchableOpacity
                                            style={styles.projectRemoveButton}
                                            onPress={() => removeObservationFromProject(project)}
                                            disabled={projectActionId === project.id}
                                            accessibilityRole="button"
                                            accessibilityLabel={`Remove observation from ${project.title || 'project'}`}
                                        >
                                            <Text style={[
                                                styles.projectRemoveIcon,
                                                projectActionId === project.id && styles.actionIconDisabled,
                                            ]}>
                                                {fontsLoaded ? '\uF00D' : '×'}
                                            </Text>
                                        </TouchableOpacity>
                                    ) : null}
                                </View>
                            ))
                        )}

                        <Text style={styles.detailsSectionTitle}>Copyright &amp; attribution</Text>
                        <Text style={styles.copyrightText}>
                            Observation © {detailsObservation?.user?.name
                                || detailsObservation?.user?.display_name
                                || activeObs?.user?.name
                                || activeObs?.user?.display_name
                                || detailsObservation?.user?.login
                                || activeObs?.user?.login
                                || 'Unknown observer'}
                            {' · '}
                            <Text
                                style={styles.copyrightLink}
                                onPress={() => openCopyrightLicense(
                                    getLicenseDetails(detailsObservation?.license_code).url
                                )}
                                accessibilityRole="link"
                            >
                                {getLicenseDetails(detailsObservation?.license_code).rightsText}
                            </Text>
                        </Text>
                        {copyrightLinkError ? (
                            <Text style={styles.detailsError}>{copyrightLinkError}</Text>
                        ) : null}
                    </ScrollView>
                </View>
            </Modal>
            <Modal
                visible={mapModalVisible}
                animationType="slide"
                onRequestClose={() => setMapModalVisible(false)}
            >
                <View style={styles.mapModal}>
                    <View style={styles.mapHeader}>
                        <Text style={styles.mapTitle}>Observation location</Text>
                        <TouchableOpacity
                            style={styles.mapCloseButton}
                            onPress={() => setMapModalVisible(false)}
                            accessibilityRole="button"
                            accessibilityLabel="Close map"
                        >
                            <Text style={[styles.mapCloseIcon, !fontsLoaded && styles.mapCloseFallback]}>
                                {fontsLoaded ? '\uF00D' : '×'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                    {activeObsCoordinates ? (
                        <ObservationMap
                            style={styles.map}
                            coordinates={activeObsCoordinates}
                            title={
                                activeObs?.taxon?.preferred_common_name
                                || activeObs?.taxon?.name
                                || 'Observation'
                            }
                        />
                    ) : (
                        <View style={styles.mapUnavailable}>
                            <Text style={styles.mapUnavailableText}>
                                No public location is available for this observation.
                            </Text>
                        </View>
                    )}
                </View>
            </Modal>
        </View >
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f5f5' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f5f5f5' },
    loadingText: { color: '#333', fontSize: 16, marginTop: 12 },
    cardContainer: { flex: 1, justifyContent: 'center', backgroundColor: 'transparent' },
    fullScreenModal: { flex: 1, backgroundColor: '#fff' },
    modalKeyboardAvoiding: { flex: 1 },
    modalContent: {
        flex: 1,
        flexDirection: 'column',
        backgroundColor: '#fff',
        padding: 20,
        paddingBottom: 12,
    },
    modalTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 15,
    },
    modalTitle: { flex: 1, fontSize: 18, fontWeight: 'bold', color: '#333' },
    historyLoading: { marginVertical: 18 },
    historyMessage: { marginBottom: 16 },
    historyMessageText: { color: '#666', fontSize: 14, marginBottom: 10 },
    retryText: { color: '#568300', fontSize: 14, fontWeight: 'bold' },
    identificationList: { flex: 1, minHeight: 0, marginBottom: 16 },
    modalPhotoFrame: {
        width: '90%',
        alignSelf: 'center',
        aspectRatio: 1,
        position: 'relative',
        marginBottom: 8,
        backgroundColor: '#e8e8e8',
        borderRadius: 12,
        overflow: 'hidden',
    },
    modalPhoto: { width: '100%', height: '100%', borderRadius: 12 },
    modalPhotoIndicators: {
        position: 'absolute',
        top: 10,
        left: 10,
        right: 10,
        flexDirection: 'row',
        gap: 5,
    },
    modalPhotoIndicator: { flex: 1, height: 4, borderRadius: 2 },
    modalPhotoTapLeft: { position: 'absolute', top: 0, bottom: 0, left: 0, width: '50%' },
    modalPhotoTapRight: { position: 'absolute', top: 0, bottom: 0, right: 0, width: '50%' },
    photoActivitySeparator: {
        height: 3,
        backgroundColor: '#eee',
        marginBottom: 4,
    },
    identificationRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        gap: 10,
    },
    identificationAvatar: { width: 28, height: 28, borderRadius: 16, backgroundColor: '#eee' },
    identificationAvatarFallback: {
        width: 28,
        height: 28,
        borderRadius: 16,
        backgroundColor: '#e8f1d7',
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarInitial: { color: '#568300', fontWeight: 'bold', fontSize: 14 },
    identificationDetails: { flex: 1 },
    identificationUsername: { color: '#555', fontSize: 13, fontWeight: 'bold' },
    identificationTaxon: { color: '#333', fontSize: 15, fontWeight: 'bold' },
    identificationScientificName: { color: '#666', fontSize: 13, fontStyle: 'italic', marginTop: 2 },
    withdrawnTaxon: { textDecorationLine: 'line-through' },
    identificationComment: { color: '#555', fontSize: 13, marginTop: 6 },
    identificationUser: { color: '#555', fontSize: 13, marginTop: 4 },
    identificationDate: { color: '#888', fontSize: 12, marginTop: 2 },
    identificationStatus: { alignItems: 'center', width: 66 },
    composer: {
        zIndex: 20,
        paddingTop: 10,
        marginBottom: 10,
        borderTopWidth: 1,
        borderTopColor: '#eee',
    },
    expandedSpeciesSearch: { marginBottom: 8 },
    statusIcon: {
        width: 22,
        height: 22,
        borderRadius: 11,
        alignItems: 'center',
        justifyContent: 'center',
    },
    statusIconText: { color: '#fff', fontSize: 14, fontWeight: '500' },
    statusLabel: { fontSize: 10, fontWeight: '600', marginTop: 3, textAlign: 'center' },
    commentInput: {
        minHeight: 84,
        borderWidth: 1,
        borderColor: '#ddd',
        padding: 12,
        borderRadius: 8,
        backgroundColor: '#f8f8f8',
        color: '#333',
        textAlignVertical: 'top',
    },
    modalButtons: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        alignItems: 'center',
        gap: 10,
    },
    modalButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: '#ddd',
        backgroundColor: '#f8f8f8',
        alignItems: 'center',
        justifyContent: 'center',
    },
    modalButtonIcon: { color: '#555', fontFamily: 'FontAwesome', fontSize: 18 },
    modalButtonFallback: { fontFamily: undefined, fontSize: 11, fontWeight: '600' },
    favoriteButtonSelected: { backgroundColor: '#fff7db', borderColor: '#e4b638' },
    favoriteButtonIcon: { color: '#a77b00' },
    favoriteButtonIconSelected: { color: '#d99b00' },
    detailsScreen: { flex: 1, backgroundColor: '#fff' },
    detailsHeader: {
        minHeight: 60,
        paddingHorizontal: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    detailsTitle: { color: '#333', fontSize: 18, fontWeight: 'bold' },
    detailsScroll: { flex: 1 },
    detailsContent: { padding: 20, paddingBottom: 36 },
    detailsSectionTitle: {
        color: '#333',
        fontSize: 17,
        fontWeight: 'bold',
        marginTop: 16,
        marginBottom: 10,
    },
    detailsSubheading: {
        color: '#333',
        fontSize: 15,
        fontWeight: '600',
        marginBottom: 8,
    },
    detailsMuted: { color: '#777', fontSize: 13, marginBottom: 8 },
    detailsError: { color: '#a33', fontSize: 13, marginVertical: 6 },
    annotationCard: {
        position: 'relative',
        padding: 12,
        paddingBottom: 16,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: '#e8e8e8',
        borderRadius: 10,
        backgroundColor: '#fafafa',
    },
    annotationHeading: { color: '#333', fontSize: 15, fontWeight: '600', marginBottom: 4 },
    annotationAuthorRow: {
        minHeight: 24,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    annotationRemoveButton: {
        position: 'absolute',
        top: 4,
        right: 6,
        width: 28,
        height: 28,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1,
    },
    annotationRemoveIcon: { color: '#a33', fontFamily: 'FontAwesome', fontSize: 15 },
    actionIconDisabled: { opacity: 0.45 },
    annotationVotes: {
        position: 'absolute',
        right: 8,
        bottom: 7,
        flexDirection: 'row',
        gap: 5,
    },
    annotationVoteButton: {
        flexDirection: 'row',
        gap: 4,
        paddingHorizontal: 7,
        paddingVertical: 3,
        borderRadius: 12,
        backgroundColor: '#f0f0f0',
        alignItems: 'center',
        justifyContent: 'center',
    },
    annotationVoteSelected: { backgroundColor: '#e8f1d7' },
    annotationVoteText: { color: '#444', fontSize: 11, fontWeight: '600' },
    annotationVoteIcon: { fontFamily: 'FontAwesome', fontSize: 14 },
    annotationAgreeIcon: { color: '#74ac00' },
    annotationDisagreeIconContainer: {
        width: 15,
        height: 15,
        alignItems: 'center',
        justifyContent: 'center',
    },
    annotationDisagreeIcon: { color: '#d9534f' },
    annotationDisagreeBadge: {
        position: 'absolute',
        top: -2,
        right: -3,
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#d9534f',
        alignItems: 'center',
        justifyContent: 'center',
    },
    annotationDisagreeBadgeIcon: { color: '#fff', fontFamily: 'FontAwesome', fontSize: 5 },
    detailSelect: {
        minHeight: 44,
        paddingHorizontal: 12,
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        backgroundColor: '#f8f8f8',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    detailSelectText: { color: '#444', fontSize: 14 },
    detailOptions: {
        maxHeight: 200,
        borderWidth: 1,
        borderColor: '#e5e5e5',
        borderRadius: 8,
        marginBottom: 8,
        overflow: 'hidden',
    },
    detailOption: { paddingVertical: 11, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: '#eee' },
    detailOptionText: { color: '#444', fontSize: 14 },
    detailsActionButton: { alignSelf: 'flex-start', marginTop: 6, marginBottom: 8 },
    projectSearchInput: {
        minHeight: 44,
        paddingHorizontal: 12,
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        backgroundColor: '#f8f8f8',
        color: '#333',
        marginBottom: 8,
    },
    projectRow: {
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    projectIcon: { width: 32, height: 32, backgroundColor: '#eee' },
    projectName: { flex: 1, color: '#444', fontSize: 14 },
    projectAdded: { color: '#568300', fontSize: 13, fontWeight: '600' },
    projectRemoveButton: {
        width: 32,
        height: 32,
        alignItems: 'center',
        justifyContent: 'center',
    },
    projectRemoveIcon: { color: '#a33', fontFamily: 'FontAwesome', fontSize: 14 },
    projectAddButton: {
        minWidth: 56,
        paddingHorizontal: 12,
        paddingVertical: 7,
        alignItems: 'center',
        borderRadius: 16,
        backgroundColor: '#74ac00',
    },
    projectAddText: { color: '#fff', fontSize: 13, fontWeight: '600' },
    existingProjectRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5 },
    existingProjectName: { flex: 1, color: '#444', fontSize: 14 },
    copyrightText: { color: '#666', fontSize: 13, lineHeight: 19, marginBottom: 6 },
    copyrightLink: { color: '#568300', textDecorationLine: 'underline' },
    mapModal: { flex: 1, backgroundColor: '#fff' },
    mapHeader: {
        minHeight: 60,
        paddingHorizontal: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    mapTitle: { color: '#333', fontSize: 18, fontWeight: 'bold' },
    mapCloseButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    mapCloseIcon: { color: '#555', fontFamily: 'FontAwesome', fontSize: 18 },
    mapCloseFallback: { fontFamily: undefined, fontSize: 24 },
    map: { flex: 1 },
    mapUnavailable: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
    mapUnavailableText: { color: '#666', fontSize: 15, textAlign: 'center' },
    submitButton: {
        paddingVertical: 12,
        paddingHorizontal: 18,
        borderRadius: 100,
        backgroundColor: '#74ac00',
        alignItems: 'center',
    },
    submitButtonDisabled: { backgroundColor: '#a8c878' },
    submitButtonText: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
    filterButton: {
        backgroundColor: '#74ac00',
        paddingHorizontal: 17,
        paddingVertical: 10,
        borderRadius: 20
    },
    filterButtonText: { color: 'white', fontWeight: 'bold', fontSize: 14 },
    headerContainer: {
        position: 'absolute',
        top: 10,
        left: 0,
        right: 0,
        paddingHorizontal: 20,
        alignItems: 'flex-end',
        zIndex: 10,
        elevation: 10,
    },
    swiperWrapper: { flex: 1, position: 'relative', /*zIndex: 9*/ },
    swipeFeedbackOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 48,
        zIndex: 100,
        elevation: 100,
    },
    swipeFeedbackSide: { position: 'absolute', top: 0, bottom: 0, width: '50%' },
    swipeFeedbackLeft: { left: 0 },
    swipeFeedbackRight: { right: 0 },
    swipeFeedbackGradient: { position: 'absolute', top: 0, bottom: 0, width: '70%' },
    swipeFeedbackLabel: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
    },
    swipeFeedbackLabelLeft: { left: 16, right: 0, justifyContent: 'flex-start' },
    swipeFeedbackLabelRight: { left: 0, right: 16, justifyContent: 'flex-end' },
    swipeFeedbackIcon: { color: '#fff', fontSize: 13 },
    swipeFeedbackFontAwesome: { fontFamily: 'FontAwesome' },
    swipeFeedbackInatIcon: { fontFamily: 'INatIcons' },
    swipeFeedbackIconFallback: { fontFamily: undefined, fontSize: 13, fontWeight: '700' },
    swipeFeedbackText: {
        flexShrink: 1,
        color: '#fff',
        fontSize: 12,
        fontWeight: '700',
        textShadowColor: 'rgba(0, 0, 0, 0.4)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 2,
    },
    swipeHintBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-evenly',
        paddingHorizontal: 12,
        paddingTop: 10,
        paddingBottom: 14,
    },
    swipeHintItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
    swipeHintArrow: {
        color: '#74ac00',
        fontSize: 18,
        fontWeight: '600',
        transform: [{ translateY: -3 }],
    },
    swipeHintText: { color: '#666', fontSize: 12, fontWeight: '500', flexShrink: 1, textAlign: 'center' },
    swipeHintDivider: { width: 1, height: 18, marginHorizontal: 8, backgroundColor: '#ddd' },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 32,
        paddingBottom: 40,
    },
    emptyLogo: {
        width: 450,
        height: 450,
        resizeMode: 'contain',
        // opacity: 0.8,
        position: 'absolute',
        bottom: '31%',
        left: '-2%',
        zIndex: 1,
    },
    emptyTextWrapper: {
        // alignItems: 'center',
        textAlign: 'left',
        // backgroundColor: 'rgba(255,255,255,0.85)',
        marginTop: -150,
        marginLeft: 90,
        // borderRadius: 12,
        // marginBottom: 20,
    },
    emptyTitle: {
        color: '#111',
        fontSize: 21,
        fontWeight: '500',
        marginBottom: 8,
        // textAlign: 'center',
    },
    emptySubtitle: {
        color: '#888',
        fontSize: 12,
        // textAlign: 'center',
        // lineHeight: 20,
        fontStyle: 'italic',
        fontWeight: '500',
        fontFamily: 'Georgia, serif',
    },
    deckCard: {
        left: 36,
        right: 36,
        top: 20,
        bottom: 70,
    }
});