import axios from 'axios';
import * as Linking from 'expo-linking';
import { useState } from 'react';

const INAT_API_URL = 'https://api.inaturalist.org/v1';

export default function useObservationActions({ token }) {
    const [favoritedObservationIds, setFavoritedObservationIds] = useState({});
    const [favoriteActionId, setFavoriteActionId] = useState(null);

    const markReviewed = async (observation) => {
        if (!observation) return;
        try {
            await axios.post(
                `${INAT_API_URL}/observations/${observation.id}/review`,
                {},
                { headers: { Authorization: token } }
            );
            console.log(`Marked ${observation.id} as reviewed.`);
        } catch (error) {
            console.error('Failed to mark as reviewed:', error);
        }
    };

    const openObservation = async (observation) => {
        if (!observation) return;
        const observationUrl = `https://www.inaturalist.org/observations/${observation.id}`;
        try {
            await Linking.openURL(observationUrl);
        } catch (error) {
            console.error('Failed to open observation on iNaturalist:', error);
        }
    };

    const toggleFavorite = async (observation) => {
        if (!observation || !token || favoriteActionId) return;
        const observationId = String(observation.id);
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

    return {
        favoritedObservationIds,
        favoriteActionId,
        markReviewed,
        openObservation,
        toggleFavorite,
    };
}
