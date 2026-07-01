# Mapta Project Plan

Mapta is a React Native Android app for mapping-flight planning, KMZ export, and future DJI Mobile SDK flight execution through a native Android bridge.

## Phase 1 - Planner Prototype

- React Native Android app scaffold.
- Tablet-first mission dashboard.
- Mapping grid generator from polygon, altitude, overlap, speed, and route angle.
- KML/KMZ mission export core.
- Resume-flight data model.
- DJI bridge interface with a safe fallback when no native SDK module exists.

## Phase 2 - Android Device Build

- Add Android file saving and sharing for `.kmz`.
- Add a real map view with polygon editing.
- Add mission library storage.
- Build debug APK for Samsung Galaxy Tab A11.

## Phase 3 - DJI Bridge Feasibility

- Add DJI Mobile SDK V5 to native Android.
- Register DJI app key.
- Detect RC-N3 and connected aircraft.
- Display aircraft capability status.
- Test telemetry and simulator connection before any real flight.

## Phase 4 - Mission Execution

- Upload supported waypoint missions.
- Start, pause, stop, and monitor mission progress.
- Persist waypoint checkpoints after each successful capture.
- Resume from the next safe waypoint after RTH, signal loss, battery swap, or manual pause.

## Compatibility Notes

The app can always plan and export KMZ files. Direct aircraft control depends on DJI Mobile SDK support for the connected aircraft and controller.
