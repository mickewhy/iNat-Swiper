import { useState } from 'react';
import { Image } from 'expo-image';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

function titleCase(str) {
  return str ? str
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ') : str;
}

export default function ObservationCard({ observation, fontsLoaded }) {
  const [photoIndex, setPhotoIndex] = useState(0);

  // iNat usually returns 1 or more photos
  const photos = observation?.photos || [];
  const hasPhotos = photos.length > 0;

  // The smaller CDN size is sufficient for a mobile card and avoids oversized downloads.
  const getImageUrl = (url) => {
    if (!url) return null;
    return url.replace('square', 'small');
  };

  // Handle tapping the left and right sides of the image
  const handlePressLeft = () => {
    if (photoIndex > 0) setPhotoIndex(photoIndex - 1);
  };

  const handlePressRight = () => {
    if (photoIndex < photos.length - 1) setPhotoIndex(photoIndex + 1);
  };

  return (
    <View style={styles.card}>
      <View style={styles.photoFrame}>
        {hasPhotos ? (
          <Image
            source={{ uri: getImageUrl(photos[photoIndex].url) }}
            style={styles.image}
            pointerEvents="none"
            contentFit="cover"
            cachePolicy="memory-disk"
            transition={150}
          />
        ) : (
          <View style={styles.noImage}>
            <Text>No image available</Text>
          </View>
        )}

        {/* Invisible Tap Zones overlaying the image */}
        <View style={styles.tapZones}>
          <TouchableOpacity style={styles.leftZone} onPress={handlePressLeft} activeOpacity={1} />
          <TouchableOpacity style={styles.rightZone} onPress={handlePressRight} activeOpacity={1} />
        </View>

        {/* Progress bar at the top for images */}
        <View style={styles.indicatorContainer} pointerEvents="none">
          {photos.map((_, index) => (
            <View
              key={index}
              style={[
                styles.indicator,
                { backgroundColor: index === photoIndex ? '#74ac00' : 'rgba(255,255,255,0.75)' }
              ]}
            />
          ))}
        </View>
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
            {observation.identifications?.length || 0}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  photoFrame: {
    width: '100%',
    aspectRatio: 1,
    position: 'relative',
    backgroundColor: '#e8e8e8',
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover'
  },
  noImage: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5'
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

  tapZones: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, flexDirection: 'row' },
  leftZone: { flex: 1 },
  rightZone: { flex: 1 },

  indicatorContainer: { position: 'absolute', top: 10, left: 10, right: 10, flexDirection: 'row', gap: 5 },
  indicator: { flex: 1, height: 4, borderRadius: 2 },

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