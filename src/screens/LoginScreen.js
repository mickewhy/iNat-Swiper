import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFonts } from 'expo-font';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

const latoRegular = require('../../assets/fonts/Lato-Regular.ttf');
const latoBold = require('../../assets/fonts/Lato-Bold.ttf');

export default function LoginScreen({ onLoginSuccess }) {
    const [token, setToken] = useState('');
    const [fontsLoaded, fontError] = useFonts({
        LatoRegular: latoRegular,
        LatoBold: latoBold,
    });

    useEffect(() => {
        if (fontError) {
            console.error('Failed to load Lato font:', fontError);
        }
    }, [fontError]);

    const saveToken = async () => {
        try {
            await AsyncStorage.setItem('iNatToken', token);
            console.log('Token saved! Swapping screens...');

            onLoginSuccess();
        } catch (error) {
            console.error('Failed to save token:', error);
        }
    };

    return (
        <View style={styles.container}>
            <Text style={[styles.title, fontsLoaded && styles.latoRegular]}>
                Welcome Back!
            </Text>
            <View style={styles.inputContainer}>
                <SymbolView
                    name={{ ios: 'key.fill', android: 'key', web: 'key' }}
                    size={18}
                    tintColor="#74ac00"
                />
                <TextInput
                    style={[styles.input, fontsLoaded && styles.latoRegular]}
                    value={token}
                    onChangeText={setToken}
                    placeholder="iNaturalist API Token"
                    placeholderTextColor="#999"
                />
            </View>
            {/* link to API token documentation */}
            <a href="https://www.inaturalist.org/users/api_token" target="_blank" rel="noopener noreferrer">
                <Text style={[styles.link, fontsLoaded && styles.latoRegular]}>
                    Need an API token?
                </Text>
            </a>
            <TouchableOpacity
                style={styles.button}
                onPress={saveToken}
                activeOpacity={0.8}
                accessibilityRole="button"
            >
                <Text style={[styles.buttonText, fontsLoaded && styles.latoRegular]}>
                    Log In
                </Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        padding: 20,
    },
    title: {
        color: '#1a1a1a',
        fontSize: 27,
        textAlign: 'center',
        marginBottom: 20,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 44,
        paddingHorizontal: 12,
        borderWidth: 1,
        borderColor: '#ebebeb',
        backgroundColor: '#f8f8f8',
        borderRadius: 7,
        marginVertical: 10,
    },
    input: {
        paddingHorizontal: 10,
        fontSize: 15,
        // width should fit the entire button
        width: '100%',
    },
    button: {
        paddingVertical: 10,
        borderRadius: 100,
        backgroundColor: '#74ac00',
        marginTop: 40,
    },
    buttonText: {
        color: '#fff',
        fontSize: 20,
        textAlign: 'center',
        fontWeight: '500',
    },
    link: {
        color: '#666',
        textAlign: 'center',
        marginTop: 20,
    },
    latoRegular: {
        fontFamily: 'LatoRegular',
    },
    latoBold: { // Unused
        fontFamily: 'LatoBold',
        fontWeight: '400',
    },
});