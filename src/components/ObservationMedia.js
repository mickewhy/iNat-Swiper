import { Image } from 'expo-image';
import { useRef } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function ObservationMedia({
  observationId,
  media,
  mediaIndex,
  activeSound,
  audioPlayerStatus,
  onMediaIndexChange,
  onSoundPress,
  emptyLabel = 'No image available',
}) {
  const mediaWidthRef = useRef(0);
  const touchStartRef = useRef(null);

  const selectedIndex = Math.min(mediaIndex, Math.max(media.length - 1, 0));
  const selectedMedia = media[selectedIndex];
  const soundKey = `${observationId}:${selectedMedia?.id ?? selectedIndex}`;
  const isActiveSound = selectedMedia?.type === 'sound' && activeSound?.key === soundKey;
  const isPlaying = isActiveSound && audioPlayerStatus?.playing;
  const isBuffering = isActiveSound
    && (!audioPlayerStatus?.isLoaded || audioPlayerStatus?.isBuffering);

  const handleTouchStart = ({ nativeEvent }) => {
    if (media.length > 1) {
      touchStartRef.current = {
        pageX: nativeEvent.pageX,
        pageY: nativeEvent.pageY,
        locationX: nativeEvent.locationX,
      };
    }
  };

  const handleTouchEnd = ({ nativeEvent }) => {
    const touchStart = touchStartRef.current;
    touchStartRef.current = null;
    if (!touchStart) return;
    if (
      Math.abs(nativeEvent.pageX - touchStart.pageX) > 12
      || Math.abs(nativeEvent.pageY - touchStart.pageY) > 12
    ) return;

    const direction = touchStart.locationX < mediaWidthRef.current / 2 ? -1 : 1;
    const nextIndex = Math.max(0, Math.min(selectedIndex + direction, media.length - 1));
    if (nextIndex !== selectedIndex) onMediaIndexChange?.(nextIndex);
  };

  const handleTouchCancel = () => {
    touchStartRef.current = null;
  };

  return (
    <View
      style={styles.container}
    >
      <View
        style={styles.mediaSurface}
        onLayout={({ nativeEvent }) => {
          mediaWidthRef.current = nativeEvent.layout.width;
        }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
      >
        {selectedMedia?.type === 'photo' ? (
          <Image
            source={{ uri: selectedMedia.url.replace('square', 'medium') }}
            style={styles.photo}
            contentFit="cover"
            cachePolicy="memory-disk"
            transition={150}
          />
        ) : selectedMedia?.type === 'sound' ? (
          <View style={styles.soundSurface} />
        ) : (
          <View style={styles.emptySurface}>
            <Text>{emptyLabel}</Text>
          </View>
        )}
      </View>

      {selectedMedia?.type === 'sound' && (
        <View style={styles.soundControls} pointerEvents="box-none">
          <TouchableOpacity
            style={styles.playButton}
            onPress={() => onSoundPress?.(observationId, selectedMedia, selectedIndex)}
            accessibilityRole="button"
            accessibilityLabel={isPlaying ? 'Pause sound' : 'Play sound'}
          >
            {isBuffering ? (
              <ActivityIndicator size="large" color="#fff" />
            ) : (
              <Text style={styles.playIcon}>{isPlaying ? 'Ⅱ' : '▶'}</Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.indicators} pointerEvents="none">
        {media.map((item, index) => (
          <View
            key={`${item.type}-${item.id ?? index}`}
            style={[
              styles.indicator,
              {
                backgroundColor: index === selectedIndex
                  ? '#74ac00'
                  : item.type === 'sound'
                    ? 'rgba(116,172,0,0.55)'
                    : 'rgba(255,255,255,0.75)',
              },
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  mediaSurface: {
    flex: 1,
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  soundSurface: {
    flex: 1,
    backgroundColor: '#303a32',
  },
  emptySurface: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f5f5f5',
  },
  soundControls: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#74ac00',
  },
  playIcon: { color: '#fff', fontSize: 27, fontWeight: 'bold' },
  indicators: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    gap: 5,
  },
  indicator: { flex: 1, height: 4, borderRadius: 2 },
});
