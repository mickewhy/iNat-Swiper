import axios from 'axios';
import { useCallback, useRef, useState } from 'react';

const INAT_API_URL = 'https://api.inaturalist.org/v1';

export default function useIdentificationHistory({ token, mountedRef }) {
    const [identifications, setIdentifications] = useState([]);
    const [observationComments, setObservationComments] = useState([]);
    const [identificationsLoading, setIdentificationsLoading] = useState(false);
    const [identificationsError, setIdentificationsError] = useState(false);
    const requestIdRef = useRef(0);
    const cacheRef = useRef(new Map());

    const fetchIdentificationHistory = useCallback(async (
        observation,
        requestId = requestIdRef.current
    ) => {
        try {
            const response = await axios.get(
                `${INAT_API_URL}/observations/${observation.id}`,
                { headers: { Authorization: token } }
            );
            if (!mountedRef.current || requestId !== requestIdRef.current) return;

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
            cacheRef.current.set(String(observation.id), history);
            setIdentifications(history.identifications);
            setObservationComments(history.comments);
        } catch (error) {
            if (!mountedRef.current || requestId !== requestIdRef.current) return;
            console.error('Failed to fetch identification history:', error);
            setIdentificationsError(true);
        } finally {
            if (mountedRef.current && requestId === requestIdRef.current) {
                setIdentificationsLoading(false);
            }
        }
    }, [mountedRef, token]);

    const openObservationHistory = useCallback((observation) => {
        const requestId = ++requestIdRef.current;
        setIdentificationsError(false);

        const observationId = String(observation.id);
        const cachedHistory = cacheRef.current.get(observationId);
        if (cachedHistory) {
            setIdentifications(cachedHistory.identifications);
            setObservationComments(cachedHistory.comments);
            setIdentificationsLoading(false);
        } else if (
            Array.isArray(observation.identifications)
            && Array.isArray(observation.comments)
        ) {
            const history = {
                identifications: observation.identifications,
                comments: observation.comments,
            };
            cacheRef.current.set(observationId, history);
            setIdentifications(history.identifications);
            setObservationComments(history.comments);
            setIdentificationsLoading(false);
        } else {
            setIdentifications([]);
            setObservationComments([]);
            setIdentificationsLoading(true);
            fetchIdentificationHistory(observation, requestId);
        }

        return requestId;
    }, [fetchIdentificationHistory]);

    const reloadIdentificationHistory = useCallback((
        observation,
        requestId = requestIdRef.current
    ) => {
        setIdentificationsLoading(true);
        setIdentificationsError(false);
        return fetchIdentificationHistory(observation, requestId);
    }, [fetchIdentificationHistory]);

    const invalidateRequests = useCallback(() => {
        requestIdRef.current += 1;
    }, []);

    const getCurrentRequestId = useCallback(() => requestIdRef.current, []);

    return {
        identifications,
        observationComments,
        identificationsLoading,
        identificationsError,
        openObservationHistory,
        reloadIdentificationHistory,
        invalidateRequests,
        getCurrentRequestId,
    };
}
