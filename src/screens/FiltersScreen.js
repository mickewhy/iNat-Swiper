import { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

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
    { label: 'Research', value: 'research_grade' },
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

export default function FiltersScreen({ initialFilters, onApply }) {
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

    const toggleQualityGrade = (value) => {
        if (qualityGrades.includes(value)) {
            // Block unchecking if it's the last one left
            if (qualityGrades.length === 1) return;
            setQualityGrades(qualityGrades.filter(g => g !== value));
        } else {
            setQualityGrades([...qualityGrades, value]);
        }
    };

    return (

        <ScrollView style={styles.scrollArea}>
            <View style={styles.container}>
                {/* Quality Grade Section */}
                <Text style={styles.sectionTitle}>Quality Grade</Text>
                <View style={styles.rowContainer}>
                    {QUALITY_GRADES.map((grade) => {
                        const isSelected = qualityGrades.includes(grade.value);
                        return (
                            <TouchableOpacity
                                key={grade.value}
                                style={[styles.checkboxCard, isSelected && styles.checkboxCardSelected]}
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

                            <img
                                src={taxon.link}
                                style={{ maxWidth: 20, maxHeight: 20, marginRight: 10 }}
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

                {/* Rank Section */}
                <Text style={styles.sectionTitle}>Show</Text>
                <View style={styles.rowContainer}>
                    {/* High Dropdown Trigger */}
                    <TouchableOpacity
                        style={styles.dropdownTrigger}
                        onPress={() => setActiveDropdown('high')}
                    >
                        <Text style={styles.dropdownLabel}>High:</Text>
                        <Text style={styles.dropdownValue}>
                            {hrank ? RANKS.find(r => r.value === hrank)?.label : 'High'}
                        </Text>
                    </TouchableOpacity>

                    {/* Low Dropdown Trigger */}
                    <TouchableOpacity
                        style={styles.dropdownTrigger}
                        onPress={() => setActiveDropdown('low')}
                    >
                        <Text style={styles.dropdownLabel}>Low:</Text>
                        <Text style={styles.dropdownValue}>
                            {lrank ? RANKS.find(r => r.value === lrank)?.label : 'Low'}
                        </Text>
                    </TouchableOpacity>
                </View>
                {/* Rank Selection Modal */}
                <Modal visible={activeDropdown !== null} animationType="slide" transparent={true}>
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalContent}>
                            <Text style={styles.modalTitle}>
                                Select {activeDropdown === 'high' ? 'High' : 'Low'} Rank
                            </Text>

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

                            <TouchableOpacity
                                style={styles.closeModalButton}
                                onPress={() => setActiveDropdown(null)}
                            >
                                <Text style={{ color: 'white', fontWeight: 'bold' }}>Cancel</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </Modal>

                {/* Start Button */}
                <View style={styles.footer}>
                    <TouchableOpacity style={styles.startButton} onPress={() => {
                        // Construct the filter object for the API
                        const newFilters = {};
                        if (iconicTaxon && iconicTaxon !== 'Unknown') newFilters.iconic_taxa = iconicTaxon;

                        // Joins multiple selections with a comma (e.g., "needs_id,research_grade")
                        if (qualityGrades.length > 0) {
                            newFilters.quality_grade = qualityGrades.join(',');
                        }

                        // 'captive' can only be casual quality grade
                        if (showOptions.length > 0) {
                            showOptions.forEach(option => {
                                newFilters[option] = true;
                                if (option === 'captive')
                                    newFilters.quality_grade = 'casual';
                            });
                        }

                        if (hrank) newFilters.hrank = hrank;
                        if (lrank) newFilters.lrank = lrank;

                        // Pass them back to index.tsx
                        onApply(newFilters);
                    }}>
                        <Text style={{ color: 'white', fontSize: 16, fontWeight: 'bold' }}>START</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f5f5', padding: 20, paddingTop: 60 },
    sectionTitle: { fontSize: 18, fontWeight: '600', marginBottom: 10, marginTop: 10, color: '#333' },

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
    checkboxCardSelected: { backgroundColor: '#809a7d', borderColor: '#809a7d' },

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
        color: '#809a7d',
        fontSize: 15,
        fontWeight: 'bold'
    },

    scrollArea: { flex: 1 },
    filterOption: { flexDirection: 'row', alignItems: 'center', padding: 15, backgroundColor: 'white', borderRadius: 8, marginBottom: 10, borderWidth: 1, borderColor: '#ddd' },
    filterOptionSelected: { backgroundColor: '#809a7d', borderColor: '#809a7d' },
    filterText: { fontSize: 14, color: '#333', fontWeight: '500' },
    filterTextSelected: { color: 'white', fontWeight: 'bold' },

    footer: { paddingTop: 20, paddingBottom: 20 },
    startButton: { backgroundColor: '#74ac00', padding: 15, borderRadius: 8, alignItems: 'center' },

    dropdownTrigger: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 12,
        backgroundColor: 'white',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#ddd',
    },
    dropdownLabel: { fontSize: 14, color: '#666' },
    dropdownValue: { fontSize: 14, color: '#333', fontWeight: 'bold' },

    modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
    modalContent: { backgroundColor: 'white', padding: 20, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '60%' },
    modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
    rankOption: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#eee' },
    rankText: { fontSize: 16, color: '#333' },
    closeModalButton: { backgroundColor: '#666', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 15 }
});