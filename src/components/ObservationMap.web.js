import { createElement } from 'react';

export default function ObservationMap({ coordinates, title, style }) {
    const latitudeDelta = 0.01;
    const longitudeDelta = 0.01;
    const minLongitude = Math.max(-180, coordinates.longitude - longitudeDelta);
    const maxLongitude = Math.min(180, coordinates.longitude + longitudeDelta);
    const minLatitude = Math.max(-90, coordinates.latitude - latitudeDelta);
    const maxLatitude = Math.min(90, coordinates.latitude + latitudeDelta);
    const bounds = [minLongitude, minLatitude, maxLongitude, maxLatitude].join(',');
    const marker = `${coordinates.latitude},${coordinates.longitude}`;
    const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bounds}&layer=mapnik&marker=${marker}`;

    return createElement('iframe', {
        title: `${title} location map`,
        src: mapUrl,
        style: {
            width: '100%',
            height: '100%',
            border: 0,
            ...style,
        },
        loading: 'lazy',
        referrerPolicy: 'no-referrer',
    });
}
