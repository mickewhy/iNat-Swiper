import { ActivityIndicator, Image, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ObservationMedia from './ObservationMedia';
import TaxonSearch from './TaxonSearch';
import {
    formatIdentificationDate,
    getActivityTimeline,
    getIdentificationStatus,
} from '../utils/observationActivity';

export default function IdentificationModal({
    visible,
    onClose,
    fontsLoaded,
    sharedStyles,
    observation,
    media,
    mediaIndex,
    activeSound,
    audioPlayerStatus,
    onMediaIndexChange,
    onSoundPress,
    identifications,
    observationComments,
    identificationsLoading,
    identificationsError,
    onRetryHistory,
    onScrollLayout,
    onScroll,
    onScrollBeginDrag,
    identificationListRef,
    commentExpanded,
    onSelectTaxon,
    onComposerFocus,
    taxonResultsVisible,
    onTaxonResultsVisibilityChange,
    comment,
    onCommentChange,
    onOpenObservation,
    onShowMap,
    onShowDetails,
    selectedTaxon,
    identificationSubmitting,
    onSubmitIdentification,
    isFavorited,
    favoriteActionLoading,
    favoriteDisabled,
    onToggleFavorite,
}) {
    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={false}
            statusBarTranslucent
            onRequestClose={onClose}
        >
            <SafeAreaView style={styles.fullScreenModal}>
                <KeyboardAvoidingView
                    style={styles.modalKeyboardAvoiding}
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                >
                    <View style={styles.modalContent}>
                        <View style={styles.modalTitleRow}>
                            <Text style={styles.modalTitle}>Suggest an Identification</Text>
                            <TouchableOpacity
                                style={sharedStyles.mapCloseButton}
                                onPress={onClose}
                                accessibilityRole="button"
                                accessibilityLabel="Close suggest identification"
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
                            ref={identificationListRef}
                            style={styles.identificationList}
                            nestedScrollEnabled
                            scrollEnabled={!taxonResultsVisible}
                            keyboardShouldPersistTaps="handled"
                            onLayout={onScrollLayout}
                            onScroll={onScroll}
                            scrollEventThrottle={16}
                            onScrollBeginDrag={onScrollBeginDrag}
                        >
                            {media.length > 0 && (
                                <View style={styles.modalPhotoFrame}>
                                    <ObservationMedia
                                        observationId={observation.id}
                                        media={media}
                                        mediaIndex={mediaIndex}
                                        activeSound={activeSound}
                                        audioPlayerStatus={audioPlayerStatus}
                                        onMediaIndexChange={onMediaIndexChange}
                                        onSoundPress={onSoundPress}
                                    />
                                </View>
                            )}

                            {media.length > 0 && <View style={styles.photoActivitySeparator} />}

                            {identificationsLoading ? (
                                <ActivityIndicator
                                    size="small"
                                    color="#74ac00"
                                    style={sharedStyles.historyLoading}
                                />
                            ) : identificationsError ? (
                                <View style={styles.historyMessage}>
                                    <Text style={styles.historyMessageText}>
                                        Could not load identification history.
                                    </Text>
                                    <TouchableOpacity
                                        onPress={onRetryHistory}
                                        accessibilityRole="button"
                                    >
                                        <Text style={styles.retryText}>Try again</Text>
                                    </TouchableOpacity>
                                </View>
                            ) : identifications.length + observationComments.length === 0 ? (
                                <Text style={styles.historyMessageText}>No previous activity.</Text>
                            ) : (
                                <>
                                    {getActivityTimeline(identifications, observationComments).map((activity, index) => {
                                        const isIdentification = activity.activityType === 'identification';
                                        const taxon = activity.taxon || {};
                                        const commonName = taxon.preferred_common_name;
                                        const scientificName = taxon.name;
                                        const user = activity.user || {};
                                        const avatarUrl = user.user_icon_url
                                            || user.icon_url
                                            || (typeof user.icon === 'string' ? user.icon : user.icon?.url);
                                        const status = isIdentification
                                            ? getIdentificationStatus(activity)
                                            : null;
                                        const isWithdrawn = isIdentification && activity.current === false;
                                        const body = typeof activity.body === 'string'
                                            ? activity.body.trim()
                                            : '';

                                        return (
                                            <View
                                                key={`${activity.activityType}-${activity.id || `${user.login || 'user'}-${activity.created_at || index}`}`}
                                                style={styles.identificationRow}
                                            >
                                                {avatarUrl ? (
                                                    <Image
                                                        source={{ uri: avatarUrl }}
                                                        style={styles.identificationAvatar}
                                                    />
                                                ) : (
                                                    <View style={styles.identificationAvatarFallback}>
                                                        <Text style={styles.avatarInitial}>
                                                            {(user.login || '?').charAt(0).toUpperCase()}
                                                        </Text>
                                                    </View>
                                                )}
                                                <View style={styles.identificationDetails}>
                                                    <Text style={styles.identificationUser}>
                                                        <Text style={styles.identificationUsername}>
                                                            {user.login || user.name || 'Unknown user'}
                                                        </Text>
                                                        {isIdentification
                                                            ? (body ? ' commented' : ' suggested an ID')
                                                            : ' commented'}
                                                    </Text>
                                                    {isIdentification && (
                                                        <Text style={[
                                                            styles.identificationTaxon,
                                                            isWithdrawn && styles.withdrawnTaxon,
                                                        ]}>
                                                            {commonName || scientificName || 'Unknown taxon'}
                                                        </Text>
                                                    )}
                                                    {isIdentification && scientificName && commonName && (
                                                        <Text style={[
                                                            styles.identificationScientificName,
                                                            isWithdrawn && styles.withdrawnTaxon,
                                                        ]}>
                                                            {scientificName}
                                                        </Text>
                                                    )}
                                                    {body ? (
                                                        <Text style={styles.identificationComment}>{body}</Text>
                                                    ) : null}
                                                    <Text style={styles.identificationDate}>
                                                        {formatIdentificationDate(activity.created_at)}
                                                    </Text>
                                                </View>
                                                {status && status.label !== 'Supporting' && (
                                                    <View style={[
                                                        styles.identificationStatus,
                                                        {
                                                            backgroundColor: `${status.color}15`,
                                                            borderRadius: 8,
                                                            paddingVertical: 10,
                                                            paddingHorizontal: 4,
                                                        },
                                                    ]}>
                                                        <View style={[
                                                            styles.statusIcon,
                                                            { backgroundColor: status.color },
                                                        ]}>
                                                            <Text style={[
                                                                styles.statusIconText,
                                                                fontsLoaded && status.fontFamily
                                                                && { fontFamily: status.fontFamily },
                                                            ]}>
                                                                {fontsLoaded ? status.icon : '•'}
                                                            </Text>
                                                        </View>
                                                        <Text style={[
                                                            styles.statusLabel,
                                                            { color: status.color },
                                                        ]}>
                                                            {status.label}
                                                        </Text>
                                                    </View>
                                                )}
                                            </View>
                                        );
                                    })}
                                </>
                            )}
                        </ScrollView>

                        <View style={styles.composer}>
                            <View style={commentExpanded && styles.expandedSpeciesSearch}>
                                <TaxonSearch
                                    onSelectTaxon={onSelectTaxon}
                                    onFocus={onComposerFocus}
                                    compact
                                    resultsPlacement="above"
                                    onResultsVisibilityChange={onTaxonResultsVisibilityChange}
                                />
                            </View>
                            {commentExpanded && (
                                <TextInput
                                    style={styles.commentInput}
                                    placeholder="Tell us why..."
                                    placeholderTextColor="#888"
                                    value={comment}
                                    onChangeText={onCommentChange}
                                    multiline
                                    onFocus={onComposerFocus}
                                />
                            )}
                        </View>

                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={styles.modalButton}
                                onPress={onOpenObservation}
                                accessibilityRole="button"
                                accessibilityLabel="Open observation on iNaturalist"
                            >
                                <Text style={[
                                    styles.modalButtonIcon,
                                    !fontsLoaded && styles.modalButtonFallback,
                                ]}>
                                    {fontsLoaded ? '\uF0AC' : 'Web'}
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.modalButton}
                                onPress={onShowMap}
                                accessibilityRole="button"
                                accessibilityLabel="Show observation map"
                            >
                                <Text style={[
                                    styles.modalButtonIcon,
                                    !fontsLoaded && styles.modalButtonFallback,
                                ]}>
                                    {fontsLoaded ? '\uF278' : 'Map'}
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.modalButton}
                                onPress={onShowDetails}
                                accessibilityRole="button"
                                accessibilityLabel="Show observation annotations, projects, and copyright"
                            >
                                <Text style={[
                                    styles.modalButtonIcon,
                                    !fontsLoaded && styles.modalButtonFallback,
                                ]}>
                                    {fontsLoaded ? '\uF129' : 'Info'}
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[
                                    sharedStyles.submitButton,
                                    (!selectedTaxon || identificationSubmitting)
                                    && sharedStyles.submitButtonDisabled,
                                ]}
                                onPress={onSubmitIdentification}
                                disabled={!selectedTaxon || identificationSubmitting}
                                accessibilityRole="button"
                            >
                                <Text style={sharedStyles.submitButtonText}>
                                    {identificationSubmitting ? 'Submitting...' : 'Submit ID'}
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[
                                    styles.modalButton,
                                    isFavorited && styles.favoriteButtonSelected,
                                ]}
                                onPress={onToggleFavorite}
                                disabled={favoriteDisabled}
                                accessibilityRole="button"
                                accessibilityLabel={
                                    isFavorited
                                        ? 'Remove observation from favorites'
                                        : 'Favorite observation'
                                }
                            >
                                {favoriteActionLoading ? (
                                    <ActivityIndicator size="small" color="#c48a00" />
                                ) : (
                                    <Text style={[
                                        styles.modalButtonIcon,
                                        styles.favoriteButtonIcon,
                                        isFavorited && styles.favoriteButtonIconSelected,
                                        !fontsLoaded && styles.modalButtonFallback,
                                    ]}>
                                        {fontsLoaded ? (isFavorited ? '\uF005' : '\uF006') : (isFavorited ? 'Saved' : 'Fav')}
                                    </Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </SafeAreaView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    fullScreenModal: { flex: 1, backgroundColor: '#fff' },
    modalKeyboardAvoiding: { flex: 1 },
    modalContent: {
        flex: 1,
        flexDirection: 'column',
        backgroundColor: '#fff',
        padding: 20,
        paddingBottom: 12,
    },
    modalTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 15,
    },
    modalTitle: { flex: 1, fontSize: 18, fontWeight: 'bold', color: '#333' },
    historyMessage: { marginBottom: 16 },
    historyMessageText: { color: '#666', fontSize: 14, marginBottom: 10 },
    retryText: { color: '#568300', fontSize: 14, fontWeight: 'bold' },
    identificationList: { flex: 1, minHeight: 0, marginBottom: 16 },
    modalPhotoFrame: {
        width: '90%',
        alignSelf: 'center',
        aspectRatio: 1,
        position: 'relative',
        marginBottom: 8,
        backgroundColor: '#e8e8e8',
        borderRadius: 12,
        overflow: 'hidden',
    },
    photoActivitySeparator: { height: 3, backgroundColor: '#eee', marginBottom: 4 },
    identificationRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        gap: 10,
    },
    identificationAvatar: { width: 28, height: 28, borderRadius: 16, backgroundColor: '#eee' },
    identificationAvatarFallback: {
        width: 28,
        height: 28,
        borderRadius: 16,
        backgroundColor: '#e8f1d7',
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarInitial: { color: '#568300', fontWeight: 'bold', fontSize: 14 },
    identificationDetails: { flex: 1 },
    identificationUsername: { color: '#555', fontSize: 13, fontWeight: 'bold' },
    identificationTaxon: { color: '#333', fontSize: 15, fontWeight: 'bold' },
    identificationScientificName: { color: '#666', fontSize: 13, fontStyle: 'italic', marginTop: 2 },
    withdrawnTaxon: { textDecorationLine: 'line-through' },
    identificationComment: { color: '#555', fontSize: 13, marginTop: 6 },
    identificationUser: { color: '#555', fontSize: 13, marginTop: 4 },
    identificationDate: { color: '#888', fontSize: 12, marginTop: 2 },
    identificationStatus: { alignItems: 'center', width: 66 },
    composer: {
        zIndex: 20,
        paddingTop: 10,
        marginBottom: 10,
        borderTopWidth: 1,
        borderTopColor: '#eee',
    },
    expandedSpeciesSearch: { marginBottom: 8 },
    statusIcon: {
        width: 22,
        height: 22,
        borderRadius: 11,
        alignItems: 'center',
        justifyContent: 'center',
    },
    statusIconText: { color: '#fff', fontSize: 14, fontWeight: '500' },
    statusLabel: { fontSize: 10, fontWeight: '600', marginTop: 3, textAlign: 'center' },
    commentInput: {
        minHeight: 84,
        borderWidth: 1,
        borderColor: '#ddd',
        padding: 12,
        borderRadius: 8,
        backgroundColor: '#f8f8f8',
        color: '#333',
        textAlignVertical: 'top',
    },
    modalButtons: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        alignItems: 'center',
        gap: 10,
    },
    modalButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: '#ddd',
        backgroundColor: '#f8f8f8',
        alignItems: 'center',
        justifyContent: 'center',
    },
    modalButtonIcon: { color: '#555', fontFamily: 'FontAwesome', fontSize: 18 },
    modalButtonFallback: { fontFamily: undefined, fontSize: 11, fontWeight: '600' },
    favoriteButtonSelected: { backgroundColor: '#fff7db', borderColor: '#e4b638' },
    favoriteButtonIcon: { color: '#a77b00' },
    favoriteButtonIconSelected: { color: '#d99b00' },
});
