import axios from 'axios';
import { useCallback, useEffect, useRef, useState } from 'react';

const PAGE_SIZE = 30;
const PREFETCH_THRESHOLD = 8;
const INAT_API_URL = 'https://api.inaturalist.org/v1';

export default function useObservationFeed({ filters, onRefreshStart, token, currentUserId }) {
    const [observations, setObservations] = useState([]);
    const [observationsError, setObservationsError] = useState(false);
    const [loading, setLoading] = useState(true);
    const observationsRef = useRef([]);
    const pageRef = useRef(0);
    const fetchingMoreRef = useRef(false);
    const hasMoreRef = useRef(true);
    const requestIdRef = useRef(0);
    const mountedRef = useRef(false);

    useEffect(() => {
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
            requestIdRef.current += 1;
        };
    }, []);

    const fetchObservations = useCallback(async (apiToken, page, append, requestId) => {
        try {
            if (!append) {
                onRefreshStart();
                setLoading(true);
                setObservationsError(false);
                setObservations([]);
            }

            const requestParams = {
                ...filters,
                reviewed: false,
                viewer_id: currentUserId,
                per_page: PAGE_SIZE,
                page,
            };
            const url = new URL(`${INAT_API_URL}/observations`);
            Object.keys(requestParams).forEach(key => url.searchParams.append(key, requestParams[key]));
            console.log("Fetching from URL:", url.toString());
            const response = await axios.get(`${INAT_API_URL}/observations`, {
                params: requestParams,
                headers: { Authorization: apiToken },
                timeout: 20000,
            });
            if (!mountedRef.current || requestId !== requestIdRef.current) return;

            const results = response.data.results;
            hasMoreRef.current = results.length === PAGE_SIZE;
            pageRef.current = page;

            if (append) {
                const updatedObservations = [...observationsRef.current, ...results];
                observationsRef.current = updatedObservations;
                setObservations(updatedObservations);
            } else {
                observationsRef.current = results;
                setObservations(results);
            }
        } catch (error) {
            console.error("Error fetching observations:", error);
            if (!append && mountedRef.current && requestId === requestIdRef.current) {
                setObservationsError(true);
            }
        } finally {
            if (mountedRef.current && requestId === requestIdRef.current) {
                if (!append) setLoading(false);
                if (append) fetchingMoreRef.current = false;
            }
        }
    }, [currentUserId, filters, onRefreshStart]);

    useEffect(() => {
        if (!token || !currentUserId) {
            return undefined;
        }

        requestIdRef.current += 1;
        const requestId = requestIdRef.current;
        pageRef.current = 0;
        fetchingMoreRef.current = false;
        hasMoreRef.current = true;
        observationsRef.current = [];

        fetchObservations(token, 1, false, requestId);

        return () => {
            requestIdRef.current += 1;
        };
    }, [currentUserId, fetchObservations, filters, token]);

    const loadMoreObservations = useCallback(() => {
        if (!token || !hasMoreRef.current || fetchingMoreRef.current) return;

        fetchingMoreRef.current = true;
        fetchObservations(token, pageRef.current + 1, true, requestIdRef.current);
    }, [fetchObservations, token]);

    const handleSwipe = useCallback((index) => {
        if (index >= observationsRef.current.length - PREFETCH_THRESHOLD) {
            loadMoreObservations();
        }
    }, [loadMoreObservations]);

    return {
        token,
        observations,
        observationsError,
        loading,
        loadMoreObservations,
        handleSwipe,
    };
}
