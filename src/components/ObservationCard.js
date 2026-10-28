import { useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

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
              { backgroundColor: index === photoIndex ? '#fff' : 'rgba(255,255,255,0.4)' }
            ]}
          />
        ))}
      </View>

      {/* Observation details (bottom overlay) */}
      <View style={styles.details}>
        <Text style={styles.speciesText}>
          {observation.taxon?.preferred_common_name || observation.taxon?.name || observation.species_guess || "Unknown Species"}
        </Text>
        <Text style={styles.userText}>{observation.user?.login}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, borderRadius: 15, overflow: 'hidden', backgroundColor: 'black' },
  image: { width: '100%', height: '100%', resizeMode: 'cover' },
  noImage: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#e0e0e0' },
  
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
    padding: 20,
    backgroundColor: 'rgba(0,0,0,0.6)', 
  },
  speciesText: { color: 'white', fontSize: 28, fontWeight: 'bold' },
  userText: { color: 'white', fontSize: 16, marginTop: 5, fontWeight: '100' },
});