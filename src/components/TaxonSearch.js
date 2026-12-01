import axios from 'axios';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Image, PanResponder, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

const RESULT_ROW_HEIGHT = 61;

export default function TaxonSearch({
  onSelectTaxon,
  onFocus,
  compact = false,
  initialTaxon = null,
  resultsPlacement = 'below',
  onResultsVisibilityChange,
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);
  const resultsScrollOffset = useRef(0);
  const resultsDragStart = useRef(0);
  const [resultsTranslateY] = useState(() => new Animated.Value(0));
  const hasResults = !selected && results.length > 0;
  const resultsHeight = Math.min(results.length * RESULT_ROW_HEIGHT, 220);
  const maxResultsScrollOffset = Math.max(
    results.length * RESULT_ROW_HEIGHT - resultsHeight,
    0
  );
  // The refs are read only later by PanResponder callbacks, not during render.
  // eslint-disable-next-line react-hooks/refs
  const resultsPanResponder = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, gesture) => (
      Math.abs(gesture.dy) > 4 && Math.abs(gesture.dy) > Math.abs(gesture.dx)
    ),
    onPanResponderGrant: () => {
      resultsDragStart.current = resultsScrollOffset.current;
    },
    onPanResponderMove: (_, gesture) => {
      const offset = Math.max(
        0,
        Math.min(resultsDragStart.current - gesture.dy, maxResultsScrollOffset)
      );
      resultsScrollOffset.current = offset;
      resultsTranslateY.setValue(-offset);
    },
  }),
  [maxResultsScrollOffset, resultsDragStart, resultsScrollOffset, resultsTranslateY]);

  const resetResultsScroll = () => {
    resultsScrollOffset.current = 0;
    resultsTranslateY.setValue(0);
  };

  useEffect(() => {
    onResultsVisibilityChange?.(hasResults);
    return () => {
      if (hasResults) onResultsVisibilityChange?.(false);
    };
  }, [hasResults, onResultsVisibilityChange]);

  useEffect(() => {
    if (query.length <= 2 || selected) return undefined;

    const controller = new AbortController();
    const debounce = setTimeout(async () => {
      setLoading(true);
      try {
        const response = await axios.get('https://api.inaturalist.org/v1/taxa/autocomplete', {
          params: { q: query, per_page: 5 },
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setResults(response.data.results);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error('Autocomplete error:', error);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 500);

    return () => {
      clearTimeout(debounce);
      controller.abort();
    };
  }, [query, selected]);

  const handleSelect = (taxon) => {
    // Show the chosen name in the box, hide results, and pass data to parent
    resetResultsScroll();
    setQuery(taxon.preferred_common_name || taxon.name);
    setResults([]);
    setLoading(false);
    setSelected(taxon);
    onSelectTaxon(taxon);
  };

  return (
    <View style={[styles.container, compact && styles.compactContainer]}>
      <TextInput
        style={[styles.input, (selected || initialTaxon?.id) && styles.inputSelected]}
        placeholder="Species..."
        placeholderTextColor="#888"
        value={selected
          ? query
          : (initialTaxon?.preferred_common_name || initialTaxon?.name || query)}
        onFocus={onFocus}
        onChangeText={(text) => {
          resetResultsScroll();
          setQuery(text);
          setResults([]);
          setLoading(false);
          setSelected(null);
          onSelectTaxon(null);
        }}
      />

      {loading && <ActivityIndicator size="small" color="#000" style={styles.loadingIndicator} />}

      {hasResults && (
        <View style={[
          styles.resultsContainer,
          resultsPlacement === 'above' && styles.resultsAbove,
          { height: resultsHeight },
        ]}>
          <View style={styles.resultsViewport} {...resultsPanResponder.panHandlers}>
            <Animated.View style={{ transform: [{ translateY: resultsTranslateY }] }}>
              {results.map((item) => (
                <TouchableOpacity
                  key={item.id.toString()}
                  style={styles.resultItem}
                  onPress={() => handleSelect(item)}
                  accessibilityRole="button"
                >
                  {item.default_photo ? (
                    <Image source={{ uri: item.default_photo.square_url }} style={styles.thumbnail} />
                  ) : (
                    <View style={styles.noThumbnail} />
                  )}
                  <View style={styles.textContainer}>
                    <Text style={styles.commonName} numberOfLines={1}>
                      {item.preferred_common_name || "Unknown Common Name"}
                    </Text>
                    <Text style={styles.scientificName} numberOfLines={1}>
                      {item.name} ({item.rank})
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </Animated.View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'relative', zIndex: 10, width: '100%', marginBottom: 15 },
  compactContainer: { marginBottom: 0 },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#f9f9f9',
    color: '#888'
  },
  inputSelected: { color: '#333' },
  loadingIndicator: { position: 'absolute', top: 12, right: 12 },
  resultsContainer: {
    position: 'absolute',
    top: 48,
    left: 0,
    right: 0,
    zIndex: 20,
    elevation: 20,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 8,
    overflow: 'hidden',
  },
  resultsAbove: { top: undefined, bottom: 48 },
  resultsViewport: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
  },
  resultItem: { height: RESULT_ROW_HEIGHT, flexDirection: 'row', padding: 10, borderBottomWidth: 1, borderBottomColor: '#eee', alignItems: 'center' },
  thumbnail: { width: 40, height: 40, borderRadius: 5, marginRight: 10 },
  noThumbnail: { width: 40, height: 40, borderRadius: 5, marginRight: 10, backgroundColor: '#ccc' },
  textContainer: { flex: 1 },
  commonName: { fontSize: 16, fontWeight: 'bold' },
  scientificName: { fontSize: 12, color: 'gray', fontStyle: 'italic' }
});