import type {GeoPoint, ResumeCheckpoint, Waypoint} from './types';

export function buildResumePlan(
  missionId: string,
  waypoints: Waypoint[],
  currentPosition: GeoPoint,
  lastCompletedWaypoint: number,
): {
  checkpoint: ResumeCheckpoint;
  resumeFrom: Waypoint | null;
  remainingWaypoints: Waypoint[];
} {
  const resumeIndex = Math.max(0, lastCompletedWaypoint);
  const remainingWaypoints = waypoints.slice(resumeIndex);

  return {
    checkpoint: {
      missionId,
      lastCompletedWaypoint,
      lastKnownCoordinate: currentPosition,
      interruption: 'unknown',
      recordedAtIso: new Date().toISOString(),
    },
    resumeFrom: remainingWaypoints[0] ?? null,
    remainingWaypoints,
  };
}
