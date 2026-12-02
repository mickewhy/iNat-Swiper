import axios from 'axios';
import { useEffect, useState } from 'react';

const INAT_API_URL = 'https://api.inaturalist.org/v1';

export default function useLocationFilter(initialPlaceId) {
    const [locationSearchText, setLocationSearchText] = useState('');
    const [locationResults, setLocationResults] = useState([]);
    const [locationLoading, setLocationLoading] = useState(false);
    const [locationHasSearched, setLocationHasSearched] = useState(false);
    const [selectedPlace, setSelectedPlace] = useState(null);
    const [selectedPlaceId, setSelectedPlaceId] = useState(initialPlaceId || '');

    useEffect(() => {
        if (!initialPlaceId) return undefined;

        const controller = new AbortController();
        const loadSelectedPlace = async () => {
            try {
                const response = await axios.get(`${INAT_API_URL}/places/${initialPlaceId}`, {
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
    }, [initialPlaceId]);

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

    const updateLocationSearchText = (text) => {
        setLocationSearchText(text);
        setSelectedPlace(null);
        setSelectedPlaceId('');
        setLocationResults([]);
        setLocationLoading(false);
        setLocationHasSearched(false);
    };

    const selectPlace = (place) => {
        setSelectedPlace(place);
        setSelectedPlaceId(place.id);
        setLocationSearchText(place.display_name || place.name || '');
        setLocationResults([]);
        setLocationLoading(false);
        setLocationHasSearched(false);
    };

    const clearPlace = () => {
        setSelectedPlace(null);
        setSelectedPlaceId('');
        setLocationSearchText('');
        setLocationResults([]);
        setLocationLoading(false);
        setLocationHasSearched(false);
    };

    return {
        locationSearchText,
        locationResults,
        locationLoading,
        locationHasSearched,
        selectedPlace,
        selectedPlaceId,
        updateLocationSearchText,
        selectPlace,
        clearPlace,
    };
}
