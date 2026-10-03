import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useEffect, useState } from 'react';
import { Button, Modal, StyleSheet, Text, TextInput, View } from 'react-native';
import Swiper from 'react-native-deck-swiper';
import ObservationCard from '../components/ObservationCard';
import TaxonSearch from '../components/TaxonSearch';

export default function SwiperScreen() {
    const [observations, setObservations] = useState([]);
    const [token, setToken] = useState(null);

    // State for the Modal and IDs
    const [modalVisible, setModalVisible] = useState(false);
    const [activeObs, setActiveObs] = useState(null);
    const [selectedTaxon, setSelectedTaxon] = useState(null);
    const [comment, setComment] = useState('');

    useEffect(() => {
        setupApp();
    }, []);

    const setupApp = async () => {
        const savedToken = await AsyncStorage.getItem('iNatToken');
        setToken(savedToken);
        if (savedToken) {
            fetchObservations(savedToken);
        }
    };

    const fetchObservations = async (apiToken) => {
        // TODO: Replace this URL with custom filter parameters later
        try {
            // Fetching needs_id observations, pass the token in the headers.
            const response = await axios.get('https://api.inaturalist.org/v1/observations?reviewed=false&term_id=22&term_value_id=27&quality_grade=needs_id&verifiable=any', {
                params: { identifications: 'needs_id', per_page: 10 },
                headers: { Authorization: apiToken }
            });
            setObservations(response.data.results);
        } catch (error) {
            console.error("Error fetching observations:", error);
        }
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
            setModalVisible(false);
        } catch (error) {
            console.error("Failed to submit ID:", error);
            alert("Failed to submit ID. Check console.");
        }
    };

    const closeModal = () => {
        setModalVisible(false);
    };

    if (observations.length === 0) {
        return (
            <View style={styles.loadingContainer}>
                <Text style={styles.loadingText}>Loading Observations...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Swiper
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
                cardIndex={0}
                backgroundColor={'#111'}
                stackSize={3}
                disableBottomSwipe={true}
                disableTopSwipe={true}
            />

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
                            value={comment}
                            onChangeText={setComment}
                            multiline={true}
                        />

                        <View style={styles.modalButtons}>
                            <Button title="Cancel" color="red" onPress={closeModal} />
                            {/* Disable submit button if no taxon is selected */}
                            <Button
                                title="Submit ID"
                                onPress={submitIdentification}
                                disabled={!selectedTaxon}
                            />
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#111' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#111' },
    loadingText: { color: 'white', fontSize: 18 },
    cardContainer: { flex: 0.75, borderRadius: 15 },
    modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
    modalContent: { backgroundColor: 'white', padding: 20, borderTopLeftRadius: 20, borderTopRightRadius: 20, height: '50%' },
    modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 15 },
    input: { borderWidth: 1, borderColor: '#ccc', padding: 12, borderRadius: 8, marginBottom: 20, backgroundColor: '#f9f9f9' },
    modalButtons: { flexDirection: 'row', justifyContent: 'space-between' }
});