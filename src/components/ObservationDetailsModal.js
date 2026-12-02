import { ActivityIndicator, Image, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import {
    getAnnotationVoteChoice,
    getApplicableAnnotationValues,
    getLicenseDetails,
    getObservationProjectIds,
} from '../utils/observationUtils';

export default function ObservationDetailsModal({
    visible,
    fontsLoaded,
    sharedStyles,
    details,
    actions,
}) {
    const {
        observation,
        detailsObservation,
        detailsLoading,
        detailsError,
        annotationTerms,
        annotationTermsError,
        currentUserId,
        annotationActionId,
        showAttributeOptions,
        showValueOptions,
        selectedAnnotationTerm,
        selectedAnnotationValue,
        availableAnnotationTerms,
        annotationAttributeId,
        annotationValueId,
        annotationSubmitting,
        annotationError,
        projects,
        observationProjectsError,
        userProjectResults,
        projectsLoading,
        projectsError,
        projectQuery,
        projectActionId,
        projectActionError,
        userAddedProjectAssociations,
        copyrightLinkError,
    } = details;
    const {
        close,
        removeAnnotation,
        voteOnAnnotation,
        setShowAttributeOptions,
        setShowValueOptions,
        setAnnotationAttributeId,
        setAnnotationValueId,
        submitAnnotation,
        setProjectQuery,
        removeObservationFromProject,
        addObservationToProject,
        openCopyrightLicense,
    } = actions;
    return (
        <Modal
            visible={visible}
            animationType="slide"
            onRequestClose={close}
        >
            <View style={styles.detailsScreen}>
                <View style={styles.detailsHeader}>
                    <Text style={styles.detailsTitle}>Observation details</Text>
                    <TouchableOpacity
                        style={sharedStyles.mapCloseButton}
                        onPress={close}
                        accessibilityRole="button"
                        accessibilityLabel="Close observation details"
                    >
                        <Text style={[
                            sharedStyles.mapCloseIcon,
                            !fontsLoaded && sharedStyles.mapCloseFallback,
                        ]}>
                            {fontsLoaded ? '\uF00D' : '×'}
                        </Text>
                    </TouchableOpacity>
                </View>
                <ScrollView
                    style={styles.detailsScroll}
                    contentContainerStyle={styles.detailsContent}
                    keyboardShouldPersistTaps="handled"
                >
                    {detailsLoading && (
                    <ActivityIndicator size="small" color="#74ac00" style={sharedStyles.historyLoading} />
                    )}
                    {detailsError ? (
                        <Text style={styles.detailsError}>{detailsError}</Text>
                    ) : null}

                    <Text style={styles.detailsSectionTitle}>Annotations</Text>
                    {annotationTermsError ? (
                        <Text style={styles.detailsError}>
                            Annotation options are unavailable: {annotationTermsError}
                        </Text>
                    ) : null}
                    {(detailsObservation?.annotations || []).length === 0 ? (
                        <Text style={styles.detailsMuted}>No annotations yet.</Text>
                    ) : (
                        (detailsObservation?.annotations || []).map((annotation, index) => {
                            const annotationTerm = annotationTerms.find(
                                (term) => Number(term.id) === Number(annotation.controlled_attribute_id)
                            );
                            const annotationValue = annotationTerm?.values?.find(
                                (value) => Number(value.id) === Number(annotation.controlled_value_id)
                            );
                            const annotationKey = annotation.id || annotation.uuid || index;
                            const userVote = getAnnotationVoteChoice(annotation.votes?.find((item) => (
                                Number(item.voter_id || item.user_id) === Number(currentUserId)
                            ))?.vote);
                            const votes = annotation.votes || [];
                            const agreeCount = votes.filter(
                                (item) => getAnnotationVoteChoice(item.vote) === true
                            ).length;
                            const disagreeCount = votes.filter(
                                (item) => getAnnotationVoteChoice(item.vote) === false
                            ).length;
                            return (
                                <View key={String(annotationKey)} style={styles.annotationCard}>
                                    <Text style={styles.annotationHeading}>
                                        {annotationTerm?.label || `Annotation ${annotation.controlled_attribute_id}`}
                                        {': '}
                                        {annotationValue?.label || `Value ${annotation.controlled_value_id}`}
                                    </Text>
                                    <View style={styles.annotationAuthorRow}>
                                        <Text style={styles.detailsMuted}>
                                            {annotation.user?.login || 'an iNaturalist user'}
                                        </Text>
                                    </View>
                                    {Number(annotation.user_id || annotation.user?.id) === Number(currentUserId)
                                        && (
                                            <TouchableOpacity
                                                style={styles.annotationRemoveButton}
                                                onPress={() => removeAnnotation(annotation)}
                                                disabled={annotationActionId === annotationKey}
                                                accessibilityRole="button"
                                                accessibilityLabel="Remove your annotation"
                                            >
                                                <Text style={[
                                                    styles.annotationRemoveIcon,
                                                    annotationActionId === annotationKey && styles.actionIconDisabled,
                                                ]}>
                                                    {fontsLoaded ? '\uF00D' : '×'}
                                                </Text>
                                            </TouchableOpacity>
                                        )}
                                    <View style={styles.annotationVotes}>
                                        <TouchableOpacity
                                            style={[
                                                styles.annotationVoteButton,
                                                userVote === true && styles.annotationVoteSelected,
                                            ]}
                                            onPress={() => voteOnAnnotation(annotation, true)}
                                            disabled={!currentUserId || annotationActionId === annotationKey}
                                            accessibilityRole="button"
                                            accessibilityLabel="Agree with annotation"
                                        >
                                            <Text style={[styles.annotationVoteIcon, styles.annotationAgreeIcon]}>
                                                {'\uF06C'}
                                            </Text>
                                            <Text style={styles.annotationVoteText}>{agreeCount}</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={[
                                                styles.annotationVoteButton,
                                                userVote === false && styles.annotationVoteSelected,
                                            ]}
                                            onPress={() => voteOnAnnotation(annotation, false)}
                                            disabled={!currentUserId || annotationActionId === annotationKey}
                                            accessibilityRole="button"
                                            accessibilityLabel="Disagree with annotation"
                                        >
                                            <View style={styles.annotationDisagreeIconContainer}>
                                                <Text style={[
                                                    styles.annotationVoteIcon,
                                                    styles.annotationDisagreeIcon,
                                                ]}>
                                                    {'\uF06C'}
                                                </Text>
                                                <View style={styles.annotationDisagreeBadge}>
                                                    <Text style={styles.annotationDisagreeBadgeIcon}>{'\uF00D'}</Text>
                                                </View>
                                            </View>
                                            <Text style={styles.annotationVoteText}>{disagreeCount}</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            );
                        })
                    )}

                    <Text style={styles.detailsSubheading}>Suggest an annotation</Text>
                    <TouchableOpacity
                        style={styles.detailSelect}
                        onPress={() => {
                            setShowAttributeOptions((isVisible) => !isVisible);
                            setShowValueOptions(false);
                        }}
                        accessibilityRole="button"
                    >
                        <Text style={styles.detailSelectText}>
                            {selectedAnnotationTerm?.label || 'Choose an annotation'}
                        </Text>
                    </TouchableOpacity>
                    {showAttributeOptions && (
                        <View style={styles.detailOptions}>
                            {availableAnnotationTerms.map((term) => (
                                <TouchableOpacity
                                    key={term.id}
                                    style={styles.detailOption}
                                    onPress={() => {
                                        setAnnotationAttributeId(term.id);
                                        setAnnotationValueId(null);
                                        setShowAttributeOptions(false);
                                        setShowValueOptions(true);
                                    }}
                                    accessibilityRole="button"
                                >
                                    <Text style={styles.detailOptionText}>{term.label}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}
                    {selectedAnnotationTerm && (
                        <>
                            <TouchableOpacity
                                style={styles.detailSelect}
                                onPress={() => setShowValueOptions((isVisible) => !isVisible)}
                                accessibilityRole="button"
                            >
                                <Text style={styles.detailSelectText}>
                                    {selectedAnnotationValue?.label || 'Choose a value'}
                                </Text>
                            </TouchableOpacity>
                            {showValueOptions && (
                                <View style={styles.detailOptions}>
                                    {getApplicableAnnotationValues(
                                        selectedAnnotationTerm,
                                        detailsObservation?.taxon
                                    ).map((value) => (
                                        <TouchableOpacity
                                            key={value.id}
                                            style={styles.detailOption}
                                            onPress={() => {
                                                setAnnotationValueId(value.id);
                                                setShowValueOptions(false);
                                            }}
                                            accessibilityRole="button"
                                        >
                                            <Text style={styles.detailOptionText}>{value.label}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            )}
                        </>
                    )}
                    <TouchableOpacity
                        style={[
                            sharedStyles.submitButton,
                            styles.detailsActionButton,
                            (!annotationAttributeId || !annotationValueId || annotationSubmitting)
                            && sharedStyles.submitButtonDisabled,
                        ]}
                        onPress={submitAnnotation}
                        disabled={!annotationAttributeId || !annotationValueId || annotationSubmitting}
                        accessibilityRole="button"
                    >
                        <Text style={sharedStyles.submitButtonText}>
                            {annotationSubmitting ? 'Adding…' : 'Suggest annotation'}
                        </Text>
                    </TouchableOpacity>
                    {annotationError ? <Text style={styles.detailsError}>{annotationError}</Text> : null}

                    <Text style={styles.detailsSectionTitle}>Projects</Text>
                    <TextInput
                        style={styles.projectSearchInput}
                        value={projectQuery}
                        onChangeText={setProjectQuery}
                        placeholder="Search your projects..."
                        placeholderTextColor="#888"
                        accessibilityLabel="Search projects you belong to"
                    />
                    {projectsLoading && <ActivityIndicator size="small" color="#74ac00" />}
                    {projectsError ? <Text style={styles.detailsError}>{projectsError}</Text> : null}
                    {userProjectResults.map((project) => {
                        const alreadyAdded = getObservationProjectIds(detailsObservation).some(
                            (id) => Number(id) === Number(project.id)
                        );
                        return (
                            <View key={project.id} style={styles.projectRow}>
                                <Image
                                    source={{
                                        uri: project.icon_url
                                            || project.icon
                                            || 'https://www.inaturalist.org/attachment_defaults/general/span2.png',
                                    }}
                                    style={styles.projectIcon}
                                    accessibilityLabel={`${project.title} project icon`}
                                />
                                <Text style={styles.projectName}>{project.title}</Text>
                                {alreadyAdded ? (
                                    Object.prototype.hasOwnProperty.call(
                                        userAddedProjectAssociations,
                                        `${observation?.id}:${project.id}`
                                    ) ? (
                                        <TouchableOpacity
                                            style={styles.projectRemoveButton}
                                            onPress={() => removeObservationFromProject(project)}
                                            disabled={projectActionId === project.id}
                                            accessibilityRole="button"
                                            accessibilityLabel={`Remove observation from ${project.title}`}
                                        >
                                            <Text style={[
                                                styles.projectRemoveIcon,
                                                projectActionId === project.id && styles.actionIconDisabled,
                                            ]}>
                                                {fontsLoaded ? '\uF00D' : '×'}
                                            </Text>
                                        </TouchableOpacity>
                                    ) : (
                                        <Text style={styles.projectAdded}>Added</Text>
                                    )
                                ) : (
                                    <TouchableOpacity
                                        style={styles.projectAddButton}
                                        onPress={() => addObservationToProject(project)}
                                        disabled={projectActionId === project.id}
                                        accessibilityRole="button"
                                        accessibilityLabel={`Add observation to ${project.title}`}
                                    >
                                        <Text style={styles.projectAddText}>
                                            {projectActionId === project.id ? 'Adding…' : 'Add'}
                                        </Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        );
                    })}
                    {userProjectResults.length === 0 && !projectsLoading && !projectsError ? (
                        projectQuery.trim().length > 0 ? (
                            <Text style={styles.detailsMuted}>
                                {projectQuery.trim().length === 1
                                    ? 'Enter at least 2 characters to search your projects.'
                                    : 'No matching projects found in your memberships.'}
                            </Text>
                        ) : null
                    ) : null}
                    {projectActionError ? <Text style={styles.detailsError}>{projectActionError}</Text> : null}

                    {observationProjectsError ? (
                        <Text style={styles.detailsError}>
                            Could not load this observation&apos;s projects: {observationProjectsError}
                        </Text>
                    ) : projects.length === 0 ? (
                        <Text style={styles.detailsMuted}>No projects listed for this observation.</Text>
                    ) : (
                        projects.map((project) => (
                            <View key={project.id} style={styles.existingProjectRow}>
                                <Image
                                    source={{
                                        uri: project.icon_url
                                            || project.icon
                                            || 'https://www.inaturalist.org/attachment_defaults/general/span2.png',
                                    }}
                                    style={styles.projectIcon}
                                    accessibilityLabel={`${project.title || 'Project'} icon`}
                                />
                                <Text style={styles.existingProjectName}>
                                    {project.title || `Project ${project.id}`}
                                </Text>
                                {Object.prototype.hasOwnProperty.call(
                                    userAddedProjectAssociations,
                                    `${observation?.id}:${project.id}`
                                ) ? (
                                    <TouchableOpacity
                                        style={styles.projectRemoveButton}
                                        onPress={() => removeObservationFromProject(project)}
                                        disabled={projectActionId === project.id}
                                        accessibilityRole="button"
                                        accessibilityLabel={`Remove observation from ${project.title || 'project'}`}
                                    >
                                        <Text style={[
                                            styles.projectRemoveIcon,
                                            projectActionId === project.id && styles.actionIconDisabled,
                                        ]}>
                                            {fontsLoaded ? '\uF00D' : '×'}
                                        </Text>
                                    </TouchableOpacity>
                                ) : null}
                            </View>
                        ))
                    )}

                    <Text style={styles.detailsSectionTitle}>Copyright &amp; attribution</Text>
                    <Text style={styles.copyrightText}>
                        Observation © {detailsObservation?.user?.name
                            || detailsObservation?.user?.display_name
                            || observation?.user?.name
                            || observation?.user?.display_name
                            || detailsObservation?.user?.login
                            || observation?.user?.login
                            || 'Unknown observer'}
                        {' · '}
                        <Text
                            style={styles.copyrightLink}
                            onPress={() => openCopyrightLicense(
                                getLicenseDetails(detailsObservation?.license_code).url
                            )}
                            accessibilityRole="link"
                        >
                            {getLicenseDetails(detailsObservation?.license_code).rightsText}
                        </Text>
                    </Text>
                    {copyrightLinkError ? (
                        <Text style={styles.detailsError}>{copyrightLinkError}</Text>
                    ) : null}
                </ScrollView>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    detailsScreen: { flex: 1, backgroundColor: '#fff' },
    detailsHeader: {
        minHeight: 60,
        paddingHorizontal: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    detailsTitle: { color: '#333', fontSize: 18, fontWeight: 'bold' },
    detailsScroll: { flex: 1 },
    detailsContent: { padding: 20, paddingBottom: 36 },
    detailsSectionTitle: {
        color: '#333',
        fontSize: 17,
        fontWeight: 'bold',
        marginTop: 16,
        marginBottom: 10,
    },
    detailsSubheading: {
        color: '#333',
        fontSize: 15,
        fontWeight: '600',
        marginBottom: 8,
    },
    detailsMuted: { color: '#777', fontSize: 13, marginBottom: 8 },
    detailsError: { color: '#a33', fontSize: 13, marginVertical: 6 },
    annotationCard: {
        position: 'relative',
        padding: 12,
        paddingBottom: 16,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: '#e8e8e8',
        borderRadius: 10,
        backgroundColor: '#fafafa',
    },
    annotationHeading: { color: '#333', fontSize: 15, fontWeight: '600', marginBottom: 4 },
    annotationAuthorRow: {
        minHeight: 24,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    annotationRemoveButton: {
        position: 'absolute',
        top: 4,
        right: 6,
        width: 28,
        height: 28,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1,
    },
    annotationRemoveIcon: { color: '#a33', fontFamily: 'FontAwesome', fontSize: 15 },
    actionIconDisabled: { opacity: 0.45 },
    annotationVotes: {
        position: 'absolute',
        right: 8,
        bottom: 7,
        flexDirection: 'row',
        gap: 5,
    },
    annotationVoteButton: {
        flexDirection: 'row',
        gap: 4,
        paddingHorizontal: 7,
        paddingVertical: 3,
        borderRadius: 12,
        backgroundColor: '#f0f0f0',
        alignItems: 'center',
        justifyContent: 'center',
    },
    annotationVoteSelected: { backgroundColor: '#e8f1d7' },
    annotationVoteText: { color: '#444', fontSize: 11, fontWeight: '600' },
    annotationVoteIcon: { fontFamily: 'FontAwesome', fontSize: 14 },
    annotationAgreeIcon: { color: '#74ac00' },
    annotationDisagreeIconContainer: {
        width: 15,
        height: 15,
        alignItems: 'center',
        justifyContent: 'center',
    },
    annotationDisagreeIcon: { color: '#d9534f' },
    annotationDisagreeBadge: {
        position: 'absolute',
        top: -2,
        right: -3,
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#d9534f',
        alignItems: 'center',
        justifyContent: 'center',
    },
    annotationDisagreeBadgeIcon: { color: '#fff', fontFamily: 'FontAwesome', fontSize: 5 },
    detailSelect: {
        minHeight: 44,
        paddingHorizontal: 12,
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        backgroundColor: '#f8f8f8',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    detailSelectText: { color: '#444', fontSize: 14 },
    detailOptions: {
        maxHeight: 200,
        borderWidth: 1,
        borderColor: '#e5e5e5',
        borderRadius: 8,
        marginBottom: 8,
        overflow: 'hidden',
    },
    detailOption: { paddingVertical: 11, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: '#eee' },
    detailOptionText: { color: '#444', fontSize: 14 },
    detailsActionButton: { alignSelf: 'flex-start', marginTop: 6, marginBottom: 8 },
    projectSearchInput: {
        minHeight: 44,
        paddingHorizontal: 12,
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        backgroundColor: '#f8f8f8',
        color: '#333',
        marginBottom: 8,
    },
    projectRow: {
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    projectIcon: { width: 32, height: 32, backgroundColor: '#eee' },
    projectName: { flex: 1, color: '#444', fontSize: 14 },
    projectAdded: { color: '#568300', fontSize: 13, fontWeight: '600' },
    projectRemoveButton: {
        width: 32,
        height: 32,
        alignItems: 'center',
        justifyContent: 'center',
    },
    projectRemoveIcon: { color: '#a33', fontFamily: 'FontAwesome', fontSize: 14 },
    projectAddButton: {
        minWidth: 56,
        paddingHorizontal: 12,
        paddingVertical: 7,
        alignItems: 'center',
        borderRadius: 16,
        backgroundColor: '#74ac00',
    },
    projectAddText: { color: '#fff', fontSize: 13, fontWeight: '600' },
    existingProjectRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5 },
    existingProjectName: { flex: 1, color: '#444', fontSize: 14 },
    copyrightText: { color: '#666', fontSize: 13, lineHeight: 19, marginBottom: 6 },
    copyrightLink: { color: '#568300', textDecorationLine: 'underline' },
});
