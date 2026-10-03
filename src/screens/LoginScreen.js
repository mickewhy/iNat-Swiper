import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Button, StyleSheet, Text, TextInput, View } from 'react-native';

export default function LoginScreen({ onLoginSuccess }) {
    const [token, setToken] = useState('');
    const router = useRouter();

    const saveToken = async () => {
        try {
            await AsyncStorage.setItem('iNatToken', token);
            console.log("Token saved! Swapping screens...");

            // Trigger the state change in index.tsx
            onLoginSuccess();
        } catch (e) {
            console.error("Failed to save token:", e);
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Welcome to inat-swiper</Text>
            <Text>Paste your iNaturalist API token below:</Text>
            <TextInput
                style={styles.input}
                value={token}
                onChangeText={setToken}
                placeholder="jwt token..."
            />
            <Button title="Login" onPress={saveToken} />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, justifyContent: 'center', padding: 20 },
    title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
    input: { borderWidth: 1, padding: 10, marginVertical: 10, borderRadius: 5 }
});