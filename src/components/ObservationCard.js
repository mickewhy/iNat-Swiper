import { useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

function titleCase(str) {
  return str ? str
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ') : str;
}

export default function ObservationCard({ observation }) {
  const [photoIndex, setPhotoIndex] = useState(0);

  // iNat usually returns 1 or more photos
  const photos = observation?.photos || [];
  const hasPhotos = photos.length > 0;

  // Replace 'square' with 'medium' in the URL to get a better quality image
  const getImageUrl = (url) => {
    if (!url) return null;
    return url.replace('square', 'medium');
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
      {hasPhotos ? (
        <Image
          source={{ uri: getImageUrl(photos[photoIndex].url) }}
          style={styles.image}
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
      <View style={styles.indicatorContainer}>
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

      {/* Observation details (bottom overlay) */}
      <View style={styles.details}>
        <Text style={styles.speciesText}>
          {titleCase(observation.taxon?.preferred_common_name) || titleCase(observation.taxon?.name) || titleCase(observation.species_guess) || "Unknown Species"}
        </Text>
        <Text style={styles.userText}>{observation.user?.login}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, borderRadius: 12, overflow: 'hidden', backgroundColor: '#f5f5f5' },
  image: { width: '100%', height: '100%', resizeMode: 'cover' },
  noImage: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f5f5f5' },

  // Tap zones split the screen exactly 50/50
  tapZones: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, flexDirection: 'row' },
  leftZone: { flex: 1 },
  rightZone: { flex: 1 },

  // Styling for the photo progress indicators
  indicatorContainer: { position: 'absolute', top: 10, left: 10, right: 10, flexDirection: 'row', gap: 5 },
  indicator: { flex: 1, height: 4, borderRadius: 2 },

  // Dark overlay box at the bottom so white text is readable
  details: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    padding: 18,
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderTopWidth: 1,
    borderTopColor: '#e8e8e8',
  },
  speciesText: { color: '#74ac00', fontSize: 25, fontWeight: 'bold' },
  userText: { color: '#888', fontSize: 14, marginTop: 5, fontFamily: 'Georgia, serif' },
});