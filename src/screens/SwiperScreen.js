import { createSwipeDeck, SwipeDeckMotion } from '@react-native-motion-kit/swipe-deck';
import axios from 'axios';
import { useFonts } from 'expo-font';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, Keyboard, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import IdentificationModal from '../components/IdentificationModal';
import ObservationCard from '../components/ObservationCard';
import ObservationDetailsModal from '../components/ObservationDetailsModal';
import ObservationMapModal from '../components/ObservationMapModal';
import SwiperHeader from '../components/SwiperHeader';
import SwipeFeedbackOverlay from '../components/SwipeFeedbackOverlay';
import useIdentificationHistory from '../hooks/useIdentificationHistory';
import useIdentificationKeyboard from '../hooks/useIdentificationKeyboard';
import useSession from '../hooks/useSession';
import useObservationActions from '../hooks/useObservationActions';
import useObservationAudio from '../hooks/useObservationAudio';
import useObservationDetails from '../hooks/useObservationDetails';
import useObservationFeed from '../hooks/useObservationFeed';
import {
    getApplicableAnnotationValues,
    getObservationMedia,
    getPublicObservationCoordinates,
    isTaxonApplicable,
} from '../utils/observationUtils';

const ObservationDeck = createSwipeDeck({
    motion: SwipeDeckMotion.tinder({
        nextScale: 0.94,
        nextTranslateY: Platform.OS === 'ios' ? 40 : 60,
        dismiss: { threshold: 50 },
    }),
});
const inatIconsFont = require('../../assets/fonts/inaturalisticons.ttf');
const fontAwesomeFont = require('../../assets/fonts/fontawesome-webfont.ttf');

