import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

export default function SwipeFeedbackOverlay({ direction, progress, fontsLoaded }) {
    const leftOpacity = useAnimatedStyle(() => ({
        opacity: direction.value === -1 ? Math.min(0.25 + progress.value * 2, 0.85) : 0,
    }));
    const rightOpacity = useAnimatedStyle(() => ({
        opacity: direction.value === 1 ? Math.min(0.25 + progress.value * 2, 0.85) : 0,
    }));

    return (
        <View pointerEvents="none" style={styles.overlay}>
            <Animated.View style={[styles.side, styles.left, leftOpacity]}>
                <LinearGradient
                    colors={['rgba(55, 55, 55, 0.5)', 'rgba(55, 55, 55, 0)']}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={[styles.gradient, styles.left]}
                />
                <View style={[styles.label, styles.labelLeft]}>
                    <Text style={[
                        styles.icon,
                        fontsLoaded ? styles.fontAwesome : styles.iconFallback,
                    ]}>
                        {fontsLoaded ? '\uF06E' : '◉'}
                    </Text>
                    <Text style={styles.text}>Mark as reviewed</Text>
                </View>
            </Animated.View>
            <Animated.View style={[styles.side, styles.right, rightOpacity]}>
                <LinearGradient
                    colors={['rgba(116, 172, 0, 0)', 'rgba(116, 172, 0, 0.5)']}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={[styles.gradient, styles.right]}
                />
                <View style={[styles.label, styles.labelRight]}>
                    <Text style={[
                        styles.icon,
                        fontsLoaded ? styles.inatIcon : styles.iconFallback,
                    ]}>
                        {fontsLoaded ? '\uE008' : 'ID'}
                    </Text>
                    <Text style={styles.text}>Suggest an identification</Text>
                </View>
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    overlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 48,
        zIndex: 100,
        elevation: 100,
    },
    side: { position: 'absolute', top: 0, bottom: 0, width: '50%' },
    left: { left: 0 },
    right: { right: 0 },
    gradient: { position: 'absolute', top: 0, bottom: 0, width: '70%' },
    label: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
    },
    labelLeft: { left: 16, right: 0, justifyContent: 'flex-start' },
    labelRight: { left: 0, right: 16, justifyContent: 'flex-end' },
    icon: { color: '#fff', fontSize: 13 },
    fontAwesome: { fontFamily: 'FontAwesome' },
    inatIcon: { fontFamily: 'INatIcons' },
    iconFallback: { fontFamily: undefined, fontSize: 13, fontWeight: '700' },
    text: {
        flexShrink: 1,
        color: '#fff',
        fontSize: 12,
        fontWeight: '700',
        textShadowColor: 'rgba(0, 0, 0, 0.4)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 2,
    },
});
