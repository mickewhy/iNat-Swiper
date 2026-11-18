import MapView, { Marker } from 'react-native-maps';

export default function ObservationMap({ coordinates, title, style }) {
    return (
        <MapView
            style={style}
            initialRegion={{
                ...coordinates,
                latitudeDelta: 0.01,
                longitudeDelta: 0.01,
            }}
        >
            <Marker coordinate={coordinates} title={title} />
        </MapView>
    );
}
