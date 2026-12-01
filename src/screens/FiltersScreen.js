import axios from 'axios';
import { useFonts } from 'expo-font';
import { useEffect, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import TaxonSearch from '../components/TaxonSearch';

const fontAwesomeFont = require('../../assets/fonts/fontawesome-webfont.ttf');
const INAT_API_URL = 'https://api.inaturalist.org/v1';

const ICONIC_TAXA = [
    { label: 'Birds', value: 'Aves' },
    { label: 'Amphibians', value: 'Amphibia' },
    { label: 'Reptiles', value: 'Reptilia' },
    { label: 'Mammals', value: 'Mammalia' },
    { label: 'Ray-Finned Fishes', value: 'Actinopterygii' },
    { label: 'Mollusks', value: 'Mollusca' },
    { label: 'Arachnids', value: 'Arachnida' },
    { label: 'Insects', value: 'Insecta' },
    { label: 'Plants', value: 'Plantae' },
    { label: 'Fungi', value: 'Fungi' },
    { label: 'Protozoans', value: 'Protozoa' },
    { label: 'Any', value: 'Unknown' },
];

ICONIC_TAXA.forEach(taxon => {
    taxon.link = `https://raw.githubusercontent.com/inaturalist/inaturalist/refs/heads/main/app/assets/images/iconic_taxa/${taxon.value.toLowerCase()}-cccccc-20px.png`;
});

const QUALITY_GRADES = [
    { label: 'Casual', value: 'casual' },
    { label: 'Needs ID', value: 'needs_id' },
    { label: 'Research Grade', value: 'research' },
];

const SHOW_OPTIONS = [
    { label: 'Captive', value: 'captive' },
    { label: 'Threatened', value: 'threatened' },
    { label: 'Introduced', value: 'introduced' },
    { label: 'Popular', value: 'popular' },
    { label: 'Has Sounds', value: 'sounds' },
    { label: 'Has Photos', value: 'photos' },
    { label: 'Disagreements', value: 'disagreements' },
];

const RANKS = [
    { label: 'Kingdom', value: 'kingdom' },
    { label: 'Phylum', value: 'phylum' },
    { label: 'Subphylum', value: 'subphylum' },
    { label: 'Superclass', value: 'superclass' },
    { label: 'Class', value: 'class' },
    { label: 'Subclass', value: 'subclass' },
    { label: 'Infraclass', value: 'infraclass' },
    { label: 'Subterclass', value: 'subterclass' },
    { label: 'Superorder', value: 'superorder' },
    { label: 'Order', value: 'order' },
    { label: 'Suborder', value: 'suborder' },
    { label: 'Infraorder', value: 'infraorder' },
    { label: 'Parvorder', value: 'parvorder' },
    { label: 'Zoosection', value: 'zoosection' },
    { label: 'Zoosubsection', value: 'zoosubsection' },
    { label: 'Superfamily', value: 'superfamily' },
    { label: 'Epifamily', value: 'epifamily' },
    { label: 'Family', value: 'family' },
    { label: 'Subfamily', value: 'subfamily' },
    { label: 'Supertribe', value: 'supertribe' },
    { label: 'Tribe', value: 'tribe' },
    { label: 'Subtribe', value: 'subtribe' },
    { label: 'Genus', value: 'genus' },
    { label: 'Genushybrid', value: 'genushybrid' },
    { label: 'Subgenus', value: 'subgenus' },
    { label: 'Section', value: 'section' },
    { label: 'Subsection', value: 'subsection' },
    { label: 'Complex', value: 'complex' },
    { label: 'Species', value: 'species' },
    { label: 'Hybrid', value: 'hybrid' },
    { label: 'Subspecies', value: 'subspecies' },
    { label: 'Variety', value: 'variety' },
    { label: 'Form', value: 'form' },
    { label: 'Infrahybrid', value: 'infrahybrid' },
];

const SORT_OPTIONS = [
    { label: 'Date Observed', value: 'observed_on' },
    { label: 'Date Updated', value: 'updated_at' },
    { label: 'Faves', value: 'votes' },
    { label: 'Random', value: 'random' },
    { label: 'Geo Score', value: 'geo_score' },
];

const SORT_ORDER_OPTIONS = [
    { label: 'Ascending', value: 'asc' },
    { label: 'Descending', value: 'desc' },
];

const ANNOTATION_OPTIONS = [
    { label: 'Alive or Dead', value: '17' },
    { label: 'Established', value: '33' },
    { label: 'Life Stage', value: '1' },
    { label: 'Leaves', value: '36' },
    { label: 'Evidence of Presence', value: '22' },
    { label: 'Flowers and Fruits', value: '12' },
    { label: 'Sex', value: '9' },
];

const ANNOTATION_VALUE_OPTIONS = [
    { label: 'Alive', value: '18', parent: '17' },
    { label: 'Dead', value: '19', parent: '17' },
    { label: 'Cannot Be Determined', value: '20', parent: '17' },
    { label: 'Not Established', value: '34', parent: '33' },
    { label: 'Adult', value: '2', parent: '1' },
    { label: 'Teneral', value: '3', parent: '1' },
    { label: 'Pupa', value: '4', parent: '1' },
    { label: 'Nymph', value: '5', parent: '1' },
    { label: 'Larva', value: '6', parent: '1' },
    { label: 'Egg', value: '7', parent: '1' },
    { label: 'Juvenile', value: '8', parent: '1' },
    { label: 'Subimago', value: '16', parent: '1' },
    { label: 'Breaking Leaf Buds', value: '37', parent: '36' },
    { label: 'Green Leaves', value: '38', parent: '36' },
    { label: 'Colored Leaves', value: '39', parent: '36' },
    { label: 'No Live Leaves', value: '40', parent: '36' },
    { label: 'Feather', value: '23', parent: '22' },
    { label: 'Organism', value: '24', parent: '22' },
    { label: 'Scat', value: '25', parent: '22' },
    { label: 'Gall', value: '29', parent: '22' },
    { label: 'Track', value: '26', parent: '22' },
    { label: 'Bone', value: '27', parent: '22' },
    { label: 'Molt', value: '28', parent: '22' },
    { label: 'Egg', value: '30', parent: '22' },
    { label: 'Hair', value: '31', parent: '22' },
    { label: 'Leafmine', value: '32', parent: '22' },
    { label: 'Construction', value: '35', parent: '22' },
    { label: 'Flowers', value: '13', parent: '12' },
    { label: 'Fruits or Seeds', value: '14', parent: '12' },
    { label: 'Flower Buds', value: '15', parent: '12' },
    { label: 'No Flowers or Fruits', value: '21', parent: '12' },
    { label: 'Female', value: '10', parent: '9' },
    { label: 'Male', value: '11', parent: '9' },
    { label: 'Cannot Be Determined', value: '20', parent: '9' },
];

export default function FiltersScreen({ initialFilters, onApply, onCancel }) {
    const [fontsLoaded] = useFonts({ FontAwesome: fontAwesomeFont });

    const [locationSearchText, setLocationSearchText] = useState('');
    const [locationResults, setLocationResults] = useState([]);
    const [locationLoading, setLocationLoading] = useState(false);
    const [locationHasSearched, setLocationHasSearched] = useState(false);
    const [selectedPlace, setSelectedPlace] = useState(null);
    const [selectedPlaceId, setSelectedPlaceId] = useState(initialFilters.place_id || '');
    const [selectedTaxon, setSelectedTaxon] = useState(null);
    const [selectedTaxonId, setSelectedTaxonId] = useState(initialFilters.taxon_id || '');

    // Show the selected taxon in the search box if the user comes back to edit filters
    useEffect(() => {
        const taxonId = initialFilters.taxon_id;
        if (!taxonId) return undefined;

        const controller = new AbortController();
        const loadSelectedTaxon = async () => {
            try {
                const response = await axios.get(`${INAT_API_URL}/taxa/${taxonId}`, {
                    signal: controller.signal,
                });
                if (!controller.signal.aborted) {
                    const taxon = response.data?.results?.[0];
                    if (taxon?.id) setSelectedTaxon(taxon);
                }
            } catch (error) {
                if (!controller.signal.aborted) {
                    console.error('Failed to load the selected taxon filter:', error);
                }
            }
        };

        loadSelectedTaxon();
        return () => controller.abort();
    }, [initialFilters.taxon_id]);

    // Show the selected place in the search box if the user comes back to edit filters
    useEffect(() => {
        const placeId = initialFilters.place_id;
        if (!placeId) return undefined;

        const controller = new AbortController();
        const loadSelectedPlace = async () => {
            try {
                const response = await axios.get(`${INAT_API_URL}/places/${placeId}`, {
                    signal: controller.signal,
                });
                if (controller.signal.aborted) return;
                const place = response.data?.results?.[0];
                if (place?.id) {
                    setSelectedPlace(place);
                    setLocationSearchText(place.display_name || place.name || '');
                    setLocationResults([]);
                    setLocationLoading(false);
                }
            } catch (error) {
                if (!controller.signal.aborted) {
                    console.error('Failed to load the selected location filter:', error);
                }
            }
        };

        loadSelectedPlace();
        return () => controller.abort();
    }, [initialFilters.place_id]);

    // Search for locations when the user types in the location search box
    useEffect(() => {
        const query = locationSearchText.trim();
        if (query.length < 2 || selectedPlace) return undefined;

        const controller = new AbortController();
        const timeout = setTimeout(async () => {
            setLocationLoading(true);
            try {
                const response = await axios.get(`${INAT_API_URL}/places/autocomplete`, {
                    params: { q: query, order_by: 'area' },
                    signal: controller.signal,
                });
                if (!controller.signal.aborted) {
                    setLocationResults(response.data?.results || []);
                    setLocationHasSearched(true);
                }
            } catch (error) {
                if (!controller.signal.aborted) {
                    console.error('Location search failed:', error);
                }
            } finally {
                if (!controller.signal.aborted) setLocationLoading(false);
            }
        }, 350);

        return () => {
            clearTimeout(timeout);
            controller.abort();
        };
    }, [locationSearchText, selectedPlace]);

    // Initialize with existing filters if the user comes back to edit them
    const [iconicTaxon, setIconicTaxon] = useState(initialFilters.iconic_taxa || '');

    // Defaults to 'needs_id' so one is always selected initially
    const [qualityGrades, setQualityGrades] = useState(
        initialFilters.quality_grade ? initialFilters.quality_grade.split(',') : ['needs_id']
    );

    // Initialize with existing filters if the user comes back to edit them
    const [showOptions, setShowOptions] = useState(
        SHOW_OPTIONS.filter(option => initialFilters[option.value]).map(option => option.value)
    );

    const [hrank, setHrank] = useState(initialFilters.hrank || '');
    const [lrank, setLrank] = useState(initialFilters.lrank || '');
    const [activeDropdown, setActiveDropdown] = useState(null); // 'high' | 'low' | null

    const [sortBy, setSortBy] = useState(initialFilters.order_by || '');
    const [sortOrder, setSortOrder] = useState(initialFilters.order || 'desc'); // 'asc' or 'desc'

    const [withAnnotation, setWithAnnotation] = useState(initialFilters.term_id || '');
    const [withAnnotationValue, setWithAnnotationValue] = useState(initialFilters.term_value_id || '');
    const [withoutAnnotation, setWithoutAnnotation] = useState(initialFilters.without_term_id || '');
    const [withoutAnnotationValue, setWithoutAnnotationValue] = useState(initialFilters.without_term_value_id || '');

    const toggleQualityGrade = (value) => {
        if (qualityGrades.includes(value)) {
            // Block unchecking if it's the last one left
            if (qualityGrades.length === 1) return;
            setQualityGrades(qualityGrades.filter(g => g !== value));
        } else {
            setQualityGrades([...qualityGrades, value]);
        }
    };

    const applyFilters = () => {
        const newFilters = {};
        if (iconicTaxon && iconicTaxon !== 'Unknown') newFilters.iconic_taxa = iconicTaxon;
        if (selectedTaxonId) newFilters.taxon_id = selectedTaxonId;
        if (selectedPlaceId) newFilters.place_id = selectedPlaceId;

        if (qualityGrades.length > 0) {
            newFilters.quality_grade = qualityGrades.join(',');
        }

        if (showOptions.length > 0) {
            showOptions.forEach(option => {
                newFilters[option] = true;
                if (option === 'captive') newFilters.quality_grade = 'casual';
            });
        }

        if (hrank) newFilters.hrank = hrank;
        if (lrank) newFilters.lrank = lrank;
        if (sortBy) newFilters.order_by = sortBy;
        if (sortOrder && sortOrder !== 'desc') newFilters.order = sortOrder;
        if (withAnnotation) newFilters.term_id = withAnnotation;
        if (withAnnotationValue) newFilters.term_value_id = withAnnotationValue;
        if (withoutAnnotation) newFilters.without_term_id = withoutAnnotation;
        if (withoutAnnotationValue) newFilters.without_term_value_id = withoutAnnotationValue;

        onApply(newFilters);
    };

    return (
        <View style={styles.screen}>
            <ScrollView style={styles.scrollArea} contentContainerStyle={styles.scrollContent}>
                <View style={styles.container}>
                    <Text style={styles.sectionTitle}>Search</Text>
                    <View style={styles.searchFieldsRow}>
                        <View style={[styles.searchField, styles.taxonSearchField]}>
                            <TaxonSearch
                                key={selectedTaxonId || 'no-taxon'}
                                initialTaxon={selectedTaxon}
                                onSelectTaxon={(taxon) => {
                                    setSelectedTaxon(taxon);
                                    setSelectedTaxonId(taxon?.id || '');
                                }}
                                compact
                            />
                            {selectedTaxon ? (
                                <TouchableOpacity
                                    style={styles.clearSearchButton}
                                    onPress={() => {
                                        setSelectedTaxon(null);
                                        setSelectedTaxonId('');
                                    }}
                                    accessibilityRole="button"
                                    accessibilityLabel="Clear selected taxon"
                                >
                                    <Text style={styles.clearSearchText}>Clear taxon</Text>
                                </TouchableOpacity>
                            ) : null}
                        </View>
                        <View style={[styles.searchField, styles.locationSearchField]}>
                            <TextInput
                                style={styles.searchInput}
                                placeholder="Location..."
                                value={locationSearchText}
                                onChangeText={(text) => {
                                    setLocationSearchText(text);
                                    setSelectedPlace(null);
                                    setSelectedPlaceId('');
                                    setLocationResults([]);
                                    setLocationLoading(false);
                                    setLocationHasSearched(false);
                                }}
                                accessibilityLabel="Search locations"
                            />
                            {locationLoading ? (
                                <View style={styles.locationStatusPanel}>
                                    <Text style={styles.searchStatus}>Searching locations...</Text>
                                </View>
                            ) : null}
                            {!locationLoading && locationHasSearched && locationSearchText.trim().length >= 2
                                && !selectedPlace && locationResults.length === 0 ? (
                                <View style={styles.locationStatusPanel}>
                                    <Text style={styles.searchStatus}>No matching locations found.</Text>
                                </View>
                            ) : null}
                            {locationResults.length > 0 && !selectedPlace ? (
                                <View style={styles.locationResults}>
                                    {locationResults.slice(0, 5).map((place) => (
                                        <TouchableOpacity
                                            key={place.id}
                                            style={styles.locationResult}
                                            onPress={() => {
                                                setSelectedPlace(place);
                                                setSelectedPlaceId(place.id);
                                                setLocationSearchText(place.display_name || place.name || '');
                                                setLocationResults([]);
                                                setLocationLoading(false);
                                                setLocationHasSearched(false);
                                            }}
                                            accessibilityRole="button"
                                            accessibilityLabel={`Select location ${place.display_name || place.name}`}
                                        >
                                            <Text style={styles.locationResultName}>
                                                {place.display_name || place.name}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            ) : null}
                            {selectedPlace ? (
                                <TouchableOpacity
                                    style={styles.clearSearchButton}
                                    onPress={() => {
                                        setSelectedPlace(null);
                                        setSelectedPlaceId('');
                                        setLocationSearchText('');
                                        setLocationResults([]);
                                        setLocationLoading(false);
                                        setLocationHasSearched(false);
                                    }}
                                    accessibilityRole="button"
                                    accessibilityLabel="Clear selected location"
                                >
                                    <Text style={styles.clearSearchText}>Clear location</Text>
                                </TouchableOpacity>
                            ) : null}
                        </View>
                    </View>

                    {/* Quality Grade Section */}
                    <Text style={styles.sectionTitle}>Quality Grade</Text>
                    <View style={styles.rowContainer}>
                        {QUALITY_GRADES.map((grade) => {
                            const isSelected = qualityGrades.includes(grade.value);
                            return (
                                <TouchableOpacity
                                    key={grade.value}
                                    style={[styles.checkboxCard, isSelected && styles.filterOptionSelected]}
                                    onPress={() => toggleQualityGrade(grade.value)}
                                >
                                    {/* Updated to a square box with a checkmark */}
                                    <View style={[styles.checkboxBox, isSelected && styles.checkboxBoxSelected]}>
                                        {isSelected && <Text style={styles.checkmark}>✓</Text>}
                                    </View>
                                    <Text style={[styles.filterText, isSelected && styles.filterTextSelected]}>
                                        {grade.label}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    <View style={styles.separator} />

                    {/* Iconic Taxa Section */}
                    <Text style={styles.sectionTitle}>Categories</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, justifyContent: 'center' }}>
                        {ICONIC_TAXA.map((taxon) => (
                            <TouchableOpacity
                                key={taxon.label}
                                style={[
                                    styles.filterOption,
                                    iconicTaxon === taxon.value && styles.filterOptionSelected
                                ]}
                                onPress={() => {
                                    if (iconicTaxon === taxon.value)
                                        setIconicTaxon('');
                                    else
                                        setIconicTaxon(taxon.value);
                                }}
                            >
                                <Image
                                    source={{ uri: taxon.link }}
                                    style={[
                                        styles.taxonIcon,
                                        iconicTaxon === taxon.value && styles.taxonIconSelected,
                                    ]}
                                />
                                <Text style={[
                                    styles.filterText,
                                    iconicTaxon === taxon.value && styles.filterTextSelected
                                ]}>
                                    {taxon.label}
                                </Text>

                            </TouchableOpacity>
                        ))}
                    </View>

                    <View style={styles.separator} />

                    {/* Show Section */}
                    <Text style={styles.sectionTitle}>Show</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, justifyContent: 'center' }}>
                        {SHOW_OPTIONS.map((option) => (
                            <TouchableOpacity
                                key={option.label}
                                style={[
                                    styles.filterOption,
                                    showOptions.includes(option.value) && styles.filterOptionSelected
                                ]}
                                onPress={() => {
                                    if (showOptions.includes(option.value))
                                        setShowOptions(showOptions.filter(value => value !== option.value));
                                    else
                                        setShowOptions([...showOptions, option.value]);
                                }}
                            >
                                <Text style={[
                                    styles.filterText,
                                    showOptions.includes(option.value) && styles.filterTextSelected
                                ]}>
                                    {option.label}
                                </Text>

                            </TouchableOpacity>
                        ))}
                    </View>

                    <View style={styles.separator} />

                    {/* Rank Section */}
                    <Text style={styles.sectionTitle}>Rank</Text>
                    <View style={styles.rowContainer}>
                        <View style={styles.rankColumn}>
                            <Text style={styles.subSectionTitle}>High</Text>
                            <TouchableOpacity
                                style={[styles.dropdownTrigger, styles.rankDropdownTrigger, hrank && styles.filterOptionSelected]}
                                onPress={() => setActiveDropdown('high')}
                            >
                                <Text style={[styles.dropdownValue, hrank && styles.filterTextSelected]}>
                                    {hrank ? RANKS.find(r => r.value === hrank)?.label : 'High'}
                                </Text>
                            </TouchableOpacity>
                        </View>

                        <View style={styles.rankColumn}>
                            <Text style={styles.subSectionTitle}>Low</Text>
                            <TouchableOpacity
                                style={[styles.dropdownTrigger, styles.rankDropdownTrigger, lrank && styles.filterOptionSelected]}
                                onPress={() => setActiveDropdown('low')}
                            >
                                <Text style={[styles.dropdownValue, lrank && styles.filterTextSelected]}>
                                    {lrank ? RANKS.find(r => r.value === lrank)?.label : 'Low'}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                    {/* Rank Selection Modal */}
                    <Modal
                        visible={activeDropdown === 'high' || activeDropdown === 'low'}
                        animationType="slide"
                        transparent={true}
                    >
                        <View style={styles.modalOverlay}>
                            <Pressable
                                style={styles.modalBackdrop}
                                onPress={() => setActiveDropdown(null)}
                                accessibilityRole="button"
                                accessibilityLabel="Close options"
                            />
                            <View style={styles.modalContent}>
                                <View style={styles.modalHeader}>
                                    <Text style={styles.modalTitle}>
                                        Select {activeDropdown === 'high' ? 'High' : 'Low'} Rank
                                    </Text>
                                    <TouchableOpacity
                                        style={styles.closeModalButton}
                                        onPress={() => setActiveDropdown(null)}
                                        accessibilityRole="button"
                                        accessibilityLabel="Close options"
                                    >
                                        <Text style={[
                                            styles.cancelTopButtonIcon,
                                            !fontsLoaded && styles.cancelTopButtonFallback,
                                        ]}>
                                            {fontsLoaded ? '\uF00D' : '×'}
                                        </Text>
                                    </TouchableOpacity>
                                </View>

                                {/* Option to clear/reset */}
                                <TouchableOpacity
                                    style={styles.rankOption}
                                    onPress={() => {
                                        if (activeDropdown === 'high') setHrank('');
                                        if (activeDropdown === 'low') setLrank('');
                                        setActiveDropdown(null);
                                    }}
                                >
                                    <Text style={[styles.rankText, { color: '#888', fontStyle: 'italic' }]}>
                                        None (Default)
                                    </Text>
                                </TouchableOpacity>

                                <ScrollView style={{ maxHeight: 300 }}>
                                    {RANKS.map((rank) => (
                                        <TouchableOpacity
                                            key={rank.value}
                                            style={styles.rankOption}
                                            onPress={() => {
                                                if (activeDropdown === 'high') setHrank(rank.value);
                                                if (activeDropdown === 'low') setLrank(rank.value);
                                                setActiveDropdown(null);
                                            }}
                                        >
                                            <Text style={styles.rankText}>{rank.label}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>

                            </View>
                        </View>
                    </Modal>

                    <View style={styles.separator} />

                    {/* Sort By Section */}
                    <Text style={styles.sectionTitle}>Sort By</Text>
                    <View style={styles.rowContainer}>
                        {/* Sort By Trigger */}
                        <TouchableOpacity
                            style={[styles.dropdownTrigger, sortBy && styles.filterOptionSelected]}
                            onPress={() => setActiveDropdown('sortBy')}
                        >
                            <Text style={[styles.dropdownValue, sortBy && styles.filterTextSelected]}>
                                {sortBy ? SORT_OPTIONS.find(r => r.value === sortBy)?.label : 'Date Added'}
                            </Text>
                        </TouchableOpacity>

                        {/* Sort Order Trigger */}
                        <TouchableOpacity
                            style={[styles.dropdownTrigger, sortOrder && !(sortOrder === 'desc' && !sortBy) && styles.filterOptionSelected]}
                            onPress={() => setActiveDropdown('sortOrder')}
                        >
                            <Text style={[styles.dropdownValue, sortOrder && !(sortOrder === 'desc' && !sortBy) && styles.filterTextSelected]}>
                                {sortOrder === 'asc' ? 'Ascending' : sortOrder === 'desc' ? 'Descending' : 'None'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                    {/* Sort Selection Modal */}
                    <Modal
                        visible={activeDropdown === 'sortBy' || activeDropdown === 'sortOrder'}
                        animationType="slide"
                        transparent={true}
                    >
                        <View style={styles.modalOverlay}>
                            <Pressable
                                style={styles.modalBackdrop}
                                onPress={() => setActiveDropdown(null)}
                                accessibilityRole="button"
                                accessibilityLabel="Close options"
                            />
                            <View style={styles.modalContent}>
                                <View style={styles.modalHeader}>
                                    <Text style={styles.modalTitle}>
                                        {activeDropdown === 'sortBy' ? 'Sort By' : 'Sort Order'}
                                    </Text>
                                    <TouchableOpacity
                                        style={styles.closeModalButton}
                                        onPress={() => setActiveDropdown(null)}
                                        accessibilityRole="button"
                                        accessibilityLabel="Close options"
                                    >
                                        <Text style={[
                                            styles.cancelTopButtonIcon,
                                            !fontsLoaded && styles.cancelTopButtonFallback,
                                        ]}>
                                            {fontsLoaded ? '\uF00D' : '×'}
                                        </Text>
                                    </TouchableOpacity>
                                </View>

                                {/* Option to clear/reset */}
                                <TouchableOpacity
                                    style={styles.rankOption}
                                    onPress={() => {
                                        if (activeDropdown === 'sortBy') setSortBy('');
                                        if (activeDropdown === 'sortOrder') setSortOrder('');
                                        setActiveDropdown(null);
                                    }}
                                >
                                    <Text style={[styles.rankText, { color: '#888', fontStyle: 'italic' }]}>
                                        None (Default)
                                    </Text>
                                </TouchableOpacity>

                                <ScrollView style={{ maxHeight: 300 }}>
                                    {(activeDropdown === 'sortOrder' ? SORT_ORDER_OPTIONS : SORT_OPTIONS).map((sort) => (
                                        <TouchableOpacity
                                            key={sort.value}
                                            style={styles.rankOption}
                                            onPress={() => {
                                                if (activeDropdown === 'sortBy') setSortBy(sort.value);
                                                if (activeDropdown === 'sortOrder') setSortOrder(sort.value);
                                                setActiveDropdown(null);
                                            }}
                                        >
                                            <Text style={styles.rankText}>{sort.label}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>

                            </View>
                        </View>
                    </Modal>

                    <View style={styles.separator} />

                    {/* Annotations Section */}
                    <Text style={styles.sectionTitle}>Annotations</Text>
                    <Text style={styles.subSectionTitle}>With Annotations</Text>
                    <View style={styles.rowContainer}>
                        {/* With Annotation Trigger */}
                        <TouchableOpacity
                            style={[styles.dropdownTrigger, withAnnotation && styles.filterOptionSelected]}
                            onPress={() => setActiveDropdown('withAnnotation')}
                        >
                            <Text style={[styles.dropdownValue, withAnnotation && styles.filterTextSelected]}>
                                {withAnnotation ? ANNOTATION_OPTIONS.find(r => r.value === withAnnotation)?.label : 'With Annotation'}
                            </Text>
                        </TouchableOpacity>

                        {/* With Annotation Value Trigger */}
                        <TouchableOpacity
                            style={[styles.dropdownTrigger, withAnnotationValue && styles.filterOptionSelected]}
                            onPress={() => setActiveDropdown('withAnnotationValue')}
                        >
                            <Text style={[styles.dropdownValue, withAnnotationValue && styles.filterTextSelected]}>
                                {withAnnotationValue ? ANNOTATION_VALUE_OPTIONS.find(r => r.value === withAnnotationValue)?.label : 'Any'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                    {/* With Annotation Modal */}
                    <Modal
                        visible={activeDropdown === 'withAnnotation' || activeDropdown === 'withAnnotationValue'}
                        animationType="slide"
                        transparent={true}
                    >
                        <View style={styles.modalOverlay}>
                            <Pressable
                                style={styles.modalBackdrop}
                                onPress={() => setActiveDropdown(null)}
                                accessibilityRole="button"
                                accessibilityLabel="Close options"
                            />
                            <View style={styles.modalContent}>
                                <View style={styles.modalHeader}>
                                    <Text style={styles.modalTitle}>
                                        {activeDropdown === 'withAnnotation' ? 'With Annotation' : 'With Annotation Value'}
                                    </Text>
                                    <TouchableOpacity
                                        style={styles.closeModalButton}
                                        onPress={() => setActiveDropdown(null)}
                                        accessibilityRole="button"
                                        accessibilityLabel="Close options"
                                    >
                                        <Text style={[
                                            styles.cancelTopButtonIcon,
                                            !fontsLoaded && styles.cancelTopButtonFallback,
                                        ]}>
                                            {fontsLoaded ? '\uF00D' : '×'}
                                        </Text>
                                    </TouchableOpacity>
                                </View>

                                {/* Option to clear/reset */}
                                <TouchableOpacity
                                    style={styles.rankOption}
                                    onPress={() => {
                                        if (activeDropdown === 'withAnnotation') setWithAnnotation('');
                                        if (activeDropdown === 'withAnnotationValue') setWithAnnotationValue('');
                                        setActiveDropdown(null);
                                    }}
                                >
                                    <Text style={[styles.rankText, { color: '#888', fontStyle: 'italic' }]}>
                                        None (Default)
                                    </Text>
                                </TouchableOpacity>

                                <ScrollView style={{ maxHeight: 300 }}>
                                    {/* only ones where the value option parent is the current annotation value */}
                                    {(activeDropdown === 'withAnnotationValue' ? ANNOTATION_VALUE_OPTIONS.filter(option => option.parent === withAnnotation) : ANNOTATION_OPTIONS).map((sort) => (
                                        <TouchableOpacity
                                            key={sort.value}
                                            style={styles.rankOption}
                                            onPress={() => {
                                                if (activeDropdown === 'withAnnotation') setWithAnnotation(sort.value);
                                                if (activeDropdown === 'withAnnotationValue') setWithAnnotationValue(sort.value);
                                                setActiveDropdown(null);
                                            }}
                                        >
                                            <Text style={styles.rankText}>{sort.label}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>

                            </View>
                        </View>
                    </Modal>

                    <Text style={styles.subSectionTitle}>Without Annotations</Text>
                    <View style={styles.rowContainer}>
                        {/* Without Annotation Trigger */}
                        <TouchableOpacity
                            style={[styles.dropdownTrigger, withoutAnnotation && styles.filterOptionSelected]}
                            onPress={() => setActiveDropdown('withoutAnnotation')}
                        >
                            <Text style={[styles.dropdownValue, withoutAnnotation && styles.filterTextSelected]}>
                                {withoutAnnotation ? ANNOTATION_OPTIONS.find(r => r.value === withoutAnnotation)?.label : 'Without Annotation'}
                            </Text>
                        </TouchableOpacity>

                        {/* Without Annotation Value Trigger */}
                        <TouchableOpacity
                            style={[styles.dropdownTrigger, withoutAnnotationValue && styles.filterOptionSelected]}
                            onPress={() => setActiveDropdown('withoutAnnotationValue')}
                        >
                            <Text style={[styles.dropdownValue, withoutAnnotationValue && styles.filterTextSelected]}>
                                {withoutAnnotationValue ? ANNOTATION_VALUE_OPTIONS.find(r => r.value === withoutAnnotationValue)?.label : 'Any'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                    {/* Without Annotation Modal */}
                    <Modal
                        visible={activeDropdown === 'withoutAnnotation' || activeDropdown === 'withoutAnnotationValue'}
                        animationType="slide"
                        transparent={true}
                    >
                        <View style={styles.modalOverlay}>
                            <Pressable
                                style={styles.modalBackdrop}
                                onPress={() => setActiveDropdown(null)}
                                accessibilityRole="button"
                                accessibilityLabel="Close options"
                            />
                            <View style={styles.modalContent}>
                                <View style={styles.modalHeader}>
                                    <Text style={styles.modalTitle}>
                                        {activeDropdown === 'withoutAnnotation' ? 'Without Annotation' : 'Without Annotation Value'}
                                    </Text>
                                    <TouchableOpacity
                                        style={styles.closeModalButton}
                                        onPress={() => setActiveDropdown(null)}
                                        accessibilityRole="button"
                                        accessibilityLabel="Close options"
                                    >
                                        <Text style={[
                                            styles.cancelTopButtonIcon,
                                            !fontsLoaded && styles.cancelTopButtonFallback,
                                        ]}>
                                            {fontsLoaded ? '\uF00D' : '×'}
                                        </Text>
                                    </TouchableOpacity>
                                </View>

                                {/* Option to clear/reset */}
                                <TouchableOpacity
                                    style={styles.rankOption}
                                    onPress={() => {
                                        if (activeDropdown === 'withoutAnnotation') setWithoutAnnotation('');
                                        if (activeDropdown === 'withoutAnnotationValue') setWithoutAnnotationValue('');
                                        setActiveDropdown(null);
                                    }}
                                >
                                    <Text style={[styles.rankText, { color: '#888', fontStyle: 'italic' }]}>
                                        None (Default)
                                    </Text>
                                </TouchableOpacity>

                                <ScrollView style={{ maxHeight: 300 }}>
                                    {/* only ones where the value option parent is the current annotation value */}
                                    {(activeDropdown === 'withoutAnnotationValue' ? ANNOTATION_VALUE_OPTIONS.filter(option => option.parent === withoutAnnotation) : ANNOTATION_OPTIONS).map((sort) => (
                                        <TouchableOpacity
                                            key={sort.value}
                                            style={styles.rankOption}
                                            onPress={() => {
                                                if (activeDropdown === 'withoutAnnotation') setWithoutAnnotation(sort.value);
                                                if (activeDropdown === 'withoutAnnotationValue') setWithoutAnnotationValue(sort.value);
                                                setActiveDropdown(null);
                                            }}
                                        >
                                            <Text style={styles.rankText}>{sort.label}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>

                            </View>
                        </View>
                    </Modal>

                </View>
            </ScrollView>
            <View style={styles.footer}>
                <TouchableOpacity
                    style={styles.startButton}
                    onPress={applyFilters}
                    accessibilityRole="button"
                >
                    <Text style={{ color: 'white', fontSize: 16, fontWeight: 'bold' }}>Identify</Text>
                </TouchableOpacity>
            </View>
            <View pointerEvents="box-none" style={styles.headerContainer}>
                <TouchableOpacity
                    style={styles.cancelTopButton}
                    onPress={onCancel}
                    accessibilityRole="button"
                    accessibilityLabel="Close filters"
                >
                    <Text style={[
                        styles.cancelTopButtonIcon,
                        !fontsLoaded && styles.cancelTopButtonFallback,
                    ]}>
                        {fontsLoaded ? '\uF00D' : '×'}
                    </Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1 },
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
    cancelTopButton: {
        width: 40,
        height: 40,
        // borderRadius: 20,
        // borderWidth: 1,
        // borderColor: '#ddd',
        // backgroundColor: '#f8f8f8',
        alignItems: 'center',
        justifyContent: 'center',
    },
    cancelTopButtonIcon: { color: '#555', fontFamily: 'FontAwesome', fontSize: 18 },
    cancelTopButtonFallback: { fontFamily: undefined, fontSize: 24 },
    container: { flex: 1, backgroundColor: '#f5f5f5', padding: 20, paddingTop: 60 },
    sectionTitle: { fontSize: 18, fontWeight: '600', marginBottom: 10, marginTop: 10, color: '#333' },
    subSectionTitle: { fontSize: 12, fontWeight: '500', marginTop: 8, color: '#666' },
    searchFieldsRow: {
        position: 'relative',
        zIndex: 10,
        elevation: 10,
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
    },
    searchField: { flex: 1, minWidth: 0, marginBottom: 12 },
    taxonSearchField: { zIndex: 3, elevation: 3 },
    locationSearchField: { position: 'relative', zIndex: 2, elevation: 2 },
    searchInput: {
        minHeight: 44,
        borderWidth: 1,
        borderColor: '#ccc',
        paddingHorizontal: 12,
        borderRadius: 8,
        backgroundColor: '#fff',
        color: '#333',
    },
    locationResults: {
        position: 'absolute',
        top: 48,
        left: 0,
        right: 0,
        zIndex: 20,
        elevation: 20,
        maxHeight: 220,
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        backgroundColor: '#fff',
        overflow: 'hidden',
    },
    locationStatusPanel: {
        position: 'absolute',
        top: 48,
        left: 0,
        right: 0,
        zIndex: 20,
        elevation: 20,
        padding: 10,
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        backgroundColor: '#fff',
    },
    locationResult: {
        minHeight: 44,
        justifyContent: 'center',
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    locationResultName: { color: '#333', fontSize: 14 },
    searchStatus: { color: '#666', fontSize: 12 },
    searchError: { color: '#a33', fontSize: 12, marginTop: 6 },
    clearSearchButton: { alignSelf: 'flex-start', paddingVertical: 8 },
    clearSearchText: { color: '#568300', fontSize: 13, fontWeight: '600' },

    // Side-by-side row styling
    rowContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15, gap: 8 },
    checkboxCard: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        backgroundColor: 'white',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#ddd',
        justifyContent: 'center'
    },

    rankColumn: { flex: 1, gap: 6 },

    // Mini indicator dot/circle inside the check card
    checkboxBox: {
        width: 16,
        height: 16,
        borderRadius: 3,
        borderWidth: 1,
        borderColor: '#666',
        marginRight: 6,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'white'
    },
    checkboxBoxSelected: {
        backgroundColor: 'white',
        borderColor: 'white'
    },
    checkmark: {
        color: '#74ac00',
        fontSize: 15,
        lineHeight: 13,
        transform: [{ translateY: -1 }],
    },

    scrollArea: { flex: 1 },
    filterOption: { flexDirection: 'row', alignItems: 'center', padding: 15, backgroundColor: 'white', borderRadius: 8, marginBottom: 10, borderWidth: 1, borderColor: '#ddd' },
    filterOptionSelected: { backgroundColor: '#bbb' },
    taxonIcon: { width: 20, height: 20, marginRight: 10, resizeMode: 'contain' },
    taxonIconSelected: { tintColor: '#74ac00' },
    filterText: { fontSize: 14, color: '#333', fontWeight: '500' },
    filterTextSelected: { color: 'white', fontWeight: 'bold' },

    scrollContent: { paddingBottom: 20 },
    footer: {
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 20,
        backgroundColor: '#f5f5f5',
    },
    startButton: { backgroundColor: '#74ac00', padding: 15, borderRadius: 100, alignItems: 'center' },

    dropdownTrigger: {
        flex: 1,
        minHeight: 44,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 12,
        backgroundColor: 'white',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#ddd',
    },
    rankDropdownTrigger: { flex: 0, width: '100%' },
    dropdownValue: { fontSize: 14, color: '#333', fontWeight: 'bold' },

    modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
    modalBackdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
    modalContent: { backgroundColor: 'white', padding: 20, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '60%' },
    modalHeader: {
        position: 'relative',
        minHeight: 40,
        justifyContent: 'center',
        marginBottom: 15,
    },
    modalTitle: { paddingHorizontal: 40, fontSize: 18, fontWeight: 'bold', textAlign: 'center' },
    closeModalButton: {
        position: 'absolute',
        top: 0,
        right: 0,
        width: 40,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    rankOption: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#eee' },
    rankText: { fontSize: 16, color: '#333' },
    separator: { height: 1, backgroundColor: '#ddd', marginVertical: 15 },
});