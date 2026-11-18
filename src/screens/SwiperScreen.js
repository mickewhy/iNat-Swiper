import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useFonts } from 'expo-font';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Keyboard, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Swiper from 'react-native-deck-swiper';
import ObservationCard from '../components/ObservationCard';
import ObservationMap from '../components/ObservationMap';
import TaxonSearch from '../components/TaxonSearch';

const PAGE_SIZE = 10;
const inatIconsFont = require('../../assets/fonts/inaturalisticons.ttf');
const fontAwesomeFont = require('../../assets/fonts/fontawesome-webfont.ttf');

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
    const formatter = new Intl.RelativeTimeFormat(undefined, {
        numeric: 'always',
        style: 'narrow',
    });

    for (const interval of intervals) {
        if (Math.abs(elapsedSeconds) >= interval.seconds || interval.unit === 'second') {
            return formatter.format(
                Math.round(elapsedSeconds / interval.seconds),
                interval.unit
            );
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
    const [observations, setObservations] = useState([]);
    const [observationsError, setObservationsError] = useState(false);
    const [token, setToken] = useState(null);
    const [loading, setLoading] = useState(true);
    const observationsRef = useRef([]);
    const pageRef = useRef(0);
    const fetchingMoreRef = useRef(false);
    const hasMoreRef = useRef(true);
    const resumeAfterFetchRef = useRef(false);
    const swiperRef = useRef(null);
    const requestIdRef = useRef(0);
    const mountedRef = useRef(false);
    const resumeTimerRef = useRef(null);
    const identificationRequestIdRef = useRef(0);
    const identificationCacheRef = useRef(new Map());

    // State for the Modal and IDs
    const [modalVisible, setModalVisible] = useState(false);
    const [mapModalVisible, setMapModalVisible] = useState(false);
    const [activeObs, setActiveObs] = useState(null);
    const [identifications, setIdentifications] = useState([]);
    const [observationComments, setObservationComments] = useState([]);
    const [identificationsLoading, setIdentificationsLoading] = useState(false);
    const [identificationsError, setIdentificationsError] = useState(false);
    const [commentExpanded, setCommentExpanded] = useState(false);
    const [selectedTaxon, setSelectedTaxon] = useState(null);
    const [comment, setComment] = useState('');
    const activeObsCoordinates = getPublicObservationCoordinates(activeObs);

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
            if (resumeTimerRef.current) {
                clearTimeout(resumeTimerRef.current);
            }
        };
    }, []);

    useEffect(() => {
        // If the filters prop changes, reset and fetch again
        requestIdRef.current += 1;
        const requestId = requestIdRef.current;
        pageRef.current = 0;
        fetchingMoreRef.current = false;
        hasMoreRef.current = true;
        resumeAfterFetchRef.current = false;
        observationsRef.current = [];
        setupApp(requestId);
        return () => {
            requestIdRef.current += 1;
        };
    }, [filters]);

    const setupApp = async (requestId) => {
        const savedToken = await AsyncStorage.getItem('iNatToken');
        if (!mountedRef.current || requestId !== requestIdRef.current) return;
        setToken(savedToken);
        if (savedToken) {
            fetchObservations(savedToken, 1, false, requestId);
        } else {
            setLoading(false);
        }
    };

    const fetchObservations = async (apiToken, page, append, requestId) => {
        try {
            if (!append) {
                setLoading(true);
                setObservationsError(false);
                setObservations([]);
            }

            const requestParams = { per_page: 10, ...filters };
            const url = new URL('https://api.inaturalist.org/v1/observations');
            Object.keys(requestParams).forEach(key => url.searchParams.append(key, requestParams[key]));
            console.log("Fetching from URL:", url.toString());
            const response = await axios.get('https://api.inaturalist.org/v1/observations', {
                params: { reviewed: false, per_page: PAGE_SIZE, page, ...filters },
                headers: { Authorization: apiToken },
                timeout: 20000,
            });
            if (!mountedRef.current || requestId !== requestIdRef.current) return;

            const results = response.data.results;
            hasMoreRef.current = results.length === PAGE_SIZE;
            pageRef.current = page;

            if (append) {
                const firstNewCardIndex = observationsRef.current.length;
                const updatedObservations = [...observationsRef.current, ...results];
                observationsRef.current = updatedObservations;
                setObservations(updatedObservations);

                if (resumeAfterFetchRef.current) {
                    resumeAfterFetchRef.current = false;
                    if (results.length > 0) {
                        resumeTimerRef.current = setTimeout(() => {
                            if (mountedRef.current && requestId === requestIdRef.current) {
                                swiperRef.current?.jumpToCardIndex(firstNewCardIndex);
                            }
                            resumeTimerRef.current = null;
                        }, 0);
                    }
                }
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
    };

    const loadMoreObservations = (resumeWhenReady = false) => {
        if (!token || !hasMoreRef.current) return;
        if (fetchingMoreRef.current) {
            if (resumeWhenReady) resumeAfterFetchRef.current = true;
            return;
        }

        fetchingMoreRef.current = true;
        resumeAfterFetchRef.current = resumeWhenReady;
        fetchObservations(token, pageRef.current + 1, true, requestIdRef.current);
    };

    const handleSwipe = (index) => {
        if (index >= observationsRef.current.length - 3) {
            loadMoreObservations();
        }
    };

    const handleSwipedAll = () => {
        loadMoreObservations(true);
    };

    const handleSwipeLeft = async (index) => {
        const obs = observations[index];
        console.log(`Skipped observation: ${obs.id}`);
        try {
            await axios.post(
                `https://api.inaturalist.org/v1/observations/${obs.id}/review`,
                {},
                { headers: { Authorization: token } }
            );
            console.log(`Successfully marked ${obs.id} as reviewed.`);
        } catch (error) {
            console.error("Failed to mark as reviewed:", error);
        }
    };

    const handleSwipeRight = async (index) => {
        const obs = observations[index];
        console.log(`Wants to ID observation: ${obs.id}`);
        const requestId = ++identificationRequestIdRef.current;
        setActiveObs(obs);
        setModalVisible(true);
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

    const handleSwipeTop = (index) => {
        const obs = observations[index];
        console.log(`Wants to view details for observation: ${obs.id}`);
    }

    const submitIdentification = async () => {
        if (!selectedTaxon) {
            alert("Please select a taxon first!");
            return;
        }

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

            console.log(`Successfully identified ${activeObs.id} as ${selectedTaxon.name}`);
            if (mountedRef.current) setModalVisible(false);
        } catch (error) {
            console.error("Failed to submit ID:", error);
            alert("Failed to submit ID. Check console.");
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
                        <Text style={styles.emptyTitle}>Sorry, that doesn't exist!</Text>
                        <Text style={styles.emptySubtitle}>Even our dedicated search mole couldn't find anything!</Text>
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
                <Swiper
                    ref={swiperRef}
                    cards={observations}
                    renderCard={(card) => {
                        if (!card) return null;
                        return (
                            <View style={styles.cardContainer}>
                                <ObservationCard observation={card} fontsLoaded={fontsLoaded} />
                            </View>
                        );
                    }}
                    onSwipedLeft={handleSwipeLeft}
                    onSwipedRight={handleSwipeRight}
                    onSwipedTop={handleSwipeTop}
                    onSwiped={handleSwipe}
                    onSwipedAll={handleSwipedAll}
                    cardIndex={0}
                    backgroundColor="transparent"
                    cardHorizontalMargin={20}
                    cardVerticalMargin={120}
                    stackSize={5}
                    stackScale={6}
                    stackSeparation={20}
                    disableBottomSwipe={true}
                    // disableTopSwipe={true}
                    horizontalThreshold={50}
                />
            </View>
            <View style={styles.swipeHintBar}>
                <View style={styles.swipeHintItem}>
                    <Text style={styles.swipeHintArrow}>←</Text>
                    <Text style={styles.swipeHintText}>Skip</Text>
                </View>
                <View style={styles.swipeHintDivider} />
                <View style={styles.swipeHintItem}>
                    <Text style={styles.swipeHintArrow}>→</Text>
                    <Text style={styles.swipeHintText}>Suggest an ID</Text>
                </View>
            </View>

            {/* SUGGEST ID MODAL (Appears on Swipe Right) */}
            <Modal visible={modalVisible && !mapModalVisible} animationType="slide" transparent={true}>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Suggest an Identification</Text>

                        <View style={styles.timelineContainer}>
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
                                <ScrollView
                                    style={styles.identificationList}
                                    nestedScrollEnabled
                                    keyboardShouldPersistTaps="handled"
                                    onTouchMove={() => {
                                        setCommentExpanded(false);
                                        Keyboard.dismiss();
                                    }}
                                    onScrollBeginDrag={() => {
                                        setCommentExpanded(false);
                                        Keyboard.dismiss();
                                    }}
                                >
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
                                </ScrollView>
                            )}
                        </View>

                        <View style={styles.composer}>
                            <View style={commentExpanded && styles.expandedSpeciesSearch}>
                                <TaxonSearch
                                    onSelectTaxon={(taxon) => setSelectedTaxon(taxon)}
                                    onFocus={() => setCommentExpanded(true)}
                                    compact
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
                                    onFocus={() => setCommentExpanded(true)}
                                />
                            )}
                        </View>

                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={styles.mapButton}
                                onPress={() => {
                                    setCommentExpanded(false);
                                    Keyboard.dismiss();
                                    setMapModalVisible(true);
                                }}
                                accessibilityRole="button"
                                accessibilityLabel="Show observation map"
                            >
                                <Text style={[styles.mapButtonIcon, !fontsLoaded && styles.mapButtonFallback]}>
                                    {fontsLoaded ? '\uF278' : 'Map'}
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.cancelButton}
                                onPress={closeModal}
                                accessibilityRole="button"
                            >
                                <Text style={styles.cancelButtonText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.submitButton, !selectedTaxon && styles.submitButtonDisabled]}
                                onPress={submitIdentification}
                                disabled={!selectedTaxon}
                                accessibilityRole="button"
                            >
                                <Text style={styles.submitButtonText}>Submit ID</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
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
                    <View style={styles.mapFooter}>
                        <TouchableOpacity
                            style={styles.cancelButton}
                            onPress={() => setMapModalVisible(false)}
                            accessibilityRole="button"
                        >
                            <Text style={styles.cancelButtonText}>Close map</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f5f5' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f5f5f5' },
    loadingText: { color: '#333', fontSize: 16, marginTop: 12 },
    cardContainer: { flex: 1, justifyContent: 'center', backgroundColor: 'transparent' },
    modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
    modalContent: {
        height: '90%',
        flexDirection: 'column',
        backgroundColor: '#fff',
        padding: 20,
        paddingBottom: 28,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        maxHeight: '90%',
    },
    modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 15 },
    timelineContainer: { flex: 1, minHeight: 0 },
    historyLoading: { marginVertical: 18 },
    historyMessage: { marginBottom: 16 },
    historyMessageText: { color: '#666', fontSize: 14, marginBottom: 10 },
    retryText: { color: '#568300', fontSize: 14, fontWeight: 'bold' },
    identificationList: { flex: 1, minHeight: 0, marginBottom: 16 },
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
    mapButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: '#ddd',
        backgroundColor: '#f8f8f8',
        alignItems: 'center',
        justifyContent: 'center',
    },
    mapButtonIcon: { color: '#555', fontFamily: 'FontAwesome', fontSize: 18 },
    mapButtonFallback: { fontFamily: undefined, fontSize: 11, fontWeight: '600' },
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
    mapFooter: { padding: 16, alignItems: 'flex-end', borderTopWidth: 1, borderTopColor: '#eee' },
    cancelButton: {
        paddingVertical: 12,
        paddingHorizontal: 18,
        borderRadius: 100,
        borderWidth: 1,
        borderColor: '#ddd',
        backgroundColor: '#f8f8f8',
        alignItems: 'center',
    },
    cancelButtonText: { color: '#555', fontSize: 14, fontWeight: '600' },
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
    swiperWrapper: { flex: 1 },
    swipeHintBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-evenly',
        marginHorizontal: 20,
        paddingVertical: 5,
        backgroundColor: '#fff',
        borderTopLeftRadius: 12,
        borderTopRightRadius: 12,
        borderWidth: 1,
        borderColor: '#e5e5e5',
    },
    swipeHintItem: { flexDirection: 'row', alignItems: 'center', gap: 7 },
    swipeHintArrow: { color: '#74ac00', fontSize: 19, fontWeight: 'bold' },
    swipeHintText: { color: '#555', fontSize: 13, fontWeight: '600' },
    swipeHintDivider: { width: 1, height: 22, backgroundColor: '#e5e5e5' },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 32,
        paddingBottom: 40,
    },
    emptyLogo: {
        width: 280,
        height: 280,
        resizeMode: 'contain',
        // opacity: 0.8,
        position: 'absolute',
        bottom: '20%',
        left: '-1%',
        zIndex: -1,
    },
    emptyTextWrapper: {
        // alignItems: 'center',
        textAlign: 'left',
        // backgroundColor: 'rgba(255,255,255,0.85)',
        marginTop: -30,
        marginLeft: 55,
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
        fontSize: 14,
        // textAlign: 'center',
        // lineHeight: 20,
        fontStyle: 'italic',
        fontWeight: '500',
        fontFamily: 'Georgia, serif',
    },
});