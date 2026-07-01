# Mapta

Mapta is a React Native Android prototype for planning drone mapping missions, previewing a flight area on MapLibre, generating waypoint lanes, exporting KMZ/KML mission data, and preparing for a future DJI Mobile SDK bridge.

## Current Features

- Tablet-friendly mission dashboard.
- MapLibre map with survey polygon, generated route, and waypoint overlay.
- Mapping grid generation from altitude, speed, overlap, and route angle.
- KMZ/KML export core.
- Auto-resume mission checkpoint model.
- Android native DJI bridge stub for future SDK integration.

## Requirements

- Node.js `>= 22.11.0`
- Android Studio or Android SDK command-line tools
- Android SDK path configured with `ANDROID_HOME` or `android/local.properties`
- Android emulator or a USB-debuggable Android tablet

## Development

Install dependencies:

```sh
npm install
```

Start Metro:

```sh
npm start -- --port 8081
```

Build Android debug APK:

```sh
cd android
./gradlew assembleDebug
```

Run on a connected emulator/device:

```sh
npm run android
```

## Verification

```sh
npm test -- --runInBand
npx tsc --noEmit
npm run lint
```

## Notes

Mapta can plan missions and export KMZ files without drone SDK support. Direct aircraft control depends on DJI Mobile SDK support for the connected drone and controller.
