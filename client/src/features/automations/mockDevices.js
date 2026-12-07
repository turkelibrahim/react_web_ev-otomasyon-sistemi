export const DEVICE_TYPES = {
  LIGHT: 'LIGHT',
  THERMOSTAT: 'THERMOSTAT',
  DOOR_LOCK: 'DOOR_LOCK',
  MOTION_SENSOR: 'MOTION_SENSOR',
};

export const DEVICE_TYPE_LABELS = {
  [DEVICE_TYPES.LIGHT]: 'Light',
  [DEVICE_TYPES.THERMOSTAT]: 'Thermostat',
  [DEVICE_TYPES.DOOR_LOCK]: 'Smart Door Lock',
  [DEVICE_TYPES.MOTION_SENSOR]: 'Motion Sensor',
};

/**
 * Shared Phase 1 Device contract:
 * { id, name, type, room, status, settings }
 */
export const MOCK_DEVICES = [
  {
    id: 10,
    name: 'Hallway Motion Sensor',
    type: DEVICE_TYPES.MOTION_SENSOR,
    room: 'Hallway',
    status: 'IDLE',
    settings: { motionDetected: false },
  },
  {
    id: 11,
    name: 'Front Porch Motion Sensor',
    type: DEVICE_TYPES.MOTION_SENSOR,
    room: 'Entrance',
    status: 'IDLE',
    settings: { motionDetected: false },
  },
  {
    id: 12,
    name: 'Living Room Light',
    type: DEVICE_TYPES.LIGHT,
    room: 'Living Room',
    status: 'ON',
    settings: { on: true, brightness: 80 },
  },
  {
    id: 13,
    name: 'Hallway Light',
    type: DEVICE_TYPES.LIGHT,
    room: 'Hallway',
    status: 'OFF',
    settings: { on: false, brightness: 100 },
  },
  {
    id: 14,
    name: 'Main Thermostat',
    type: DEVICE_TYPES.THERMOSTAT,
    room: 'Living Room',
    status: '21°C',
    settings: { temperatureC: 21 },
  },
  {
    id: 15,
    name: 'Front Door Lock',
    type: DEVICE_TYPES.DOOR_LOCK,
    room: 'Entrance',
    status: 'LOCKED',
    settings: { locked: true },
  },
];

/**
 * Look up a device by its numeric ID.
 */
export function getDeviceById(devices, id) {
  if (id === null || id === undefined) return null;
  return devices.find((device) => device.id === id) ?? null;
}
