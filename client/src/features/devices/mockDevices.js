
export const DEVICE_TYPES = {
  LIGHT: 'LIGHT',
  THERMOSTAT: 'THERMOSTAT',
  DOOR_LOCK: 'DOOR_LOCK',
  MOTION_SENSOR: 'MOTION_SENSOR',
};

export const DEVICE_TYPE_LABELS = {
  LIGHT: 'Smart Light',
  THERMOSTAT: 'Thermostat',
  DOOR_LOCK: 'Smart Door Lock',
  MOTION_SENSOR: 'Motion Sensor',
};

export const mockDevices = [
  {
    id: 12,
    name: 'Living Room Light',
    type: DEVICE_TYPES.LIGHT,
    room: 'Living Room',
    status: 'ON',
    settings: {
      on: true,
    },
  },
  {
    id: 13,
    name: 'Bedroom Thermostat',
    type: DEVICE_TYPES.THERMOSTAT,
    room: 'Bedroom',
    status: 'ACTIVE',
    settings: {
      temperatureC: 21,
    },
  },
  {
    id: 14,
    name: 'Front Door Lock',
    type: DEVICE_TYPES.DOOR_LOCK,
    room: 'Entrance',
    status: 'LOCKED',
    settings: {
      locked: true,
    },
  },
  {
    id: 15,
    name: 'Hallway Motion Sensor',
    type: DEVICE_TYPES.MOTION_SENSOR,
    room: 'Hallway',
    status: 'CLEAR',
    settings: {
      motionDetected: false,
    },
  },
];

export default mockDevices;
