import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useCallback, useEffect, useRef, useState } from 'react';

const PAGE_SIZE = 30;
const PREFETCH_THRESHOLD = 8;
const INAT_API_URL = 'https://api.inaturalist.org/v1';

export default function useObservationFeed({ filters, onRefreshStart }) {
    const [observations, setObservations] = useState([]);
    const [observationsError, setObservationsError] = useState(false);
    const [token, setToken] = useState(null);
    const [loading, setLoading] = useState(true);
    const [tokenLoaded, setTokenLoaded] = useState(false);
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

    useEffect(() => {
        let isCurrent = true;
        const loadToken = async () => {
            const savedToken = await AsyncStorage.getItem('iNatToken');
            if (!isCurrent || !mountedRef.current) return;
            setToken(savedToken);
            setTokenLoaded(true);
        };

        loadToken();
        return () => {
            isCurrent = false;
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

            const requestParams = { reviewed: false, per_page: PAGE_SIZE, page, ...filters };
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
    }, [filters, onRefreshStart]);

    useEffect(() => {
        if (!tokenLoaded) return undefined;

        requestIdRef.current += 1;
        const requestId = requestIdRef.current;
        pageRef.current = 0;
        fetchingMoreRef.current = false;
        hasMoreRef.current = true;
        observationsRef.current = [];

        if (token) {
            fetchObservations(token, 1, false, requestId);
        } else {
            setLoading(false);
        }

        return () => {
            requestIdRef.current += 1;
        };
    }, [filters, fetchObservations, token, tokenLoaded]);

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
