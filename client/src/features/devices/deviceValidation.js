
import { DEVICE_TYPES } from './mockDevices.js';

export const TEMPERATURE_LIMITS = {
  MIN: 16,
  MAX: 30,
};

export function validateDevice(device) {
  const errors = {};

  // Validate device name
  if (!device.name?.trim()) {
    errors.name = 'Device name is required.';
  } else if (device.name.trim().length < 3) {
    errors.name = 'Device name must contain at least 3 characters.';
  } else if (device.name.trim().length > 50) {
    errors.name = 'Device name cannot exceed 50 characters.';
  }

  // Validate room
  if (!device.room?.trim()) {
    errors.room = 'Room name is required.';
  } else if (device.room.trim().length > 50) {
    errors.room = 'Room name cannot exceed 50 characters.';
  }

  // Validate device type
  if (!Object.values(DEVICE_TYPES).includes(device.type)) {
    errors.type = 'Please select a valid device type.';
  }

  const settings = device.settings ?? {};

  // Validate device-specific settings
  switch (device.type) {
    case DEVICE_TYPES.LIGHT:
      if (typeof settings.on !== 'boolean') {
        errors.on = 'Please select a valid power state.';
      }
      break;

    case DEVICE_TYPES.THERMOSTAT: {
      const temperature = settings.temperatureC;

      if (
        temperature === '' ||
        temperature === null ||
        temperature === undefined ||
        !Number.isFinite(Number(temperature))
      ) {
        errors.temperatureC = 'Please enter a valid temperature.';
      } else if (
        Number(temperature) < TEMPERATURE_LIMITS.MIN ||
        Number(temperature) > TEMPERATURE_LIMITS.MAX
      ) {
        errors.temperatureC =
          'Temperature must be between 16°C and 30°C.';
      }
      break;
    }

    case DEVICE_TYPES.DOOR_LOCK:
      if (typeof settings.locked !== 'boolean') {
        errors.locked = 'Please select a valid lock state.';
      }
      break;

    case DEVICE_TYPES.MOTION_SENSOR:
      if (typeof settings.motionDetected !== 'boolean') {
        errors.motionDetected = 'Please select a valid sensor state.';
      }
      break;

    default:
      break;
  }

  return errors;
}

export function getDeviceStatus(type, settings) {
  switch (type) {
    case DEVICE_TYPES.LIGHT:
      return settings.on ? 'ON' : 'OFF';

    case DEVICE_TYPES.THERMOSTAT:
      return 'ACTIVE';

    case DEVICE_TYPES.DOOR_LOCK:
      return settings.locked ? 'LOCKED' : 'UNLOCKED';

    case DEVICE_TYPES.MOTION_SENSOR:
      return settings.motionDetected ? 'MOTION_DETECTED' : 'CLEAR';

    default:
      return 'UNKNOWN';
  }
}

export function getDefaultSettings(type) {
  switch (type) {
    case DEVICE_TYPES.LIGHT:
      return { on: false };

    case DEVICE_TYPES.THERMOSTAT:
      return { temperatureC: 21 };

    case DEVICE_TYPES.DOOR_LOCK:
      return { locked: true };

    case DEVICE_TYPES.MOTION_SENSOR:
      return { motionDetected: false };

    default:
      return {};
  }
}
