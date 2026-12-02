import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useCallback, useState } from 'react';

export default function useObservationAudio({ setMediaIndices }) {
    const audioPlayer = useAudioPlayer(null);
    const audioPlayerStatus = useAudioPlayerStatus(audioPlayer);
    const [activeSound, setActiveSound] = useState(null);

    const handleSoundPress = useCallback((observationId, sound, soundIndex) => {
        const key = `${observationId}:${sound.id ?? soundIndex}`;
        if (activeSound?.key === key) {
            if (audioPlayerStatus.playing) {
                audioPlayer.pause();
            } else {
                if (
                    audioPlayerStatus.duration > 0
                    && audioPlayerStatus.currentTime >= audioPlayerStatus.duration
                ) {
                    audioPlayer.seekTo(0);
                }
                audioPlayer.play();
            }
            return;
        }

        audioPlayer.replace({ uri: sound.file_url });
        setActiveSound({ key, observationId, mediaIndex: soundIndex });
        audioPlayer.play();
    }, [activeSound, audioPlayer, audioPlayerStatus.currentTime, audioPlayerStatus.duration, audioPlayerStatus.playing]);

    const handleMediaIndexChange = useCallback((observationId, mediaIndex) => {
        if (activeSound?.observationId === observationId) {
            audioPlayer.pause();
            setActiveSound(null);
        }
        setMediaIndices((current) => ({ ...current, [observationId]: mediaIndex }));
    }, [activeSound, audioPlayer, setMediaIndices]);

    const stopSoundPlayback = useCallback(() => {
        audioPlayer.pause();
        setActiveSound(null);
    }, [audioPlayer]);

    return {
        activeSound,
        audioPlayerStatus,
        handleSoundPress,
        handleMediaIndexChange,
        stopSoundPlayback,
    };
}
