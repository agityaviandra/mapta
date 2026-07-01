import type {GeoPoint, MissionSettings, Waypoint} from './types';

type XYPoint = {
  x: number;
  y: number;
};

const EARTH_RADIUS_M = 6378137;

export const defaultPolygon: GeoPoint[] = [
  {latitude: -6.193895, longitude: 106.821845},
  {latitude: -6.193895, longitude: 106.825149},
  {latitude: -6.196436, longitude: 106.825149},
  {latitude: -6.196436, longitude: 106.821845},
];

export const defaultMissionSettings: MissionSettings = {
  altitudeM: 80,
  speedMps: 5,
  routeAngleDeg: 25,
  frontOverlapPct: 75,
  sideOverlapPct: 70,
  rthAltitudeM: 100,
  gimbalPitchDeg: -90,
  camera: {
    name: 'Generic 1/1.3 inch wide camera',
    sensorWidthMm: 9.6,
    sensorHeightMm: 7.2,
    focalLengthMm: 6.7,
    imageWidthPx: 8064,
    imageHeightPx: 6048,
  },
};

export function generateMappingMission(
  polygon: GeoPoint[],
  settings: MissionSettings,
): Waypoint[] {
  if (polygon.length < 3) {
    return [];
  }

  const origin = centroid(polygon);
  const projected = polygon.map(point => project(point, origin));
  const angleRad = degreesToRadians(settings.routeAngleDeg);
  const rotated = projected.map(point => rotate(point, -angleRad));
  const bounds = rotated.reduce(
    (acc, point) => ({
      minX: Math.min(acc.minX, point.x),
      maxX: Math.max(acc.maxX, point.x),
      minY: Math.min(acc.minY, point.y),
      maxY: Math.max(acc.maxY, point.y),
    }),
    {minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity},
  );

  const {lineSpacingM, triggerSpacingM} = computeSpacing(settings);
  const waypoints: Waypoint[] = [];
  let sequence = 1;
  let reverse = false;

  for (
    let x = bounds.minX;
    x <= bounds.maxX + lineSpacingM * 0.5;
    x += lineSpacingM
  ) {
    const crossings = verticalLineCrossings(rotated, x);
    for (let i = 0; i < crossings.length - 1; i += 2) {
      const startY = crossings[i];
      const endY = crossings[i + 1];
      const pointsOnLine = sampleLine(x, startY, endY, triggerSpacingM);
      const ordered = reverse ? pointsOnLine.reverse() : pointsOnLine;

      for (const rotatedPoint of ordered) {
        const unrotated = rotate(rotatedPoint, angleRad);
        const coordinate = unproject(unrotated, origin);
        waypoints.push({
          id: `wp-${sequence}`,
          sequence,
          coordinate,
          altitudeM: settings.altitudeM,
          speedMps: settings.speedMps,
          headingDeg: normalizeHeading(settings.routeAngleDeg + (reverse ? 180 : 0)),
          gimbalPitchDeg: settings.gimbalPitchDeg,
          action: sequence === 1 ? 'start_capture' : 'capture',
        });
        sequence += 1;
      }
      reverse = !reverse;
    }
  }

  if (waypoints.length > 1) {
    waypoints[waypoints.length - 1] = {
      ...waypoints[waypoints.length - 1],
      action: 'stop_capture',
    };
  }

  return waypoints;
}

export function estimateMissionStats(waypoints: Waypoint[]) {
  const distanceM = waypoints.reduce((total, waypoint, index) => {
    if (index === 0) {
      return total;
    }
    return total + distanceBetween(waypoints[index - 1].coordinate, waypoint.coordinate);
  }, 0);
  const averageSpeedMps =
    waypoints.reduce((sum, waypoint) => sum + waypoint.speedMps, 0) /
    Math.max(waypoints.length, 1);

  return {
    waypointCount: waypoints.length,
    distanceM,
    estimatedFlightMinutes: distanceM / Math.max(averageSpeedMps, 0.1) / 60,
  };
}

export function computeSpacing(settings: MissionSettings) {
  const footprintWidthM =
    (settings.altitudeM * settings.camera.sensorWidthMm) /
    settings.camera.focalLengthMm;
  const footprintHeightM =
    (settings.altitudeM * settings.camera.sensorHeightMm) /
    settings.camera.focalLengthMm;

  return {
    footprintWidthM,
    footprintHeightM,
    lineSpacingM: Math.max(5, footprintWidthM * (1 - settings.sideOverlapPct / 100)),
    triggerSpacingM: Math.max(
      5,
      footprintHeightM * (1 - settings.frontOverlapPct / 100),
    ),
  };
}

function sampleLine(x: number, startY: number, endY: number, spacingM: number): XYPoint[] {
  const points: XYPoint[] = [];
  const minY = Math.min(startY, endY);
  const maxY = Math.max(startY, endY);

  for (let y = minY; y <= maxY; y += spacingM) {
    points.push({x, y});
  }

  if (points.length === 0 || points[points.length - 1].y < maxY) {
    points.push({x, y: maxY});
  }

  return points;
}

function verticalLineCrossings(points: XYPoint[], x: number): number[] {
  const crossings: number[] = [];

  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const minX = Math.min(a.x, b.x);
    const maxX = Math.max(a.x, b.x);

    if (x < minX || x > maxX || a.x === b.x) {
      continue;
    }

    const ratio = (x - a.x) / (b.x - a.x);
    if (ratio >= 0 && ratio <= 1) {
      crossings.push(a.y + ratio * (b.y - a.y));
    }
  }

  return crossings.sort((a, b) => a - b);
}

function project(point: GeoPoint, origin: GeoPoint): XYPoint {
  const latitudeRad = degreesToRadians(origin.latitude);
  return {
    x:
      degreesToRadians(point.longitude - origin.longitude) *
      EARTH_RADIUS_M *
      Math.cos(latitudeRad),
    y: degreesToRadians(point.latitude - origin.latitude) * EARTH_RADIUS_M,
  };
}

function unproject(point: XYPoint, origin: GeoPoint): GeoPoint {
  const latitudeRad = degreesToRadians(origin.latitude);
  return {
    latitude: origin.latitude + radiansToDegrees(point.y / EARTH_RADIUS_M),
    longitude:
      origin.longitude +
      radiansToDegrees(point.x / (EARTH_RADIUS_M * Math.cos(latitudeRad))),
  };
}

function rotate(point: XYPoint, angleRad: number): XYPoint {
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  return {
    x: point.x * cos - point.y * sin,
    y: point.x * sin + point.y * cos,
  };
}

function centroid(points: GeoPoint[]): GeoPoint {
  const total = points.reduce(
    (acc, point) => ({
      latitude: acc.latitude + point.latitude,
      longitude: acc.longitude + point.longitude,
    }),
    {latitude: 0, longitude: 0},
  );

  return {
    latitude: total.latitude / points.length,
    longitude: total.longitude / points.length,
  };
}

function distanceBetween(a: GeoPoint, b: GeoPoint) {
  const dLat = degreesToRadians(b.latitude - a.latitude);
  const dLon = degreesToRadians(b.longitude - a.longitude);
  const lat1 = degreesToRadians(a.latitude);
  const lat2 = degreesToRadians(b.latitude);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function degreesToRadians(degrees: number) {
  return (degrees * Math.PI) / 180;
}

function radiansToDegrees(radians: number) {
  return (radians * 180) / Math.PI;
}

function normalizeHeading(degrees: number) {
  return ((degrees % 360) + 360) % 360;
}
