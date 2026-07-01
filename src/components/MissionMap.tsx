import React, {useMemo} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {
  Camera,
  GeoJSONSource,
  Layer,
  Map,
} from '@maplibre/maplibre-react-native';
import type {FeatureCollection, LineString, Point, Polygon} from 'geojson';

import type {GeoPoint, Waypoint} from '../domain/types';

const DEMO_STYLE_URL = 'https://demotiles.maplibre.org/style.json';

type MissionMapProps = {
  polygon: GeoPoint[];
  waypoints: Waypoint[];
};

export function MissionMap({polygon, waypoints}: MissionMapProps) {
  const center = useMemo(() => getCenter(polygon), [polygon]);
  const polygonFeature = useMemo(() => buildPolygonFeature(polygon), [polygon]);
  const routeFeature = useMemo(() => buildRouteFeature(waypoints), [waypoints]);
  const waypointFeatures = useMemo(
    () => buildWaypointFeatures(waypoints),
    [waypoints],
  );

  return (
    <View style={styles.container}>
      <Map
        style={styles.map}
        mapStyle={DEMO_STYLE_URL}
        compass
        scaleBar
        logo={false}
        attribution={false}
        androidView="surface">
        <Camera
          initialViewState={{
            center: [center.longitude, center.latitude],
            zoom: 15,
          }}
        />

        <GeoJSONSource id="survey-area-source" data={polygonFeature}>
          <Layer
            id="survey-area-fill"
            type="fill"
            paint={{
              'fill-color': '#2f80ed',
              'fill-opacity': 0.18,
            }}
          />
          <Layer
            id="survey-area-outline"
            type="line"
            paint={{
              'line-color': '#7dd3fc',
              'line-width': 2,
            }}
          />
        </GeoJSONSource>

        <GeoJSONSource id="route-source" data={routeFeature}>
          <Layer
            id="route-line"
            type="line"
            paint={{
              'line-color': '#f59e0b',
              'line-width': 3,
              'line-opacity': 0.9,
            }}
          />
        </GeoJSONSource>

        <GeoJSONSource id="waypoints-source" data={waypointFeatures}>
          <Layer
            id="waypoint-dots"
            type="circle"
            paint={{
              'circle-color': '#ffffff',
              'circle-radius': 4,
              'circle-stroke-color': '#111827',
              'circle-stroke-width': 1.5,
            }}
          />
        </GeoJSONSource>
      </Map>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>Live MapLibre map</Text>
      </View>
    </View>
  );
}

function buildPolygonFeature(
  polygon: GeoPoint[],
): FeatureCollection<Polygon, {name: string}> {
  const ring = polygon.map(toLngLat);
  const first = ring[0];
  const last = ring[ring.length - 1];

  if (first && last && (first[0] !== last[0] || first[1] !== last[1])) {
    ring.push(first);
  }

  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {name: 'Survey area'},
        geometry: {
          type: 'Polygon',
          coordinates: [ring],
        },
      },
    ],
  };
}

function buildRouteFeature(
  waypoints: Waypoint[],
): FeatureCollection<LineString, {name: string}> {
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {name: 'Mapping route'},
        geometry: {
          type: 'LineString',
          coordinates: waypoints.map(waypoint => toLngLat(waypoint.coordinate)),
        },
      },
    ],
  };
}

function buildWaypointFeatures(
  waypoints: Waypoint[],
): FeatureCollection<Point, {sequence: number}> {
  return {
    type: 'FeatureCollection',
    features: waypoints.map(waypoint => ({
      type: 'Feature',
      properties: {sequence: waypoint.sequence},
      geometry: {
        type: 'Point',
        coordinates: toLngLat(waypoint.coordinate),
      },
    })),
  };
}

function getCenter(points: GeoPoint[]) {
  const total = points.reduce(
    (acc, point) => ({
      latitude: acc.latitude + point.latitude,
      longitude: acc.longitude + point.longitude,
    }),
    {latitude: 0, longitude: 0},
  );

  return {
    latitude: total.latitude / Math.max(points.length, 1),
    longitude: total.longitude / Math.max(points.length, 1),
  };
}

function toLngLat(point: GeoPoint): [number, number] {
  return [point.longitude, point.latitude];
}

const styles = StyleSheet.create({
  container: {
    aspectRatio: 1.65,
    borderColor: '#2b6f70',
    borderRadius: 8,
    borderWidth: 1,
    overflow: 'hidden',
  },
  map: {
    flex: 1,
  },
  badge: {
    backgroundColor: 'rgba(15, 23, 42, 0.82)',
    borderRadius: 8,
    left: 12,
    paddingHorizontal: 10,
    paddingVertical: 7,
    position: 'absolute',
    top: 12,
  },
  badgeText: {
    color: '#f8fafc',
    fontSize: 12,
    fontWeight: '800',
  },
});
