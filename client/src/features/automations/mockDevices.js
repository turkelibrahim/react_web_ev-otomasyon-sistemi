// Both features use the same device identifiers and sample data.
export { DEVICE_TYPES, DEVICE_TYPE_LABELS, mockDevices as MOCK_DEVICES } from '../devices/mockDevices.js';

/**
 * Look up a device by its numeric ID.
 */
export function getDeviceById(devices, id) {
  if (id === null || id === undefined) return null;
  return devices.find((device) => device.id === id) ?? null;
}
