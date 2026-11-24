import axios from 'axios';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Image, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

export default function TaxonSearch({ onSelectTaxon, onFocus, compact = false }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);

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
    setQuery(taxon.preferred_common_name || taxon.name);
    setResults([]);
    setLoading(false);
    setSelected(taxon);
    onSelectTaxon(taxon);
  };

  return (
    <View style={[styles.container, compact && styles.compactContainer]}>
      <TextInput
        style={styles.input}
        placeholder="Species name..."
        value={query}
        onFocus={onFocus}
        onChangeText={(text) => {
          setQuery(text);
          setResults([]);
          setLoading(false);
          setSelected(null); // Reset selection if they keep typing
          onSelectTaxon(null);
        }}
      />

      {loading && <ActivityIndicator size="small" color="#000" style={{ marginTop: 5 }} />}

      {/* Dropdown list */}
      {!selected && results.length > 0 && (
        <View style={styles.resultsContainer}>
          <FlatList
            data={results}
            keyExtractor={(item) => item.id.toString()}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.resultItem} onPress={() => handleSelect(item)}>
                {item.default_photo ? (
                  <Image source={{ uri: item.default_photo.square_url }} style={styles.thumbnail} />
                ) : (
                  <View style={styles.noThumbnail} />
                )}
                <View style={styles.textContainer}>
                  <Text style={styles.commonName}>
                    {item.preferred_common_name || "Unknown Common Name"}
                  </Text>
                  <Text style={styles.scientificName}>
                    {item.name} ({item.rank})
                  </Text>
                </View>
              </TouchableOpacity>
            )}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { zIndex: 10, width: '100%', marginBottom: 15 },
  compactContainer: { marginBottom: 0 },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#f9f9f9',
    color: '#888'
  },
  resultsContainer: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 8,
    marginTop: 5,
    maxHeight: 200, // Prevent list from taking over the whole screen
  },
  resultItem: { flexDirection: 'row', padding: 10, borderBottomWidth: 1, borderBottomColor: '#eee', alignItems: 'center' },
  thumbnail: { width: 40, height: 40, borderRadius: 5, marginRight: 10 },
  noThumbnail: { width: 40, height: 40, borderRadius: 5, marginRight: 10, backgroundColor: '#ccc' },
  textContainer: { flex: 1 },
  commonName: { fontSize: 16, fontWeight: 'bold' },
  scientificName: { fontSize: 12, color: 'gray', fontStyle: 'italic' }
});