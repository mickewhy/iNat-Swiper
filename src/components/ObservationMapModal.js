import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import ObservationMap from './ObservationMap';

export default function ObservationMapModal({
    visible,
    onClose,
    fontsLoaded,
    coordinates,
    title,
}) {
    return (
        <Modal
            visible={visible}
            animationType="slide"
            onRequestClose={onClose}
        >
            <View style={styles.container}>
                <View style={styles.header}>
                    <Text style={styles.title}>Observation location</Text>
                    <TouchableOpacity
                        style={styles.closeButton}
                        onPress={onClose}
                        accessibilityRole="button"
                        accessibilityLabel="Close map"
                    >
                        <Text style={[styles.closeIcon, !fontsLoaded && styles.closeFallback]}>
                            {fontsLoaded ? '\uF00D' : '×'}
                        </Text>
                    </TouchableOpacity>
                </View>
                {coordinates ? (
                    <ObservationMap
                        style={styles.map}
                        coordinates={coordinates}
                        title={title}
                    />
                ) : (
                    <View style={styles.unavailable}>
                        <Text style={styles.unavailableText}>
                            No public location is available for this observation.
                        </Text>
                    </View>
                )}
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    header: {
        minHeight: 60,
        paddingHorizontal: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    title: { color: '#333', fontSize: 18, fontWeight: 'bold' },
    closeButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    closeIcon: { color: '#555', fontFamily: 'FontAwesome', fontSize: 18 },
    closeFallback: { fontFamily: undefined, fontSize: 24 },
    map: { flex: 1 },
    unavailable: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
    unavailableText: { color: '#666', fontSize: 15, textAlign: 'center' },
});
