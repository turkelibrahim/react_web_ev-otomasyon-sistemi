import { DEVICE_TYPES, getDeviceById } from './mockDevices.js';

export const TRIGGER_TYPES = {
  TIME: 'TIME',
  EVENT: 'EVENT',
};

export const EVENT_TYPES = [
  { value: 'MOTION_DETECTED', label: 'Motion Detected' },
];

export const ACTION_TYPES = {
  TURN_ON: 'TURN_ON',
  TURN_OFF: 'TURN_OFF',
  SET_TEMPERATURE: 'SET_TEMPERATURE',
  LOCK: 'LOCK',
  UNLOCK: 'UNLOCK',
};

export const ACTION_TYPE_LABELS = {
  [ACTION_TYPES.TURN_ON]: 'Turn On',
  [ACTION_TYPES.TURN_OFF]: 'Turn Off',
  [ACTION_TYPES.SET_TEMPERATURE]: 'Set Temperature',
  [ACTION_TYPES.LOCK]: 'Lock',
  [ACTION_TYPES.UNLOCK]: 'Unlock',
};

export const SUPPORTED_ACTIONS_BY_DEVICE_TYPE = {
  [DEVICE_TYPES.LIGHT]: [ACTION_TYPES.TURN_ON, ACTION_TYPES.TURN_OFF],
  [DEVICE_TYPES.THERMOSTAT]: [ACTION_TYPES.SET_TEMPERATURE],
  [DEVICE_TYPES.DOOR_LOCK]: [ACTION_TYPES.LOCK, ACTION_TYPES.UNLOCK],
  [DEVICE_TYPES.MOTION_SENSOR]: [],
};

export const TEMPERATURE_MIN = 16;
export const TEMPERATURE_MAX = 30;
export const TIME_24H_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

/**
 * Create an empty rule draft for the automation form.
 */
export function createEmptyDraft() {
  return {
    id: null,
    name: '',
    triggerType: TRIGGER_TYPES.TIME,
    triggerConfig: { time: '22:00', event: 'MOTION_DETECTED' },
    triggerDeviceId: '',
    targetDeviceId: '',
    actionType: ACTION_TYPES.TURN_ON,
    actionConfig: { temperatureC: 22 },
    enabled: true,
  };
}

/**
 * Convert an existing automation rule object into a controlled form draft.
 */
export function ruleToDraft(rule) {
  if (!rule) return createEmptyDraft();
  return {
    id: rule.id ?? null,
    name: rule.name ?? '',
    triggerType: rule.triggerType ?? TRIGGER_TYPES.TIME,
    triggerConfig: {
      time: rule.triggerConfig?.time ?? '22:00',
      event: rule.triggerConfig?.event ?? 'MOTION_DETECTED',
      timeZone: rule.triggerConfig?.timeZone,
    },
    triggerDeviceId:
      rule.triggerDeviceId !== null && rule.triggerDeviceId !== undefined
        ? String(rule.triggerDeviceId)
        : '',
    targetDeviceId:
      rule.targetDeviceId !== null && rule.targetDeviceId !== undefined
        ? String(rule.targetDeviceId)
        : '',
    actionType: rule.actionType ?? ACTION_TYPES.TURN_ON,
    actionConfig: {
      temperatureC: rule.actionConfig?.temperatureC ?? 22,
    },
    enabled: Boolean(rule.enabled),
  };
}

function parseDeviceId(value) {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : NaN;
}

/**
 * Validate an automation rule draft against the shared Phase 1 contracts and device capabilities.
 */
