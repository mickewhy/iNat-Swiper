import { StyleSheet, Text, View } from 'react-native';
import ObservationMedia from './ObservationMedia';

function titleCase(str) {
  return str ? str
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ') : str;
}

export default function ObservationCard({
  observation,
  fontsLoaded,
  mediaIndex = 0,
  onMediaIndexChange,
  activeSound,
  audioPlayerStatus,
  onSoundPress,
}) {
  const media = observation?.media || [];

  return (
    <View style={styles.cardContainer}>
      <View style={styles.card}>
        <View
          style={styles.photoFrame}
        >
          <ObservationMedia
            observationId={observation.id}
            media={media}
            mediaIndex={mediaIndex}
            activeSound={activeSound}
            audioPlayerStatus={audioPlayerStatus}
            onMediaIndexChange={onMediaIndexChange}
            onSoundPress={onSoundPress}
            emptyLabel={media.length ? 'No media available' : 'No image available'}
          />
        </View>

        {/* Observation details (bottom overlay) */}
        <View style={styles.details}>
          <Text style={styles.speciesText} numberOfLines={1} ellipsizeMode="tail">
            {titleCase(observation.taxon?.preferred_common_name) || titleCase(observation.taxon?.name) || titleCase(observation.species_guess) || "Unknown Species"}
          </Text>
          <Text style={styles.userText}>{observation.user?.login}</Text>

          {/* Identification Count */}
          <View style={styles.identificationCount}>
            {fontsLoaded ? (
              <Text style={styles.identificationIcon}>{'\uE008'}</Text>
            ) : (
              <Text style={styles.identificationFallback}>ID</Text>
            )}
            <Text style={styles.identificationText}>
              {observation.identificationCount ?? observation.identifications?.length ?? 0}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    width: '100%',
    borderRadius: 12,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  card: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#fff',
  },
  photoFrame: {
    width: '100%',
    aspectRatio: 1,
    position: 'relative',
    backgroundColor: '#e8e8e8',
  },
  identificationCount: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  identificationText: {
    color: '#74ac00',
    fontSize: 14,
    fontWeight: 'bold',
    paddingBottom: 2,
  },
  identificationIcon: {
    fontFamily: 'INatIcons',
    color: '#74ac00',
    fontSize: 14,
  },
  identificationFallback: {
    color: '#74ac00',
    fontSize: 11,
    fontWeight: 'bold',
  },

  details: {
    height: 80,
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e8e8e8',
  },
  speciesText: { color: '#74ac00', fontSize: 22, fontWeight: 'bold', lineHeight: 26 },
  userText: { color: '#888', fontSize: 14, marginTop: 5, fontFamily: 'Georgia, serif' },
});