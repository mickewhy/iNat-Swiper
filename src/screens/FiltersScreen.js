import axios from 'axios';
import { useFonts } from 'expo-font';
import { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import FilterSelectionModal from '../components/FilterSelectionModal';
import TaxonSearch from '../components/TaxonSearch';
import useLocationFilter from '../hooks/useLocationFilter';
import useObservationFilters from '../hooks/useObservationFilters';
import {
    ANNOTATION_OPTIONS,
    ANNOTATION_VALUE_OPTIONS,
    ICONIC_TAXA,
    QUALITY_GRADES,
    RANKS,
    SHOW_OPTIONS,
    SORT_OPTIONS,
    SORT_ORDER_OPTIONS,
} from '../constants/filterOptions';

const fontAwesomeFont = require('../../assets/fonts/fontawesome-webfont.ttf');
const INAT_API_URL = 'https://api.inaturalist.org/v1';

export default function FiltersScreen({ initialFilters, onApply, onCancel }) {
    const [fontsLoaded] = useFonts({ FontAwesome: fontAwesomeFont });

    const [selectedTaxon, setSelectedTaxon] = useState(null);
    const locationFilter = useLocationFilter(initialFilters.place_id);
    const {
        locationSearchText,
        locationResults,
        locationLoading,
        locationHasSearched,
        selectedPlace,
        selectedPlaceId,
        updateLocationSearchText,
        selectPlace,
        clearPlace,
    } = locationFilter;
    const filters = useObservationFilters({
        initialFilters,
        onApply,
        selectedPlaceId,
    });
    const {
        iconicTaxon, setIconicTaxon,
        qualityGrades, toggleQualityGrade,
        showOptions, setShowOptions,
        selectedTaxonId, setSelectedTaxonId,
        hrank, setHrank,
        lrank, setLrank,
        sortBy, setSortBy,
        sortOrder, setSortOrder,
        withAnnotation, setWithAnnotation,
        withAnnotationValue, setWithAnnotationValue,
        withoutAnnotation, setWithoutAnnotation,
        withoutAnnotationValue, setWithoutAnnotationValue,
        applyFilters,
    } = filters;
    const [activeDropdown, setActiveDropdown] = useState(null);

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
                                onChangeText={updateLocationSearchText}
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
                                            onPress={() => selectPlace(place)}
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
                                    onPress={clearPlace}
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
                    <FilterSelectionModal
                        visible={activeDropdown === 'high' || activeDropdown === 'low'}
                        title={`Select ${activeDropdown === 'high' ? 'High' : 'Low'} Rank`}
                        options={RANKS}
                        fontsLoaded={fontsLoaded}
                        onClose={() => setActiveDropdown(null)}
                        onClear={() => {
                            if (activeDropdown === 'high') setHrank('');
                            if (activeDropdown === 'low') setLrank('');
                            setActiveDropdown(null);
                        }}
                        onSelect={(rank) => {
                            if (activeDropdown === 'high') setHrank(rank.value);
                            if (activeDropdown === 'low') setLrank(rank.value);
                            setActiveDropdown(null);
                        }}
                    />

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
                    <FilterSelectionModal
                        visible={activeDropdown === 'sortBy' || activeDropdown === 'sortOrder'}
                        title={activeDropdown === 'sortBy' ? 'Sort By' : 'Sort Order'}
                        options={activeDropdown === 'sortOrder' ? SORT_ORDER_OPTIONS : SORT_OPTIONS}
                        fontsLoaded={fontsLoaded}
                        onClose={() => setActiveDropdown(null)}
                        onClear={() => {
                            if (activeDropdown === 'sortBy') setSortBy('');
                            if (activeDropdown === 'sortOrder') setSortOrder('');
                            setActiveDropdown(null);
                        }}
                        onSelect={(option) => {
                            if (activeDropdown === 'sortBy') setSortBy(option.value);
                            if (activeDropdown === 'sortOrder') setSortOrder(option.value);
                            setActiveDropdown(null);
                        }}
                    />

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
                    <FilterSelectionModal
                        visible={activeDropdown === 'withAnnotation' || activeDropdown === 'withAnnotationValue'}
                        title={activeDropdown === 'withAnnotation' ? 'With Annotation' : 'With Annotation Value'}
                        options={activeDropdown === 'withAnnotationValue'
                            ? ANNOTATION_VALUE_OPTIONS.filter((option) => option.parent === withAnnotation)
                            : ANNOTATION_OPTIONS}
                        fontsLoaded={fontsLoaded}
                        onClose={() => setActiveDropdown(null)}
                        onClear={() => {
                            if (activeDropdown === 'withAnnotation') setWithAnnotation('');
                            if (activeDropdown === 'withAnnotationValue') setWithAnnotationValue('');
                            setActiveDropdown(null);
                        }}
                        onSelect={(option) => {
                            if (activeDropdown === 'withAnnotation') setWithAnnotation(option.value);
                            if (activeDropdown === 'withAnnotationValue') setWithAnnotationValue(option.value);
                            setActiveDropdown(null);
                        }}
                    />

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
                    <FilterSelectionModal
                        visible={activeDropdown === 'withoutAnnotation' || activeDropdown === 'withoutAnnotationValue'}
                        title={activeDropdown === 'withoutAnnotation'
                            ? 'Without Annotation'
                            : 'Without Annotation Value'}
                        options={activeDropdown === 'withoutAnnotationValue'
                            ? ANNOTATION_VALUE_OPTIONS.filter((option) => option.parent === withoutAnnotation)
                            : ANNOTATION_OPTIONS}
                        fontsLoaded={fontsLoaded}
                        onClose={() => setActiveDropdown(null)}
                        onClear={() => {
                            if (activeDropdown === 'withoutAnnotation') setWithoutAnnotation('');
                            if (activeDropdown === 'withoutAnnotationValue') setWithoutAnnotationValue('');
                            setActiveDropdown(null);
                        }}
                        onSelect={(option) => {
                            if (activeDropdown === 'withoutAnnotation') setWithoutAnnotation(option.value);
                            if (activeDropdown === 'withoutAnnotationValue') {
                                setWithoutAnnotationValue(option.value);
                            }
                            setActiveDropdown(null);
                        }}
                    />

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

    separator: { height: 1, backgroundColor: '#ddd', marginVertical: 15 },
});