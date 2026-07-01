import React, {useMemo, useState} from 'react';
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';

import {buildMissionKmz} from './src/domain/kmzExport';
import {MissionMap} from './src/components/MissionMap';
import {
  computeSpacing,
  defaultMissionSettings,
  defaultPolygon,
  estimateMissionStats,
  generateMappingMission,
} from './src/domain/missionGrid';
import {buildResumePlan} from './src/domain/resumePlanner';
import {DjiBridge} from './src/native/DjiBridge';
import type {DroneCapability, MissionSettings} from './src/domain/types';

type NumericMissionSetting =
  | 'altitudeM'
  | 'speedMps'
  | 'routeAngleDeg'
  | 'frontOverlapPct'
  | 'sideOverlapPct'
  | 'rthAltitudeM'
  | 'gimbalPitchDeg';

function App() {
  const [settings, setSettings] = useState<MissionSettings>(defaultMissionSettings);
  const [capability, setCapability] = useState<DroneCapability | null>(null);

  const waypoints = useMemo(
    () => generateMappingMission(defaultPolygon, settings),
    [settings],
  );
  const stats = useMemo(() => estimateMissionStats(waypoints), [waypoints]);
  const spacing = useMemo(() => computeSpacing(settings), [settings]);
  const exportPreview = useMemo(
    () => buildMissionKmz('Mapta demo mapping mission', waypoints, settings),
    [settings, waypoints],
  );
  const resumePlan = useMemo(
    () =>
      buildResumePlan(
        'demo-mission',
        waypoints,
        waypoints[Math.min(5, Math.max(waypoints.length - 1, 0))]?.coordinate ??
          defaultPolygon[0],
        5,
      ),
    [waypoints],
  );

  async function checkDroneCompatibility() {
    const nextCapability = await DjiBridge.getCapability();
    setCapability(nextCapability);
  }

  function updateSetting(key: NumericMissionSetting, delta: number) {
    setSettings(current => ({
      ...current,
      [key]: Math.max(0, current[key] + delta),
    }));
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" />
        <ScrollView contentContainerStyle={styles.screen}>
        <View style={styles.header}>
          <Text style={styles.appName}>Mapta</Text>
          <Text style={styles.subtitle}>Mapping mission planner for KMZ output</Text>
        </View>

        <View style={styles.statusRow}>
          <Metric label="Waypoints" value={String(stats.waypointCount)} />
          <Metric label="Distance" value={`${Math.round(stats.distanceM)} m`} />
          <Metric
            label="Flight time"
            value={`${stats.estimatedFlightMinutes.toFixed(1)} min`}
          />
          <Metric label="KMZ size" value={`${exportPreview.kmzBytes.length} B`} />
        </View>

        <Section title="Mission Controls">
          <Stepper
            label="Altitude"
            value={`${settings.altitudeM} m`}
            onDecrease={() => updateSetting('altitudeM', -5)}
            onIncrease={() => updateSetting('altitudeM', 5)}
          />
          <Stepper
            label="Speed"
            value={`${settings.speedMps} m/s`}
            onDecrease={() => updateSetting('speedMps', -1)}
            onIncrease={() => updateSetting('speedMps', 1)}
          />
          <Stepper
            label="Route angle"
            value={`${settings.routeAngleDeg} deg`}
            onDecrease={() => updateSetting('routeAngleDeg', -5)}
            onIncrease={() => updateSetting('routeAngleDeg', 5)}
          />
          <Stepper
            label="Front overlap"
            value={`${settings.frontOverlapPct}%`}
            onDecrease={() => updateSetting('frontOverlapPct', -5)}
            onIncrease={() => updateSetting('frontOverlapPct', 5)}
          />
          <Stepper
            label="Side overlap"
            value={`${settings.sideOverlapPct}%`}
            onDecrease={() => updateSetting('sideOverlapPct', -5)}
            onIncrease={() => updateSetting('sideOverlapPct', 5)}
          />
          <View style={styles.spacingRow}>
            <Text style={styles.detailText}>
              Line spacing {spacing.lineSpacingM.toFixed(1)} m
            </Text>
            <Text style={styles.detailText}>
              Trigger spacing {spacing.triggerSpacingM.toFixed(1)} m
            </Text>
          </View>
        </Section>

        <Section title="Flight Area">
          <MissionMap polygon={defaultPolygon} waypoints={waypoints} />
        </Section>

        <Section title="KMZ Export">
          <Text style={styles.bodyText}>
            The export core creates a valid KMZ archive with a doc.kml flight path
            and waypoint placemarks. Android file sharing is the next native step.
          </Text>
          <View style={styles.codePanel}>
            <Text style={styles.codeText} numberOfLines={7}>
              {exportPreview.kml}
            </Text>
          </View>
        </Section>

        <Section title="DJI Compatibility">
          <Pressable style={styles.primaryButton} onPress={checkDroneCompatibility}>
            <Text style={styles.primaryButtonText}>Check RC-N3 / aircraft bridge</Text>
          </Pressable>
          <Text style={styles.bodyText}>
            {capability
              ? `${capability.controller} | ${capability.aircraft} | SDK ${capability.sdkControl} | Mission ${capability.missionUpload}`
              : 'Native DJI bridge is not installed yet. Planner and KMZ export are available now.'}
          </Text>
        </Section>

        <Section title="Auto Resume Model">
          <Text style={styles.bodyText}>
            Resume target:{' '}
            {resumePlan.resumeFrom
              ? `waypoint ${resumePlan.resumeFrom.sequence}`
              : 'mission complete'}
          </Text>
          <Text style={styles.detailText}>
            After RTH or signal loss, the native bridge should persist the last
            completed waypoint, reconnect, verify battery/GPS/RTH altitude, then
            resume from the next safe waypoint after pilot confirmation.
          </Text>
        </Section>
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function Section({title, children}: {title: string; children: React.ReactNode}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Metric({label, value}: {label: string; value: string}) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function Stepper({
  label,
  value,
  onDecrease,
  onIncrease,
}: {
  label: string;
  value: string;
  onDecrease: () => void;
  onIncrease: () => void;
}) {
  return (
    <View style={styles.stepper}>
      <View>
        <Text style={styles.stepperLabel}>{label}</Text>
        <Text style={styles.stepperValue}>{value}</Text>
      </View>
      <View style={styles.stepperButtons}>
        <Pressable style={styles.iconButton} onPress={onDecrease}>
          <Text style={styles.iconButtonText}>-</Text>
        </Pressable>
        <Pressable style={styles.iconButton} onPress={onIncrease}>
          <Text style={styles.iconButtonText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#101418',
  },
  screen: {
    padding: 20,
    gap: 14,
  },
  header: {
    gap: 4,
  },
  appName: {
    color: '#f6f8f9',
    fontSize: 34,
    fontWeight: '800',
  },
  subtitle: {
    color: '#aeb8bf',
    fontSize: 15,
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  metric: {
    minWidth: 132,
    flexGrow: 1,
    borderRadius: 8,
    backgroundColor: '#1c252b',
    borderColor: '#2d3942',
    borderWidth: 1,
    padding: 14,
  },
  metricValue: {
    color: '#ffffff',
    fontSize: 19,
    fontWeight: '800',
  },
  metricLabel: {
    color: '#9aa8b0',
    fontSize: 12,
    marginTop: 4,
    textTransform: 'uppercase',
  },
  section: {
    borderRadius: 8,
    backgroundColor: '#151b20',
    borderColor: '#26323a',
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  sectionTitle: {
    color: '#f6f8f9',
    fontSize: 18,
    fontWeight: '800',
  },
  stepper: {
    alignItems: 'center',
    borderBottomColor: '#26323a',
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 58,
  },
  stepperLabel: {
    color: '#aeb8bf',
    fontSize: 13,
  },
  stepperValue: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '700',
    marginTop: 3,
  },
  stepperButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  iconButton: {
    alignItems: 'center',
    backgroundColor: '#26323a',
    borderRadius: 8,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  iconButtonText: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '800',
  },
  spacingRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  detailText: {
    color: '#b9c4cb',
    fontSize: 13,
    lineHeight: 19,
  },
  bodyText: {
    color: '#d5dde1',
    fontSize: 14,
    lineHeight: 21,
  },
  codePanel: {
    backgroundColor: '#0b0f12',
    borderRadius: 8,
    padding: 12,
  },
  codeText: {
    color: '#9fd0b4',
    fontFamily: 'monospace',
    fontSize: 11,
    lineHeight: 16,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#df6c2d',
    borderRadius: 8,
    minHeight: 46,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
});

export default App;
