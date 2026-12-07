import { useEffect, useState } from 'react';
import { DEVICE_TYPES, DEVICE_TYPE_LABELS, getDeviceById } from '../../features/automations/mockDevices.js';
import {
  ACTION_TYPES,
  ACTION_TYPE_LABELS,
  EVENT_TYPES,
  SUPPORTED_ACTIONS_BY_DEVICE_TYPE,
  TEMPERATURE_MAX,
  TEMPERATURE_MIN,
  TRIGGER_TYPES,
  createEmptyDraft,
  ruleToDraft,
  validateAutomationRule,
} from '../../features/automations/automationValidation.js';

const TIME_PRESETS = ['07:00', '18:30', '22:00', '23:30'];

/**
 * Controlled form for creating and editing Phase 1 automation rules.
 */
export default function AutomationForm({ devices, initialRule = null, onSubmit, onCancel }) {
  const [draft, setDraft] = useState(() => (initialRule ? ruleToDraft(initialRule) : createEmptyDraft()));
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setDraft(initialRule ? ruleToDraft(initialRule) : createEmptyDraft());
    setErrors({});
  }, [initialRule]);

  const isEditing = Boolean(initialRule);
  const parsedTargetId = draft.targetDeviceId === '' ? null : Number(draft.targetDeviceId);
  const selectedTarget = Number.isInteger(parsedTargetId) ? getDeviceById(devices, parsedTargetId) : null;
  const supportedForTarget = selectedTarget
    ? SUPPORTED_ACTIONS_BY_DEVICE_TYPE[selectedTarget.type] ?? []
    : null;

  const motionSensors = devices.filter((device) => device.type === DEVICE_TYPES.MOTION_SENSOR);
  const nonSensorDevices = devices.filter((device) => device.type !== DEVICE_TYPES.MOTION_SENSOR);

  function clearFieldError(field) {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function handleFieldChange(field, value) {
    setDraft((prev) => ({ ...prev, [field]: value }));
    clearFieldError(field);
  }

  function handleTriggerTypeChange(nextType) {
    setDraft((prev) => ({
      ...prev,
      triggerType: nextType,
      triggerDeviceId: nextType === TRIGGER_TYPES.TIME ? '' : prev.triggerDeviceId,
    }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next.triggerType;
      delete next.time;
      delete next.triggerDeviceId;
      delete next.event;
      return next;
    });
  }

  function handleTargetDeviceChange(value) {
    const nextId = value === '' ? null : Number(value);
    const nextDevice = Number.isInteger(nextId) ? getDeviceById(devices, nextId) : null;
    const allowedActions = nextDevice ? SUPPORTED_ACTIONS_BY_DEVICE_TYPE[nextDevice.type] ?? [] : [];

    setDraft((prev) => ({
      ...prev,
      targetDeviceId: value,
      actionType:
        allowedActions.length > 0 && !allowedActions.includes(prev.actionType)
          ? allowedActions[0]
          : prev.actionType,
    }));
    clearFieldError('targetDeviceId');
    clearFieldError('actionType');
  }

  function handleSubmit(event) {
    event.preventDefault();
    const result = validateAutomationRule(draft, devices);
    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    onSubmit(result.normalizedRule);
  }

  const errorMessages = Object.values(errors);

  return (
    <section className="automations-panel" aria-labelledby="automation-form-heading">
      <div className="automations-panel-header">
        <h2 id="automation-form-heading">
          {isEditing ? `Edit Rule: ${initialRule.name}` : 'Create Automation Rule'}
        </h2>
        <button type="button" className="automations-btn automations-btn--secondary automations-btn--sm" onClick={onCancel}>
          Cancel
        </button>
      </div>

      <form className="automations-form" onSubmit={handleSubmit} noValidate>
        {errorMessages.length > 0 && (
          <div className="automations-form-alert" role="alert">
            <strong>Please fix the following before saving:</strong>
            <ul>
              {errorMessages.map((msg, index) => (
                <li key={`${index}-${msg}`}>{msg}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="automations-form-grid">
          <div className="automations-field automations-field--full">
            <label htmlFor="automation-name">Rule Name</label>
            <input
              id="automation-name"
              type="text"
              className={`automations-input${errors.name ? ' automations-input--invalid' : ''}`}
              placeholder="e.g., Nighttime Living Room Lights Off"
              value={draft.name}
              onChange={(e) => handleFieldChange('name', e.target.value)}
              aria-invalid={Boolean(errors.name)}
            />
            {errors.name && <p className="automations-error-text">{errors.name}</p>}
          </div>

          <div className="automations-field automations-field--full">
            <span className="automations-field-label">Trigger Type</span>
            <div className="automations-trigger-toggle" role="radiogroup" aria-label="Trigger type">
              <label
                className={`automations-radio-pill${
                  draft.triggerType === TRIGGER_TYPES.TIME ? ' automations-radio-pill--active' : ''
                }`}
              >
                <input
                  type="radio"
                  name="triggerType"
                  value={TRIGGER_TYPES.TIME}
                  checked={draft.triggerType === TRIGGER_TYPES.TIME}
                  onChange={() => handleTriggerTypeChange(TRIGGER_TYPES.TIME)}
                />
                <span>TIME (Schedule HH:mm)</span>
              </label>

              <label
                className={`automations-radio-pill${
                  draft.triggerType === TRIGGER_TYPES.EVENT ? ' automations-radio-pill--active' : ''
                }`}
              >
                <input
                  type="radio"
                  name="triggerType"
                  value={TRIGGER_TYPES.EVENT}
                  checked={draft.triggerType === TRIGGER_TYPES.EVENT}
                  onChange={() => handleTriggerTypeChange(TRIGGER_TYPES.EVENT)}
                />
                <span>EVENT (Motion Sensor)</span>
              </label>
            </div>
            {errors.triggerType && <p className="automations-error-text">{errors.triggerType}</p>}
          </div>

          {draft.triggerType === TRIGGER_TYPES.TIME ? (
            <div className="automations-field automations-field--full">
              <label htmlFor="automation-time">Trigger Time (24-hour HH:mm)</label>
              <input
                id="automation-time"
                type="text"
                inputMode="numeric"
                className={`automations-input${errors.time ? ' automations-input--invalid' : ''}`}
                placeholder="22:00"
                value={draft.triggerConfig.time}
                onChange={(e) => {
                  const value = e.target.value;
                  setDraft((prev) => ({
                    ...prev,
                    triggerConfig: { ...prev.triggerConfig, time: value },
                  }));
                  clearFieldError('time');
                }}
                aria-invalid={Boolean(errors.time)}
              />
              <div className="automations-presets">
                <span className="automations-presets-label">Quick presets:</span>
                {TIME_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className="automations-preset-btn"
                    onClick={() => {
                      setDraft((prev) => ({
                        ...prev,
                        triggerConfig: { ...prev.triggerConfig, time: preset },
                      }));
                      clearFieldError('time');
                    }}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <p className="automations-hint">Use 24-hour HH:mm format, e.g., 07:30 or 22:00.</p>
              {errors.time && <p className="automations-error-text">{errors.time}</p>}
            </div>
          ) : (
            <>
              <div className="automations-field">
                <label htmlFor="automation-trigger-device">Trigger Device (Motion Sensor)</label>
                <select
                  id="automation-trigger-device"
                  className={`automations-select${
                    errors.triggerDeviceId ? ' automations-select--invalid' : ''
                  }`}
                  value={draft.triggerDeviceId}
                  onChange={(e) => handleFieldChange('triggerDeviceId', e.target.value)}
                  aria-invalid={Boolean(errors.triggerDeviceId)}
                >
                  <option value="">-- Select trigger sensor --</option>
                  <optgroup label="Motion Sensors">
                    {motionSensors.map((device) => (
                      <option key={device.id} value={String(device.id)}>
                        #{device.id} · {device.name} ({device.room})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Other Devices (Unsupported for Motion Event)">
                    {nonSensorDevices.map((device) => (
                      <option key={device.id} value={String(device.id)}>
                        #{device.id} · {device.name} [{DEVICE_TYPE_LABELS[device.type]}]
                      </option>
                    ))}
                  </optgroup>
                </select>
                {errors.triggerDeviceId && (
                  <p className="automations-error-text">{errors.triggerDeviceId}</p>
                )}
              </div>

              <div className="automations-field">
                <label htmlFor="automation-event">Event Condition</label>
                <select
                  id="automation-event"
                  className={`automations-select${errors.event ? ' automations-select--invalid' : ''}`}
                  value={draft.triggerConfig.event}
                  onChange={(e) => {
                    const value = e.target.value;
                    setDraft((prev) => ({
                      ...prev,
                      triggerConfig: { ...prev.triggerConfig, event: value },
                    }));
                    clearFieldError('event');
                  }}
                  aria-invalid={Boolean(errors.event)}
                >
                  {EVENT_TYPES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label} ({item.value})
                    </option>
                  ))}
                </select>
                {errors.event && <p className="automations-error-text">{errors.event}</p>}
              </div>
            </>
          )}

          <div className="automations-field">
            <label htmlFor="automation-target-device">Target Device</label>
            <select
              id="automation-target-device"
              className={`automations-select${
                errors.targetDeviceId ? ' automations-select--invalid' : ''
              }`}
              value={draft.targetDeviceId}
              onChange={(e) => handleTargetDeviceChange(e.target.value)}
              aria-invalid={Boolean(errors.targetDeviceId)}
            >
              <option value="">-- Select target device --</option>
              <optgroup label="Controllable Devices">
                {nonSensorDevices.map((device) => (
                  <option key={device.id} value={String(device.id)}>
                    #{device.id} · {device.name} ({device.room} — {DEVICE_TYPE_LABELS[device.type]})
                  </option>
                ))}
              </optgroup>
              <optgroup label="Sensors (Cannot Receive Actions)">
                {motionSensors.map((device) => (
                  <option key={device.id} value={String(device.id)}>
                    #{device.id} · {device.name} ({device.room} — {DEVICE_TYPE_LABELS[device.type]})
                  </option>
                ))}
              </optgroup>
            </select>
            {selectedTarget && (
              <p className="automations-hint">
                {supportedForTarget.length > 0
                  ? `Allowed actions for ${selectedTarget.type}: ${supportedForTarget
                      .map((code) => ACTION_TYPE_LABELS[code])
                      .join(', ')}.`
                  : 'Motion sensors are read-only and cannot be action targets.'}
              </p>
            )}
            {errors.targetDeviceId && (
              <p className="automations-error-text">{errors.targetDeviceId}</p>
            )}
          </div>

          <div className="automations-field">
            <label htmlFor="automation-action-type">Action</label>
            <select
              id="automation-action-type"
              className={`automations-select${
                errors.actionType ? ' automations-select--invalid' : ''
              }`}
              value={draft.actionType}
              onChange={(e) => handleFieldChange('actionType', e.target.value)}
              aria-invalid={Boolean(errors.actionType)}
            >
              {Object.values(ACTION_TYPES).map((code) => (
                <option key={code} value={code}>
                  {ACTION_TYPE_LABELS[code]} ({code})
                </option>
              ))}
            </select>
            {errors.actionType && <p className="automations-error-text">{errors.actionType}</p>}
          </div>

          {draft.actionType === ACTION_TYPES.SET_TEMPERATURE && (
            <div className="automations-field automations-field--full">
              <label htmlFor="automation-temperature">Target Temperature (°C)</label>
              <input
                id="automation-temperature"
                type="number"
                min={TEMPERATURE_MIN}
                max={TEMPERATURE_MAX}
                step="0.5"
                className={`automations-input${
                  errors.temperatureC ? ' automations-input--invalid' : ''
                }`}
                value={draft.actionConfig.temperatureC}
                onChange={(e) => {
                  const value = e.target.value;
                  setDraft((prev) => ({
                    ...prev,
                    actionConfig: { ...prev.actionConfig, temperatureC: value },
                  }));
                  clearFieldError('temperatureC');
                }}
                aria-invalid={Boolean(errors.temperatureC)}
              />
              <p className="automations-hint">
                Allowed thermostat range: {TEMPERATURE_MIN}°C to {TEMPERATURE_MAX}°C.
              </p>
              {errors.temperatureC && (
                <p className="automations-error-text">{errors.temperatureC}</p>
              )}
            </div>
          )}

          <div className="automations-field automations-field--full">
            <label className="automations-checkbox-row">
              <input
                type="checkbox"
                checked={draft.enabled}
                onChange={(e) => handleFieldChange('enabled', e.target.checked)}
              />
              <span>Enable this rule immediately</span>
            </label>
          </div>
        </div>

        <div className="automations-form-actions">
          <button type="submit" className="automations-btn automations-btn--primary">
            {isEditing ? 'Save Changes' : 'Create Rule'}
          </button>
          <button type="button" className="automations-btn automations-btn--secondary" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}
