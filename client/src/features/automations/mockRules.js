/**
 * Shared Phase 1 Automation rule contract:
 * { id, name, triggerType, triggerConfig, triggerDeviceId, targetDeviceId, actionType, actionConfig, enabled }
 */
export const INITIAL_MOCK_RULES = [
  {
    id: 1,
    name: 'Nighttime Living Room Lights Off',
    triggerType: 'TIME',
    triggerConfig: { time: '22:00' },
    triggerDeviceId: null,
    targetDeviceId: 12,
    actionType: 'TURN_OFF',
    actionConfig: {},
    enabled: true,
  },
  {
    id: 2,
    name: 'Hallway Motion Living Room Light On',
    triggerType: 'EVENT',
    triggerConfig: { event: 'MOTION_DETECTED' },
    triggerDeviceId: 15,
    targetDeviceId: 12,
    actionType: 'TURN_ON',
    actionConfig: {},
    enabled: true,
  },
  {
    id: 3,
    name: 'Evening Comfort Temperature',
    triggerType: 'TIME',
    triggerConfig: { time: '18:30' },
    triggerDeviceId: null,
    targetDeviceId: 13,
    actionType: 'SET_TEMPERATURE',
    actionConfig: { temperatureC: 22 },
    enabled: true,
  },
  {
    id: 4,
    name: 'Night Front Door Auto-Lock',
    triggerType: 'TIME',
    triggerConfig: { time: '23:00' },
    triggerDeviceId: null,
    targetDeviceId: 14,
    actionType: 'LOCK',
    actionConfig: {},
    enabled: false,
  },
];
