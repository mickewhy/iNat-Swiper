import { useState } from 'react';
import { SHOW_OPTIONS } from '../constants/filterOptions';

export default function useObservationFilters({
    initialFilters,
    onApply,
    selectedPlaceId,
}) {
    const [iconicTaxon, setIconicTaxon] = useState(initialFilters.iconic_taxa || '');
    const [qualityGrades, setQualityGrades] = useState(
        initialFilters.quality_grade ? initialFilters.quality_grade.split(',') : ['needs_id']
    );
    const [showOptions, setShowOptions] = useState(
        SHOW_OPTIONS.filter((option) => initialFilters[option.value]).map((option) => option.value)
    );
    const [selectedTaxonId, setSelectedTaxonId] = useState(initialFilters.taxon_id || '');
    const [hrank, setHrank] = useState(initialFilters.hrank || '');
    const [lrank, setLrank] = useState(initialFilters.lrank || '');
    const [sortBy, setSortBy] = useState(initialFilters.order_by || '');
    const [sortOrder, setSortOrder] = useState(initialFilters.order || 'desc');
    const [withAnnotation, setWithAnnotation] = useState(initialFilters.term_id || '');
    const [withAnnotationValue, setWithAnnotationValue] = useState(initialFilters.term_value_id || '');
    const [withoutAnnotation, setWithoutAnnotation] = useState(initialFilters.without_term_id || '');
    const [withoutAnnotationValue, setWithoutAnnotationValue] = useState(
        initialFilters.without_term_value_id || ''
    );

    const toggleQualityGrade = (value) => {
        if (qualityGrades.includes(value)) {
            if (qualityGrades.length === 1) return;
            setQualityGrades(qualityGrades.filter((grade) => grade !== value));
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
            showOptions.forEach((option) => {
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

    return {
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
    };
}
