import React from 'react';
import { View, StyleSheet } from 'react-native';

export const MapView = (props: any) => {
  const region = props.region || props.initialRegion || { latitude: 17.4839, longitude: 78.3762 };
  const lat = region.latitude;
  const lon = region.longitude;
  
  const delta = 0.003;
  const minLon = lon - delta;
  const minLat = lat - delta;
  const maxLon = lon + delta;
  const maxLat = lat + delta;
  const bbox = `${minLon}%2C${minLat}%2C${maxLon}%2C${maxLat}`;
  
  const embedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lon}`;

  return (
    <View style={[styles.container, props.style]}>
      <iframe
        src={embedUrl}
        width="100%"
        height="100%"
        style={{ border: 0, borderRadius: 12 }}
        title="Live Delivery Map"
        allow="geolocation"
      />
      <View style={StyleSheet.absoluteFillObject} pointerEvents="box-none">
        {props.children}
      </View>
    </View>
  );
};

export const Marker = (props: any) => {
  return null;
};

export const Polyline = (props: any) => {
  return null;
};

export const PROVIDER_GOOGLE = 'google';

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#e2e8f0',
    overflow: 'hidden',
    borderRadius: 12,
  }
});

export default MapView;