export default function SwiperScreen({ filters, onOpenFilters }) {
    const [fontsLoaded, fontError] = useFonts({
        INatIcons: inatIconsFont,
        FontAwesome: fontAwesomeFont,
    });
    const swipeInteraction = ObservationDeck.useDeckInteraction();
    const { undo } = ObservationDeck.useDeckActions();
    const { canUndo } = ObservationDeck.useDeckState();
    const {
        token,
        currentUserId,
        loading: sessionLoading,
        error: sessionError,
        retry: retrySession,
    } = useSession();
    const [mediaIndices, setMediaIndices] = useState({});
    const {
        activeSound,
        audioPlayerStatus,
        handleSoundPress,
        handleMediaIndexChange,
        stopSoundPlayback,
    } = useObservationAudio({ setMediaIndices });
    const mountedRef = useRef(false);

    // State for the Modal and IDs
    const [modalVisible, setModalVisible] = useState(false);
    const [mapModalVisible, setMapModalVisible] = useState(false);
    const [activeObs, setActiveObs] = useState(null);
    const [identificationSubmitting, setIdentificationSubmitting] = useState(false);
    const [taxonResultsVisible, setTaxonResultsVisible] = useState(false);
    const [commentExpanded, setCommentExpanded] = useState(false);
    const [selectedTaxon, setSelectedTaxon] = useState(null);
    const [comment, setComment] = useState('');
    const {
        identificationListRef,
        handleComposerFocus,
        handleListLayout,
        handleListScroll,
        handleListScrollBeginDrag,
    } = useIdentificationKeyboard({
        visible: modalVisible,
        commentExpanded,
        setCommentExpanded,
    });
    const handleFeedRefresh = useCallback(() => {
        stopSoundPlayback();
        setMediaIndices({});
    }, [stopSoundPlayback]);
    const {
        observations,
        observationsError,
        loading,
        loadMoreObservations,
        handleSwipe,
    } = useObservationFeed({ filters, onRefreshStart: handleFeedRefresh, token, currentUserId });
    const {
        favoritedObservationIds,
        favoriteActionId,
        markReviewed,
        openObservation,
        toggleFavorite,
    } = useObservationActions({ token });
    const observationDetails = useObservationDetails({ token, currentUserId, mountedRef });
    const {
        detailsModalVisible,
        detailsObservation,
        detailsLoading,
        detailsError,
        annotationTerms,
        annotationTermsError,
        annotationAttributeId,
        setAnnotationAttributeId,
        annotationValueId,
        setAnnotationValueId,
        annotationSubmitting,
        annotationActionId,
        annotationError,
        showAttributeOptions,
        setShowAttributeOptions,
        showValueOptions,
        setShowValueOptions,
        projects,
        observationProjectsError,
        userProjectResults,
        projectsLoading,
        projectsError,
        projectQuery,
        setProjectQuery,
        projectActionId,
        projectActionError,
        userAddedProjectAssociations,
        copyrightLinkError,
        loadObservationDetails,
        closeDetailsModal,
        voteOnAnnotation,
        submitAnnotation,
        removeAnnotation,
        addObservationToProject,
        removeObservationFromProject,
        openCopyrightLicense,
    } = observationDetails;
    const {
        identifications,
        observationComments,
        identificationsLoading,
        identificationsError,
        openObservationHistory,
        reloadIdentificationHistory,
        invalidateRequests: invalidateIdentificationHistory,
        getCurrentRequestId: getIdentificationHistoryRequestId,
    } = useIdentificationHistory({ token, mountedRef });
    const activeMedia = getObservationMedia(activeObs);
    const activeMediaIndex = Math.min(
        mediaIndices[activeObs?.id] || 0,
        Math.max(activeMedia.length - 1, 0)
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
            media: getObservationMedia(observation),
            taxon: observation.taxon && {
                preferred_common_name: observation.taxon.preferred_common_name,
                name: observation.taxon.name,
            },
            species_guess: observation.species_guess,
            user: observation.user && { login: observation.user.login },
            identificationCount: observation.identifications?.length || 0,
            mediaIndex: mediaIndices[observation.id] || 0,
        })),
        [observations, mediaIndices]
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
        };
    }, []);

    const handleSwipeRight = async (index) => {
        const obs = observations[index];
        console.log(`Wants to ID observation: ${obs.id}`);
        setActiveObs(obs);
        setModalVisible(true);
        setIdentificationSubmitting(false);
        setSelectedTaxon(null);
        setComment('');
        setCommentExpanded(false);
        openObservationHistory(obs);
    };

    ObservationDeck.useDeckEventListener('swipe', ({ index, direction }) => {
        stopSoundPlayback();
        if (direction === 'left') markReviewed(observations[index]);
        if (direction === 'right') handleSwipeRight(index);
        if (direction === 'up') openObservation(observations[index]);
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

        const requestId = getIdentificationHistoryRequestId();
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

            if (!mountedRef.current || requestId !== getIdentificationHistoryRequestId()) return;
            console.log(`Successfully identified ${activeObs.id} as ${selectedTaxon.name}`);
            setSelectedTaxon(null);
            setComment('');
            setCommentExpanded(false);
            Keyboard.dismiss();
            await reloadIdentificationHistory(activeObs, requestId);
        } catch (error) {
            console.error("Failed to submit ID:", error);
            alert("Failed to submit ID. Check console.");
        } finally {
            if (mountedRef.current && requestId === getIdentificationHistoryRequestId()) {
                setIdentificationSubmitting(false);
            }
        }
    };

    const closeModal = () => {
        invalidateIdentificationHistory();
        setCommentExpanded(false);
        Keyboard.dismiss();
        stopSoundPlayback();
        setModalVisible(false);
    };

    if (sessionError) {
        return (
            <View style={styles.loadingContainer}>
                <Text style={styles.sessionErrorTitle}>Could not load your iNaturalist account</Text>
                <Text style={styles.sessionErrorText}>{sessionError}</Text>
                <TouchableOpacity style={styles.retryButton} onPress={retrySession}>
                    <Text style={styles.retryButtonText}>Try again</Text>
                </TouchableOpacity>
            </View>
        );
    }

    if (sessionLoading || loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#74ac00" />
                <Text style={styles.loadingText}>
                    {sessionLoading ? 'Loading iNaturalist account...' : 'Loading Observations...'}
                </Text>
            </View>
        );
    }

    if (observations.length === 0) {
        return (
            <View style={styles.container}>
                <SwiperHeader
                    canUndo={canUndo}
                    fontsLoaded={fontsLoaded}
                    onOpenFilters={onOpenFilters}
                    onUndo={undo}
                />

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
            <SwiperHeader
                canUndo={canUndo}
                fontsLoaded={fontsLoaded}
                onOpenFilters={onOpenFilters}
                onUndo={undo}
            />

            <View style={styles.swiperWrapper}>
                <ObservationDeck.Root
                    data={swiperCards}
                    getKey={(card) => String(card.id)}
                    allowedDirections={['left', 'right', 'up']}
                    visibleCardCount={10}
                    undoEnabled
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
                                    mediaIndex={item.mediaIndex}
                                    onMediaIndexChange={(mediaIndex) => (
                                        handleMediaIndexChange(item.id, mediaIndex)
                                    )}
                                    activeSound={activeSound}
                                    audioPlayerStatus={audioPlayerStatus}
                                    onSoundPress={handleSoundPress}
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

            <IdentificationModal
                visible={modalVisible && !mapModalVisible && !detailsModalVisible}
                onClose={closeModal}
                fontsLoaded={fontsLoaded}
                sharedStyles={{
                    historyLoading: styles.historyLoading,
                    mapCloseButton: styles.mapCloseButton,
                    mapCloseIcon: styles.mapCloseIcon,
                    mapCloseFallback: styles.mapCloseFallback,
                    submitButton: styles.submitButton,
                    submitButtonDisabled: styles.submitButtonDisabled,
                    submitButtonText: styles.submitButtonText,
                }}
                observation={activeObs}
                media={activeMedia}
                mediaIndex={activeMediaIndex}
                activeSound={activeSound}
                audioPlayerStatus={audioPlayerStatus}
                onMediaIndexChange={(mediaIndex) => handleMediaIndexChange(activeObs.id, mediaIndex)}
                onSoundPress={handleSoundPress}
                identifications={identifications}
                observationComments={observationComments}
                identificationsLoading={identificationsLoading}
                identificationsError={identificationsError}
                onRetryHistory={() => {
                    if (activeObs) {
                        reloadIdentificationHistory(activeObs);
                    }
                }}
                identificationListRef={identificationListRef}
                onScrollLayout={handleListLayout}
                onScroll={handleListScroll}
                onScrollBeginDrag={handleListScrollBeginDrag}
                commentExpanded={commentExpanded}
                onSelectTaxon={setSelectedTaxon}
                onComposerFocus={handleComposerFocus}
                taxonResultsVisible={taxonResultsVisible}
                onTaxonResultsVisibilityChange={setTaxonResultsVisible}
                comment={comment}
                onCommentChange={setComment}
                onOpenObservation={() => openObservation(activeObs)}
                onShowMap={() => {
                    setCommentExpanded(false);
                    Keyboard.dismiss();
                    setMapModalVisible(true);
                }}
                onShowDetails={() => {
                    setCommentExpanded(false);
                    Keyboard.dismiss();
                    if (activeObs) loadObservationDetails(activeObs);
                }}
                selectedTaxon={selectedTaxon}
                identificationSubmitting={identificationSubmitting}
                onSubmitIdentification={submitIdentification}
                isFavorited={!!favoritedObservationIds[String(activeObs?.id)]}
                favoriteActionLoading={favoriteActionId === String(activeObs?.id)}
                favoriteDisabled={!activeObs || !token || !!favoriteActionId}
                onToggleFavorite={() => toggleFavorite(activeObs)}
            />
            <ObservationDetailsModal
                visible={detailsModalVisible}
                fontsLoaded={fontsLoaded}
                sharedStyles={{
                    historyLoading: styles.historyLoading,
                    mapCloseButton: styles.mapCloseButton,
                    mapCloseIcon: styles.mapCloseIcon,
                    mapCloseFallback: styles.mapCloseFallback,
                    submitButton: styles.submitButton,
                    submitButtonDisabled: styles.submitButtonDisabled,
                    submitButtonText: styles.submitButtonText,
                }}
                details={{
                    observation: activeObs,
                    detailsObservation,
                    detailsLoading,
                    detailsError,
                    annotationTerms,
                    annotationTermsError,
                    currentUserId,
                    annotationActionId,
                    showAttributeOptions,
                    showValueOptions,
                    selectedAnnotationTerm,
                    selectedAnnotationValue,
                    availableAnnotationTerms,
                    annotationAttributeId,
                    annotationValueId,
                    annotationSubmitting,
                    annotationError,
                    projects,
                    observationProjectsError,
                    userProjectResults,
                    projectsLoading,
                    projectsError,
                    projectQuery,
                    projectActionId,
                    projectActionError,
                    userAddedProjectAssociations,
                    copyrightLinkError,
                }}
                actions={{
                    close: closeDetailsModal,
                    removeAnnotation,
                    voteOnAnnotation,
                    setShowAttributeOptions,
                    setShowValueOptions,
                    setAnnotationAttributeId,
                    setAnnotationValueId,
                    submitAnnotation,
                    setProjectQuery,
                    removeObservationFromProject,
                    addObservationToProject,
                    openCopyrightLicense,
                }}
            />
            <ObservationMapModal
                visible={mapModalVisible}
                onClose={() => setMapModalVisible(false)}
                fontsLoaded={fontsLoaded}
                coordinates={activeObsCoordinates}
                title={
                    activeObs?.taxon?.preferred_common_name
                    || activeObs?.taxon?.name
                    || 'Observation'
                }
            />
        </View >
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f5f5' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f5f5f5' },
    loadingText: { color: '#333', fontSize: 16, marginTop: 12 },
    sessionErrorTitle: { color: '#333', fontSize: 18, fontWeight: '600', textAlign: 'center' },
    sessionErrorText: { color: '#666', fontSize: 14, marginTop: 10, textAlign: 'center' },
    retryButton: {
        backgroundColor: '#74ac00',
        borderRadius: 20,
        marginTop: 18,
        paddingHorizontal: 20,
        paddingVertical: 10,
    },
    retryButtonText: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
    cardContainer: { flex: 1, justifyContent: 'center', backgroundColor: 'transparent' },
    historyLoading: { marginVertical: 18 },
    mapCloseButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    mapCloseIcon: { color: '#555', fontFamily: 'FontAwesome', fontSize: 18 },
    mapCloseFallback: { fontFamily: undefined, fontSize: 24 },
    submitButton: {
        paddingVertical: 12,
        paddingHorizontal: 18,
        borderRadius: 100,
        backgroundColor: '#74ac00',
        alignItems: 'center',
    },
    submitButtonDisabled: { backgroundColor: '#a8c878' },
    submitButtonText: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
    swiperWrapper: { flex: 1, position: 'relative', /*zIndex: 9*/ },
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