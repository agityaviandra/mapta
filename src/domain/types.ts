export type GeoPoint = {
  latitude: number;
  longitude: number;
};

export type MissionSettings = {
  altitudeM: number;
  speedMps: number;
  routeAngleDeg: number;
  frontOverlapPct: number;
  sideOverlapPct: number;
  rthAltitudeM: number;
  gimbalPitchDeg: number;
  camera: CameraProfile;
};

export type CameraProfile = {
  name: string;
  sensorWidthMm: number;
  sensorHeightMm: number;
  focalLengthMm: number;
  imageWidthPx: number;
  imageHeightPx: number;
};

export type Waypoint = {
  id: string;
  sequence: number;
  coordinate: GeoPoint;
  altitudeM: number;
  speedMps: number;
  headingDeg: number;
  gimbalPitchDeg: number;
  action: 'start_capture' | 'capture' | 'stop_capture';
};

export type ResumeCheckpoint = {
  missionId: string;
  lastCompletedWaypoint: number;
  lastKnownCoordinate: GeoPoint;
  interruption:
    | 'signal_loss'
    | 'rth'
    | 'low_battery'
    | 'manual_pause'
    | 'unknown';
  recordedAtIso: string;
};

export type DroneCapability = {
  controller: string;
  aircraft: string;
  sdkControl: 'supported' | 'not_supported' | 'unknown';
  missionUpload: 'available' | 'unavailable' | 'unknown';
  notes: string;
};
