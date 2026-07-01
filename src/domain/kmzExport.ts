/* eslint-disable no-bitwise */
import type {MissionSettings, Waypoint} from './types';

export type KmzExport = {
  fileName: string;
  kml: string;
  kmzBytes: Uint8Array;
};

export function buildMissionKmz(
  missionName: string,
  waypoints: Waypoint[],
  settings: MissionSettings,
): KmzExport {
  const safeName = missionName.replace(/[^a-z0-9-_]+/gi, '-').toLowerCase();
  const kml = buildMissionKml(missionName, waypoints, settings);

  return {
    fileName: `${safeName || 'mapta-mission'}.kmz`,
    kml,
    kmzBytes: createStoreZip('doc.kml', utf8Bytes(kml)),
  };
}

export function buildMissionKml(
  missionName: string,
  waypoints: Waypoint[],
  settings: MissionSettings,
) {
  const lineCoordinates = waypoints
    .map(
      waypoint =>
        `${waypoint.coordinate.longitude.toFixed(8)},${waypoint.coordinate.latitude.toFixed(
          8,
        )},${waypoint.altitudeM.toFixed(1)}`,
    )
    .join(' ');

  const waypointFolders = waypoints
    .map(
      waypoint => `
    <Placemark>
      <name>${escapeXml(String(waypoint.sequence).padStart(3, '0'))}</name>
      <ExtendedData>
        <Data name="speedMps"><value>${waypoint.speedMps}</value></Data>
        <Data name="headingDeg"><value>${waypoint.headingDeg}</value></Data>
        <Data name="gimbalPitchDeg"><value>${waypoint.gimbalPitchDeg}</value></Data>
        <Data name="action"><value>${waypoint.action}</value></Data>
      </ExtendedData>
      <Point>
        <altitudeMode>relativeToGround</altitudeMode>
        <coordinates>${waypoint.coordinate.longitude.toFixed(8)},${waypoint.coordinate.latitude.toFixed(
        8,
      )},${waypoint.altitudeM.toFixed(1)}</coordinates>
      </Point>
    </Placemark>`,
    )
    .join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>${escapeXml(missionName)}</name>
    <description>Mapta mapping mission. RTH ${settings.rthAltitudeM}m, altitude ${settings.altitudeM}m, route angle ${settings.routeAngleDeg}deg.</description>
    <Style id="flightLine">
      <LineStyle>
        <color>ff2d6cdf</color>
        <width>3</width>
      </LineStyle>
    </Style>
    <Placemark>
      <name>Flight path</name>
      <styleUrl>#flightLine</styleUrl>
      <LineString>
        <tessellate>1</tessellate>
        <altitudeMode>relativeToGround</altitudeMode>
        <coordinates>${lineCoordinates}</coordinates>
      </LineString>
    </Placemark>${waypointFolders}
  </Document>
</kml>`;
}

function createStoreZip(fileName: string, fileData: Uint8Array) {
  const nameData = utf8Bytes(fileName);
  const crc = crc32(fileData);
  const localHeader = new Uint8Array(30 + nameData.length);
  const centralHeader = new Uint8Array(46 + nameData.length);
  const endRecord = new Uint8Array(22);

  writeU32(localHeader, 0, 0x04034b50);
  writeU16(localHeader, 4, 20);
  writeU16(localHeader, 6, 0);
  writeU16(localHeader, 8, 0);
  writeU16(localHeader, 10, 0);
  writeU16(localHeader, 12, 0);
  writeU32(localHeader, 14, crc);
  writeU32(localHeader, 18, fileData.length);
  writeU32(localHeader, 22, fileData.length);
  writeU16(localHeader, 26, nameData.length);
  writeU16(localHeader, 28, 0);
  localHeader.set(nameData, 30);

  const centralOffset = localHeader.length + fileData.length;
  writeU32(centralHeader, 0, 0x02014b50);
  writeU16(centralHeader, 4, 20);
  writeU16(centralHeader, 6, 20);
  writeU16(centralHeader, 8, 0);
  writeU16(centralHeader, 10, 0);
  writeU16(centralHeader, 12, 0);
  writeU16(centralHeader, 14, 0);
  writeU32(centralHeader, 16, crc);
  writeU32(centralHeader, 20, fileData.length);
  writeU32(centralHeader, 24, fileData.length);
  writeU16(centralHeader, 28, nameData.length);
  writeU16(centralHeader, 30, 0);
  writeU16(centralHeader, 32, 0);
  writeU16(centralHeader, 34, 0);
  writeU16(centralHeader, 36, 0);
  writeU32(centralHeader, 38, 0);
  writeU32(centralHeader, 42, 0);
  centralHeader.set(nameData, 46);

  const endOffset = centralOffset + centralHeader.length;
  writeU32(endRecord, 0, 0x06054b50);
  writeU16(endRecord, 8, 1);
  writeU16(endRecord, 10, 1);
  writeU32(endRecord, 12, centralHeader.length);
  writeU32(endRecord, 16, centralOffset);
  writeU16(endRecord, 20, 0);

  const zip = new Uint8Array(endOffset + endRecord.length);
  zip.set(localHeader, 0);
  zip.set(fileData, localHeader.length);
  zip.set(centralHeader, centralOffset);
  zip.set(endRecord, endOffset);
  return zip;
}

function utf8Bytes(value: string) {
  const bytes: number[] = [];

  for (let i = 0; i < value.length; i += 1) {
    let codePoint = value.charCodeAt(i);
    if (codePoint >= 0xd800 && codePoint <= 0xdbff && i + 1 < value.length) {
      const next = value.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        codePoint = 0x10000 + ((codePoint - 0xd800) << 10) + (next - 0xdc00);
        i += 1;
      }
    }

    if (codePoint < 0x80) {
      bytes.push(codePoint);
    } else if (codePoint < 0x800) {
      bytes.push(0xc0 | (codePoint >> 6), 0x80 | (codePoint & 0x3f));
    } else if (codePoint < 0x10000) {
      bytes.push(
        0xe0 | (codePoint >> 12),
        0x80 | ((codePoint >> 6) & 0x3f),
        0x80 | (codePoint & 0x3f),
      );
    } else {
      bytes.push(
        0xf0 | (codePoint >> 18),
        0x80 | ((codePoint >> 12) & 0x3f),
        0x80 | ((codePoint >> 6) & 0x3f),
        0x80 | (codePoint & 0x3f),
      );
    }
  }

  return new Uint8Array(bytes);
}

function crc32(data: Uint8Array) {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i += 1) {
    crc ^= data[i];
    for (let j = 0; j < 8; j += 1) {
      crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function writeU16(target: Uint8Array, offset: number, value: number) {
  target[offset] = value & 0xff;
  target[offset + 1] = (value >>> 8) & 0xff;
}

function writeU32(target: Uint8Array, offset: number, value: number) {
  target[offset] = value & 0xff;
  target[offset + 1] = (value >>> 8) & 0xff;
  target[offset + 2] = (value >>> 16) & 0xff;
  target[offset + 3] = (value >>> 24) & 0xff;
}

function escapeXml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