export function validateAutomationRule(draft, devices) {
  const errors = {};
  const trimmedName = typeof draft?.name === 'string' ? draft.name.trim() : '';

  if (!trimmedName) {
    errors.name = 'Rule name is required.';
  } else if (trimmedName.length < 2 || trimmedName.length > 80) {
    errors.name = 'Rule name must be between 2 and 80 characters.';
  }

  const triggerType = draft?.triggerType;
  if (triggerType !== TRIGGER_TYPES.TIME && triggerType !== TRIGGER_TYPES.EVENT) {
    errors.triggerType = 'Trigger type must be TIME or EVENT.';
  }

  let normalizedTriggerConfig = {};
  let normalizedTriggerDeviceId = null;

  if (triggerType === TRIGGER_TYPES.TIME) {
    const timeValue = typeof draft?.triggerConfig?.time === 'string' ? draft.triggerConfig.time.trim() : '';
    if (!TIME_24H_REGEX.test(timeValue)) {
      errors.time = 'Time must be in 24-hour HH:mm format (e.g., 07:30 or 22:00).';
    } else {
      normalizedTriggerConfig = { time: timeValue, timeZone: draft.triggerConfig?.timeZone };
    }
    normalizedTriggerDeviceId = null;
  } else if (triggerType === TRIGGER_TYPES.EVENT) {
    const eventValue = draft?.triggerConfig?.event;
    const validEventValues = EVENT_TYPES.map((item) => item.value);
    if (!validEventValues.includes(eventValue)) {
      errors.event = 'Select a supported event type (MOTION_DETECTED).';
    } else {
      normalizedTriggerConfig = { event: eventValue };
    }

    const parsedTriggerId = parseDeviceId(draft?.triggerDeviceId);
    const triggerDevice = Number.isInteger(parsedTriggerId)
      ? getDeviceById(devices, parsedTriggerId)
      : null;

    if (!triggerDevice) {
      errors.triggerDeviceId = 'Select a valid motion sensor as the trigger device.';
    } else if (triggerDevice.type !== DEVICE_TYPES.MOTION_SENSOR) {
      errors.triggerDeviceId = `${triggerDevice.name} (${triggerDevice.type}) cannot emit motion events. Select a MOTION_SENSOR device.`;
    } else {
      normalizedTriggerDeviceId = triggerDevice.id;
    }
  }

  const parsedTargetId = parseDeviceId(draft?.targetDeviceId);
  const targetDevice = Number.isInteger(parsedTargetId)
    ? getDeviceById(devices, parsedTargetId)
    : null;

  if (!targetDevice) {
    errors.targetDeviceId = 'Select a valid target device.';
  } else if (targetDevice.type === DEVICE_TYPES.MOTION_SENSOR) {
    errors.targetDeviceId =
      'Motion sensors are input devices only and cannot be used as an action target.';
  } else if (
    triggerType === TRIGGER_TYPES.EVENT &&
    normalizedTriggerDeviceId !== null &&
    targetDevice.id === normalizedTriggerDeviceId
  ) {
    errors.targetDeviceId = 'Target device must be different from the trigger device.';
  }

  const actionType = draft?.actionType;
  const knownActionTypes = Object.values(ACTION_TYPES);

  if (!knownActionTypes.includes(actionType)) {
    errors.actionType = 'Select a valid action type.';
  } else if (targetDevice && targetDevice.type !== DEVICE_TYPES.MOTION_SENSOR) {
    const supported = SUPPORTED_ACTIONS_BY_DEVICE_TYPE[targetDevice.type] ?? [];
    if (!supported.includes(actionType)) {
      errors.actionType = `Action ${actionType} is not supported for ${targetDevice.type} devices. Supported actions: ${supported.join(', ')}.`;
    }
  }

  let normalizedActionConfig = {};
  if (actionType === ACTION_TYPES.SET_TEMPERATURE) {
    const rawTemp = draft?.actionConfig?.temperatureC;
    const temp = rawTemp === '' || rawTemp === null || rawTemp === undefined ? NaN : Number(rawTemp);
    if (!Number.isFinite(temp) || temp < TEMPERATURE_MIN || temp > TEMPERATURE_MAX) {
      errors.temperatureC = `Temperature must be between ${TEMPERATURE_MIN}°C and ${TEMPERATURE_MAX}°C.`;
    } else {
      normalizedActionConfig = { temperatureC: Math.round(temp * 10) / 10 };
    }
  }

  if (Object.keys(errors).length > 0) {
    return { isValid: false, errors, normalizedRule: null };
  }

  return {
    isValid: true,
    errors: {},
    normalizedRule: {
      id: draft?.id ?? null,
      name: trimmedName,
      triggerType,
      triggerConfig: normalizedTriggerConfig,
      triggerDeviceId: normalizedTriggerDeviceId,
      targetDeviceId: targetDevice.id,
      actionType,
      actionConfig: normalizedActionConfig,
      enabled: Boolean(draft?.enabled ?? true),
    },
  };
}

/**
 * Format a human-readable trigger summary for a rule card.
 */
export function formatTriggerSummary(rule, devices) {
  if (rule.triggerType === TRIGGER_TYPES.TIME) {
    return `Daily at ${rule.triggerConfig?.time ?? '—'}`;
  }
  const sourceDevice = getDeviceById(devices, rule.triggerDeviceId);
  const eventLabel = rule.triggerConfig?.event === 'MOTION_DETECTED'
    ? 'Motion detected'
    : rule.triggerConfig?.event ?? 'Event';

  if (!sourceDevice) {
    return `${eventLabel} on Unknown device (#${rule.triggerDeviceId ?? '—'})`;
  }
  return `${eventLabel} on ${sourceDevice.name} (#${sourceDevice.id})`;
}

/**
 * Format a human-readable target and action summary for a rule card.
 */
export function formatActionSummary(rule, devices) {
  const targetDevice = getDeviceById(devices, rule.targetDeviceId);
  const targetLabel = targetDevice
    ? `${targetDevice.name} (#${targetDevice.id} · ${targetDevice.room})`
    : `Unknown device (#${rule.targetDeviceId ?? '—'})`;

  if (rule.actionType === ACTION_TYPES.SET_TEMPERATURE) {
    const temp = rule.actionConfig?.temperatureC;
    return `${targetLabel} — ${rule.actionType} (${temp ?? '—'}°C)`;
  }

  return `${targetLabel} — ${rule.actionType}`;
}
