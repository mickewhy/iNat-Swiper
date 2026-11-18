import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Modal, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Swiper from 'react-native-deck-swiper';
import ObservationCard from '../components/ObservationCard';
import TaxonSearch from '../components/TaxonSearch';

const PAGE_SIZE = 10;

export default function SwiperScreen({ filters, onOpenFilters }) {
    const [observations, setObservations] = useState([]);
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

    // State for the Modal and IDs
    const [modalVisible, setModalVisible] = useState(false);
    const [activeObs, setActiveObs] = useState(null);
    const [selectedTaxon, setSelectedTaxon] = useState(null);
    const [comment, setComment] = useState('');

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
                setObservations([]);
            }

            const requestParams = { per_page: 10, ...filters };
            const url = new URL('https://api.inaturalist.org/v1/observations');
            Object.keys(requestParams).forEach(key => url.searchParams.append(key, requestParams[key]));
            console.log("Fetching from URL:", url.toString());
            const response = await axios.get('https://api.inaturalist.org/v1/observations', {
                params: { reviewed: false, per_page: PAGE_SIZE, page, ...filters },
                headers: { Authorization: apiToken } // Pass the token in the headers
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
        setActiveObs(obs);
        setModalVisible(true);
        setSelectedTaxon(null);
        setComment('');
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
        setModalVisible(false);
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#74ac00" />
                <Text style={styles.loadingText}>Loading Observations...</Text>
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
                                <ObservationCard observation={card} />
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
            <Modal visible={modalVisible} animationType="slide" transparent={true}>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Suggest an Identification</Text>

                        {/* Search Component */}
                        <TaxonSearch onSelectTaxon={(taxon) => setSelectedTaxon(taxon)} />

                        {/* Comment Box */}
                        <TextInput
                            style={styles.commentInput}
                            placeholder="Add a comment (optional)..."
                            placeholderTextColor="#888"
                            value={comment}
                            onChangeText={setComment}
                            multiline={true}
                        />

                        <View style={styles.modalButtons}>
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
        backgroundColor: '#fff',
        padding: 20,
        paddingBottom: 28,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        maxHeight: '85%',
    },
    modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#333', marginBottom: 15 },
    commentInput: {
        minHeight: 84,
        borderWidth: 1,
        borderColor: '#ddd',
        padding: 12,
        borderRadius: 8,
        marginBottom: 16,
        backgroundColor: '#f8f8f8',
        color: '#333',
        textAlignVertical: 'top',
    },
    modalButtons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
    cancelButton: {
        minWidth: 100,
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 100,
        borderWidth: 1,
        borderColor: '#ddd',
        alignItems: 'center',
    },
    cancelButtonText: { color: '#555', fontSize: 15, fontWeight: '600' },
    submitButton: {
        minWidth: 120,
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 100,
        backgroundColor: '#74ac00',
        alignItems: 'center',
    },
    submitButtonDisabled: { backgroundColor: '#a8c878' },
    submitButtonText: { color: '#fff', fontSize: 15, fontWeight: 'bold' },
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