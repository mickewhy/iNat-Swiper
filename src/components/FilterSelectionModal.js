import { Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function FilterSelectionModal({
    visible,
    title,
    options,
    fontsLoaded,
    onClose,
    onSelect,
    onClear,
}) {
    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent
        >
            <View style={styles.overlay}>
                <Pressable
                    style={styles.backdrop}
                    onPress={onClose}
                    accessibilityRole="button"
                    accessibilityLabel="Close options"
                />
                <View style={styles.content}>
                    <View style={styles.header}>
                        <Text style={styles.title}>{title}</Text>
                        <TouchableOpacity
                            style={styles.closeButton}
                            onPress={onClose}
                            accessibilityRole="button"
                            accessibilityLabel="Close options"
                        >
                            <Text style={[
                                styles.closeIcon,
                                !fontsLoaded && styles.closeIconFallback,
                            ]}>
                                {fontsLoaded ? '\uF00D' : '×'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                    <TouchableOpacity style={styles.option} onPress={onClear}>
                        <Text style={styles.clearText}>None (Default)</Text>
                    </TouchableOpacity>
                    <ScrollView style={styles.options}>
                        {options.map((option) => (
                            <TouchableOpacity
                                key={option.value}
                                style={styles.option}
                                onPress={() => onSelect(option)}
                            >
                                <Text style={styles.optionText}>{option.label}</Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
    backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
    content: {
        backgroundColor: 'white',
        padding: 20,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        maxHeight: '60%',
    },
    header: {
        position: 'relative',
        minHeight: 40,
        justifyContent: 'center',
        marginBottom: 15,
    },
    title: { paddingHorizontal: 40, fontSize: 18, fontWeight: 'bold', textAlign: 'center' },
    closeButton: {
        position: 'absolute',
        top: 0,
        right: 0,
        width: 40,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    closeIcon: { color: '#555', fontFamily: 'FontAwesome', fontSize: 18 },
    closeIconFallback: { fontFamily: undefined, fontSize: 24 },
    option: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#eee' },
    optionText: { fontSize: 16, color: '#333' },
    clearText: { fontSize: 16, color: '#888', fontStyle: 'italic' },
    options: { maxHeight: 300 },
});
