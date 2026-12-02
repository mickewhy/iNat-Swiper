import axios from 'axios';
import * as Linking from 'expo-linking';
import { useEffect, useRef, useState } from 'react';
import { getApiErrorMessage } from '../utils/apiErrors';
import {
    getAnnotationVoteChoice,
    getObservationProjectIds,
    getObservationProjects,
} from '../utils/observationUtils';

const INAT_API_URL = 'https://api.inaturalist.org/v1';

export default function useObservationDetails({ token, mountedRef }) {
    const [detailsModalVisible, setDetailsModalVisible] = useState(false);
    const [detailsObservation, setDetailsObservation] = useState(null);
    const [detailsLoading, setDetailsLoading] = useState(false);
    const [detailsError, setDetailsError] = useState('');
    const [annotationTerms, setAnnotationTerms] = useState([]);
    const [annotationTermsError, setAnnotationTermsError] = useState('');
    const [annotationAttributeId, setAnnotationAttributeId] = useState(null);
    const [annotationValueId, setAnnotationValueId] = useState(null);
    const [annotationSubmitting, setAnnotationSubmitting] = useState(false);
    const [annotationActionId, setAnnotationActionId] = useState(null);
    const [annotationError, setAnnotationError] = useState('');
    const [showAttributeOptions, setShowAttributeOptions] = useState(false);
    const [showValueOptions, setShowValueOptions] = useState(false);
    const [currentUserId, setCurrentUserId] = useState(null);
    const [projects, setProjects] = useState([]);
    const [observationProjectsError, setObservationProjectsError] = useState('');
    const [userProjectResults, setUserProjectResults] = useState([]);
    const [projectsLoading, setProjectsLoading] = useState(false);
    const [projectsError, setProjectsError] = useState('');
    const [projectQuery, setProjectQuery] = useState('');
    const [projectActionId, setProjectActionId] = useState(null);
    const [projectActionError, setProjectActionError] = useState('');
    const [userAddedProjectAssociations, setUserAddedProjectAssociations] = useState({});
    const [copyrightLinkError, setCopyrightLinkError] = useState('');
    const detailsRequestIdRef = useRef(0);
    const projectSearchRequestIdRef = useRef(0);

    const closeDetailsModal = () => {
        detailsRequestIdRef.current += 1;
        setDetailsModalVisible(false);
    };

    const loadObservationDetails = async (observation) => {
        const requestId = ++detailsRequestIdRef.current;
        setDetailsModalVisible(true);
        setDetailsObservation(observation);
        setDetailsLoading(true);
        setDetailsError('');
        setAnnotationTerms([]);
        setAnnotationTermsError('');
        setAnnotationError('');
        setCopyrightLinkError('');
        setProjectsError('');
        setObservationProjectsError('');
        setProjectActionError('');
        setCurrentUserId(null);
        setProjects([]);
        setUserProjectResults([]);
        setProjectQuery('');
        setAnnotationAttributeId(null);
        setAnnotationValueId(null);
        setShowAttributeOptions(false);
        setShowValueOptions(false);

        try {
            const response = await axios.get(
                `${INAT_API_URL}/observations/${observation.id}`,
                {
                    headers: { Authorization: token },
                    params: { include_new_projects: true },
                }
            );
            if (!mountedRef.current || requestId !== detailsRequestIdRef.current) return;

            const detailedObservation = Array.isArray(response.data?.results)
                ? response.data.results[0]
                : response.data;
            if (!detailedObservation?.id) {
                throw new Error('Observation details were not returned by iNaturalist.');
            }
            setDetailsObservation(detailedObservation);

            const observationProjects = getObservationProjects(detailedObservation);
            setProjects(observationProjects);
            const knownProjectIds = new Set(observationProjects.map((project) => Number(project.id)));
            const projectIds = getObservationProjectIds(detailedObservation)
                .filter((id) => !knownProjectIds.has(Number(id)));
            if (projectIds.length) {
                try {
                    const projectResponses = await Promise.all(projectIds.map((projectId) => (
                        axios.get(`${INAT_API_URL}/projects/${projectId}`)
                    )));
                    if (!mountedRef.current || requestId !== detailsRequestIdRef.current) return;
                    const fetchedProjects = projectResponses.map((projectResponse) => {
                        const projectData = projectResponse.data;
                        return Array.isArray(projectData?.results) ? projectData.results[0] : projectData;
                    }).filter((project) => project?.id);
                    setProjects((current) => [
                        ...current,
                        ...fetchedProjects.filter((project) => (
                            !current.some((item) => Number(item.id) === Number(project.id))
                        )),
                    ]);
                } catch (error) {
                    if (!mountedRef.current || requestId !== detailsRequestIdRef.current) return;
                    console.error('Failed to load observation projects:', error);
                    setObservationProjectsError(getApiErrorMessage(error));
                }
            }
        } catch (error) {
            if (!mountedRef.current || requestId !== detailsRequestIdRef.current) return;
            console.error('Failed to load observation details:', error);
            setDetailsError(getApiErrorMessage(error));
        } finally {
            if (mountedRef.current && requestId === detailsRequestIdRef.current) {
                setDetailsLoading(false);
            }
        }

        try {
            const response = await axios.get(`${INAT_API_URL}/controlled_terms`, {
                params: { per_page: 30 },
            });
            if (!mountedRef.current || requestId !== detailsRequestIdRef.current) return;
            setAnnotationTerms(response.data?.results || []);
        } catch (error) {
            if (!mountedRef.current || requestId !== detailsRequestIdRef.current) return;
            console.error('Failed to load annotation options:', error);
            setAnnotationTermsError(getApiErrorMessage(error));
        }

        try {
            const response = await axios.get(`${INAT_API_URL}/users/me`, {
                headers: { Authorization: token },
            });
            if (!mountedRef.current || requestId !== detailsRequestIdRef.current) return;
            const user = response.data?.user
                || (Array.isArray(response.data?.results) ? response.data.results[0] : response.data);
            if (!user?.id) throw new Error('Your iNaturalist account could not be identified.');
            setCurrentUserId(user.id);
        } catch (error) {
            if (!mountedRef.current || requestId !== detailsRequestIdRef.current) return;
            console.error('Failed to load the signed-in iNaturalist user:', error);
            setProjectsError(`Could not load your projects: ${getApiErrorMessage(error)}`);
        }
    };

    useEffect(() => {
        if (!detailsModalVisible || !currentUserId) return undefined;
        const requestId = ++projectSearchRequestIdRef.current;
        const query = projectQuery.trim();
        if (query.length < 2) {
            const timeout = setTimeout(() => {
                if (requestId === projectSearchRequestIdRef.current) {
                    setUserProjectResults([]);
                    setProjectsLoading(false);
                    setProjectsError('');
                }
            }, 0);
            return () => {
                clearTimeout(timeout);
                projectSearchRequestIdRef.current += 1;
            };
        }
        const timeout = setTimeout(async () => {
            setProjectsLoading(true);
            setProjectsError('');
            try {
                const response = await axios.get(`${INAT_API_URL}/projects`, {
                    params: {
                        member_id: currentUserId,
                        per_page: 10,
                        ...(query.length >= 2 ? { q: query } : {}),
                    },
                    headers: { Authorization: token },
                });
                if (requestId === projectSearchRequestIdRef.current) {
                    setUserProjectResults(response.data?.results || []);
                }
            } catch (error) {
                if (requestId === projectSearchRequestIdRef.current) {
                    console.error('Failed to search your projects:', error);
                    setProjectsError(`Could not search your projects: ${getApiErrorMessage(error)}`);
                }
            } finally {
                if (requestId === projectSearchRequestIdRef.current) {
                    setProjectsLoading(false);
                }
            }
        }, query ? 400 : 0);

        return () => {
            clearTimeout(timeout);
            projectSearchRequestIdRef.current += 1;
        };
    }, [detailsModalVisible, currentUserId, projectQuery, token]);

    const refreshDetailsObservation = async () => {
        if (!detailsObservation) return;
        const requestId = detailsRequestIdRef.current;
        const response = await axios.get(
            `${INAT_API_URL}/observations/${detailsObservation.id}`,
            { headers: { Authorization: token } }
        );
        if (!mountedRef.current || requestId !== detailsRequestIdRef.current) return;
        const detailedObservation = Array.isArray(response.data?.results)
            ? response.data.results[0]
            : response.data;
        if (!detailedObservation?.id) {
            throw new Error('Updated observation details were not returned by iNaturalist.');
        }
        setDetailsObservation(detailedObservation);
    };

    const openCopyrightLicense = async (url) => {
        try {
            await Linking.openURL(url);
        } catch (error) {
            console.error('Failed to open copyright license:', error);
            setCopyrightLinkError('Could not open the license link.');
        }
    };

    const voteOnAnnotation = async (annotation, vote) => {
        if (!currentUserId || annotationActionId) return;
        const annotationKey = annotation.id || annotation.uuid;
        if (!annotationKey) {
            setAnnotationError('This annotation cannot be voted on because it has no identifier.');
            return;
        }
        setAnnotationActionId(annotationKey);
        setAnnotationError('');
        const existingVote = annotation.votes?.find((item) => (
            Number(item.voter_id || item.user_id) === Number(currentUserId)
        ));
        const existingChoice = getAnnotationVoteChoice(existingVote?.vote);
        const isRemovingVote = existingChoice === vote;
        try {
            if (isRemovingVote) {
                await axios.delete(`${INAT_API_URL}/votes/unvote/annotation/${annotationKey}`, {
                    headers: { Authorization: token },
                });
            } else {
                await axios.post(
                    `${INAT_API_URL}/votes/vote/annotation/${annotationKey}`,
                    { vote: vote ? 'up' : 'down' },
                    { headers: { Authorization: token } }
                );
            }
            const previousScore = Number(annotation.vote_score) || 0;
            const previousValue = existingChoice === undefined ? 0 : (existingChoice ? 1 : -1);
            const newValue = isRemovingVote ? 0 : (vote ? 1 : -1);
            setDetailsObservation((current) => ({
                ...current,
                annotations: (current?.annotations || []).map((item) => {
                    if ((item.id || item.uuid) !== annotationKey) return item;
                    const votes = (item.votes || []).filter((itemVote) => (
                        Number(itemVote.voter_id || itemVote.user_id) !== Number(currentUserId)
                    ));
                    if (!isRemovingVote) votes.push({ voter_id: currentUserId, vote });
                    return { ...item, votes, vote_score: previousScore + newValue - previousValue };
                }),
            }));
        } catch (error) {
            console.error('Failed to vote on annotation:', error);
            setAnnotationError(`Could not save your vote: ${getApiErrorMessage(error)}`);
        } finally {
            setAnnotationActionId(null);
        }
    };

    const submitAnnotation = async () => {
        if (!detailsObservation || !annotationAttributeId || !annotationValueId || annotationSubmitting) return;
        setAnnotationSubmitting(true);
        setAnnotationError('');
        try {
            const response = await axios.post(`${INAT_API_URL}/annotations`, {
                annotation: {
                    resource_type: 'Observation',
                    resource_id: detailsObservation.id,
                    controlled_attribute_id: annotationAttributeId,
                    controlled_value_id: annotationValueId,
                },
            }, { headers: { Authorization: token } });
            const responseData = response.data?.results?.[0]
                || response.data?.annotation
                || response.data;
            const newAnnotation = {
                ...responseData,
                uuid: responseData?.uuid,
                controlled_attribute_id: responseData?.controlled_attribute_id || annotationAttributeId,
                controlled_value_id: responseData?.controlled_value_id || annotationValueId,
                user_id: currentUserId,
                user: responseData?.user || { id: currentUserId },
                votes: responseData?.votes || [],
                vote_score: responseData?.vote_score || 0,
            };
            if (!newAnnotation.uuid && !newAnnotation.id) {
                throw new Error('iNaturalist did not return an annotation identifier.');
            }
            const newAnnotationKey = newAnnotation.id || newAnnotation.uuid;
            setDetailsObservation((current) => ({
                ...current,
                annotations: [
                    newAnnotation,
                    ...(current?.annotations || []).filter(
                        (item) => (item.id || item.uuid) !== newAnnotationKey
                    ),
                ],
            }));
            try {
                await refreshDetailsObservation();
            } catch (error) {
                console.error('Annotation was added, but observation details could not be refreshed:', error);
                setAnnotationError(`Annotation was added, but the list could not be refreshed: ${getApiErrorMessage(error)}`);
            }
            setDetailsObservation((current) => {
                const annotations = current?.annotations || [];
                return annotations.some((item) => (item.id || item.uuid) === newAnnotationKey)
                    ? current
                    : { ...current, annotations: [newAnnotation, ...annotations] };
            });
            setAnnotationAttributeId(null);
            setAnnotationValueId(null);
            setShowAttributeOptions(false);
            setShowValueOptions(false);
        } catch (error) {
            console.error('Failed to suggest annotation:', error);
            setAnnotationError(`Could not add that annotation: ${getApiErrorMessage(error)}`);
        } finally {
            setAnnotationSubmitting(false);
        }
    };

    const removeAnnotation = async (annotation) => {
        const annotationKey = annotation.id || annotation.uuid;
        if (!annotationKey || !currentUserId || annotationActionId) return;
        setAnnotationActionId(annotationKey);
        setAnnotationError('');
        try {
            await axios.delete(`${INAT_API_URL}/annotations/${annotationKey}`, {
                headers: { Authorization: token },
            });
            setDetailsObservation((current) => ({
                ...current,
                annotations: (current?.annotations || []).filter(
                    (item) => (item.id || item.uuid) !== annotationKey
                ),
            }));
        } catch (error) {
            console.error('Failed to remove annotation:', error);
            setAnnotationError(`Could not remove annotation: ${getApiErrorMessage(error)}`);
        } finally {
            setAnnotationActionId(null);
        }
    };

    const addObservationToProject = async (project) => {
        if (!detailsObservation || projectActionId) return;
        setProjectActionId(project.id);
        setProjectActionError('');
        try {
            const response = await axios.post(`${INAT_API_URL}/project_observations`, {
                observation_id: detailsObservation.id,
                project_id: project.id,
            }, { headers: { Authorization: token } });
            const association = response.data?.project_observation
                || response.data?.results?.[0]
                || response.data;
            const associationKey = `${detailsObservation.id}:${project.id}`;
            setUserAddedProjectAssociations((current) => ({
                ...current,
                [associationKey]: association?.id || null,
            }));
            setDetailsObservation((current) => ({
                ...current,
                project_ids: [...new Set([...getObservationProjectIds(current), project.id])],
                project_observations: [
                    ...(current?.project_observations || []).filter(
                        (item) => Number(item.project_id || item.project?.id) !== Number(project.id)
                    ),
                    { ...(association || {}), project_id: project.id, project },
                ],
            }));
            setProjects((current) => current.some((item) => Number(item.id) === Number(project.id))
                ? current
                : [...current, project]);
            setUserProjectResults((current) => current.filter((item) => item.id !== project.id));
        } catch (error) {
            console.error('Failed to add observation to project:', error);
            setProjectActionError(
                `Could not add this observation to ${project.title}: ${getApiErrorMessage(error)}`
            );
        } finally {
            setProjectActionId(null);
        }
    };

    const removeObservationFromProject = async (project) => {
        if (!detailsObservation || projectActionId) return;
        const associationKey = `${detailsObservation.id}:${project.id}`;
        if (!Object.prototype.hasOwnProperty.call(userAddedProjectAssociations, associationKey)) return;
        setProjectActionId(project.id);
        setProjectActionError('');
        try {
            let associationId = userAddedProjectAssociations[associationKey];
            if (!associationId) {
                const observationResponse = await axios.get(
                    `${INAT_API_URL}/observations/${detailsObservation.id}`,
                    {
                        headers: { Authorization: token },
                        params: { include_new_projects: true },
                    }
                );
                const observationData = Array.isArray(observationResponse.data?.results)
                    ? observationResponse.data.results[0]
                    : observationResponse.data;
                associationId = observationData?.project_observations?.find(
                    (item) => Number(item.project_id || item.project?.id) === Number(project.id)
                )?.id;
            }
            if (!associationId) {
                throw new Error('The project membership could not be found for removal.');
            }
            await axios.delete(`${INAT_API_URL}/project_observations/${associationId}`, {
                headers: { Authorization: token },
            });
            setUserAddedProjectAssociations((current) => {
                const next = { ...current };
                delete next[associationKey];
                return next;
            });
            setDetailsObservation((current) => ({
                ...current,
                project_ids: getObservationProjectIds(current).filter(
                    (id) => Number(id) !== Number(project.id)
                ),
                project_ids_with_curator_id: (current?.project_ids_with_curator_id || []).filter(
                    (id) => Number(id) !== Number(project.id)
                ),
                project_ids_without_curator_id: (current?.project_ids_without_curator_id || []).filter(
                    (id) => Number(id) !== Number(project.id)
                ),
                project_observations: (current?.project_observations || []).filter(
                    (item) => Number(item.project_id || item.project?.id) !== Number(project.id)
                ),
                non_traditional_projects: (current?.non_traditional_projects || []).filter(
                    (item) => Number(item.project?.id) !== Number(project.id)
                ),
            }));
            setProjects((current) => current.filter(
                (item) => Number(item.id) !== Number(project.id)
            ));
        } catch (error) {
            console.error('Failed to remove observation from project:', error);
            setProjectActionError(
                `Could not remove this observation from ${project.title}: ${getApiErrorMessage(error)}`
            );
        } finally {
            setProjectActionId(null);
        }
    };

    return {
        detailsModalVisible,
        detailsObservation,
        detailsLoading,
        detailsError,
        annotationTerms,
        annotationTermsError,
        annotationAttributeId,
        setAnnotationAttributeId,
        annotationValueId,
        setAnnotationValueId,
        annotationSubmitting,
        annotationActionId,
        annotationError,
        showAttributeOptions,
        setShowAttributeOptions,
        showValueOptions,
        setShowValueOptions,
        currentUserId,
        projects,
        observationProjectsError,
        userProjectResults,
        projectsLoading,
        projectsError,
        projectQuery,
        setProjectQuery,
        projectActionId,
        projectActionError,
        userAddedProjectAssociations,
        copyrightLinkError,
        loadObservationDetails,
        closeDetailsModal,
        voteOnAnnotation,
        submitAnnotation,
        removeAnnotation,
        addObservationToProject,
        removeObservationFromProject,
        openCopyrightLicense,
    };
}
