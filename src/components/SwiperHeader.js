import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function SwiperHeader({ canUndo, fontsLoaded, onOpenFilters, onUndo }) {
    return (
        <View pointerEvents="box-none" style={styles.container}>
            <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Undo"
                style={[styles.undoButton, !canUndo && styles.undoButtonDisabled]}
                disabled={!canUndo}
                onPress={onUndo}
            >
                <Text style={styles.undoButtonIcon}>
                    {fontsLoaded ? '\uF0E2' : '↶'}
                </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.filterButton} onPress={onOpenFilters}>
                <Text style={styles.filterButtonText}>Filters</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        top: 10,
        left: 0,
        right: 0,
        paddingHorizontal: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        zIndex: 10,
        elevation: 10,
    },
    filterButton: {
        backgroundColor: '#74ac00',
        paddingHorizontal: 17,
        paddingVertical: 10,
        borderRadius: 20,
    },
    filterButtonText: { color: 'white', fontWeight: 'bold', fontSize: 14 },
    undoButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#74ac00',
        alignItems: 'center',
        justifyContent: 'center',
    },
    undoButtonDisabled: { opacity: 0.45 },
    undoButtonIcon: { color: '#fff', fontFamily: 'FontAwesome', fontSize: 18 },
});
