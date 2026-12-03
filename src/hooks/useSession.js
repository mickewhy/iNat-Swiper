import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useCallback, useEffect, useState } from 'react';
import { getApiErrorMessage } from '../utils/apiErrors';

const INAT_API_URL = 'https://api.inaturalist.org/v1';

export default function useSession() {
    const [token, setToken] = useState(null);
    const [currentUserId, setCurrentUserId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [retryTrigger, setRetryTrigger] = useState(false);

    useEffect(() => {
        let isCurrent = true;

        const loadSession = async () => {
            setLoading(true);
            setError('');
            setToken(null);
            setCurrentUserId(null);

            try {
                const savedToken = await AsyncStorage.getItem('iNatToken');
                if (!savedToken) {
                    throw new Error('No saved iNaturalist API token was found. Please log in again.');
                }

                const response = await axios.get(`${INAT_API_URL}/users/me`, {
                    headers: { Authorization: savedToken },
                    timeout: 20000,
                });
                const user = response.data?.user
                    || (Array.isArray(response.data?.results) ? response.data.results[0] : response.data);
                if (!user?.id) {
                    throw new Error('Your iNaturalist account could not be identified.');
                }

                if (isCurrent) {
                    setToken(savedToken);
                    setCurrentUserId(user.id);
                }
            } catch (sessionError) {
                if (isCurrent) {
                    console.error('Failed to load the signed-in iNaturalist session:', sessionError);
                    setError(getApiErrorMessage(sessionError));
                }
            } finally {
                if (isCurrent) setLoading(false);
            }
        };

        loadSession();
        return () => {
            isCurrent = false;
        };
    }, [retryTrigger]);

    const retry = useCallback(() => {
        setLoading(true);
        setError('');
        setRetryTrigger((trigger) => !trigger);
    }, []);

    return { token, currentUserId, loading, error, retry };
}
