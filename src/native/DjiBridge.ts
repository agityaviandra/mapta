import {NativeModules} from 'react-native';

import type {DroneCapability, ResumeCheckpoint, Waypoint} from '../domain/types';

type DjiBridgeModule = {
  getCapability(): Promise<DroneCapability>;
  uploadMission(waypoints: Waypoint[]): Promise<{missionId: string}>;
  startMission(missionId: string): Promise<void>;
  pauseMission(): Promise<ResumeCheckpoint>;
  resumeMission(checkpoint: ResumeCheckpoint): Promise<void>;
};

const fallback: DjiBridgeModule = {
  async getCapability() {
    return {
      controller: 'RC-N3',
      aircraft: 'No aircraft connected',
      sdkControl: 'unknown',
      missionUpload: 'unknown',
      notes: 'Native DJI Mobile SDK bridge has not been installed yet.',
    };
  },
  async uploadMission() {
    throw new Error('DJI bridge unavailable. Add the native Android SDK module first.');
  },
  async startMission() {
    throw new Error('DJI bridge unavailable. Add the native Android SDK module first.');
  },
  async pauseMission() {
    throw new Error('DJI bridge unavailable. Add the native Android SDK module first.');
  },
  async resumeMission() {
    throw new Error('DJI bridge unavailable. Add the native Android SDK module first.');
  },
};

export const DjiBridge: DjiBridgeModule =
  NativeModules.MaptaDjiBridge ?? fallback;
