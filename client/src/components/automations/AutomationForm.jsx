import { useState } from 'react';
import { DEVICE_TYPES, getDeviceById } from '../../features/automations/mockDevices.js';
import {
  ACTION_TYPES, ACTION_TYPE_LABELS, SUPPORTED_ACTIONS_BY_DEVICE_TYPE,
  TEMPERATURE_MIN, TEMPERATURE_MAX, ruleToDraft, validateAutomationRule,
} from '../../features/automations/automationValidation.js';

export default function AutomationForm({ devices, initialRule, onSubmit, onCancel }) {
  const [draft, setDraft] = useState(() => ruleToDraft(initialRule));
  const [submitted, setSubmitted] = useState(false);
  const errors = submitted ? validateAutomationRule(draft, devices).errors : {};
  const sensors = devices.filter(device => device.type === DEVICE_TYPES.MOTION_SENSOR);
  const targets = devices.filter(device => device.type !== DEVICE_TYPES.MOTION_SENSOR);
  const target = getDeviceById(devices, Number(draft.targetDeviceId));
  const actions = SUPPORTED_ACTIONS_BY_DEVICE_TYPE[target?.type] ?? [];

  function update(changes) {
    setDraft(previous => ({ ...previous, ...changes }));
  }

  function selectTarget(id) {
    const device = getDeviceById(devices, Number(id));
    const allowed = SUPPORTED_ACTIONS_BY_DEVICE_TYPE[device?.type] ?? [];
    update({
      targetDeviceId: id,
      actionType: allowed.includes(draft.actionType) ? draft.actionType : allowed[0] ?? '',
    });
  }

  function setTime(time) {
    update({ triggerConfig: { ...draft.triggerConfig, time } });
  }

  function save(event) {
    event.preventDefault();
    const result = validateAutomationRule(draft, devices);
    if (result.isValid) onSubmit(result.normalizedRule);
    else setSubmitted(true);
  }

  return (
    <form className="rule-form" onSubmit={save} noValidate>
      <h2>{initialRule ? 'Edit Rule' : 'Create Automation Rule'}</h2>
      <label>
        Rule Name
        <input value={draft.name} onChange={e => update({ name: e.target.value })}
          aria-invalid={Boolean(errors.name)} />
      </label>
      <label>
        Trigger Type
        <select value={draft.triggerType} onChange={e => update({ triggerType: e.target.value })}>
          <option value="TIME">TIME (Schedule)</option>
          <option value="EVENT">EVENT (Motion detected)</option>
        </select>
      </label>

      {draft.triggerType === 'TIME' ? (
        <div>
          <label>
            Trigger Time (HH:mm)
            <input type="time" value={draft.triggerConfig.time} onChange={e => setTime(e.target.value)}
              aria-invalid={Boolean(errors.time)} />
          </label>
          <div className="rule-actions time-presets" aria-label="Suggested times">
            {['07:00', '18:30', '22:00', '23:30'].map(time => (
              <button key={time} type="button" onClick={() => setTime(time)}>{time}</button>
            ))}
          </div>
        </div>
      ) : (
        <label>
          Motion Sensor
          <select value={draft.triggerDeviceId} onChange={e => update({ triggerDeviceId: e.target.value })}
            aria-invalid={Boolean(errors.triggerDeviceId)}>
            <option value="">Select a sensor</option>
            {sensors.map(device => <option key={device.id} value={device.id}>{device.name}</option>)}
          </select>
        </label>
      )}

      <label>
        Target Device
        <select value={draft.targetDeviceId} onChange={e => selectTarget(e.target.value)}
          aria-invalid={Boolean(errors.targetDeviceId)}>
          <option value="">Select a device</option>
          {targets.map(device => <option key={device.id} value={device.id}>{device.name}</option>)}
        </select>
      </label>
      <label>
        Action
        <select disabled={!actions.length} value={draft.actionType}
          onChange={e => update({ actionType: e.target.value })} aria-invalid={Boolean(errors.actionType)}>
          {!actions.length && <option value="">Select a target device first</option>}
          {actions.map(action => <option key={action} value={action}>{ACTION_TYPE_LABELS[action]}</option>)}
        </select>
      </label>
      {draft.actionType === ACTION_TYPES.SET_TEMPERATURE && (
        <label>
          Target Temperature ({TEMPERATURE_MIN}–{TEMPERATURE_MAX} °C)
          <input type="number" step="0.1" min={TEMPERATURE_MIN} max={TEMPERATURE_MAX}
            value={draft.actionConfig.temperatureC} aria-invalid={Boolean(errors.temperatureC)}
            onChange={e => update({ actionConfig: { temperatureC: e.target.value } })} />
        </label>
      )}
      <label className="rule-enabled">
        <input type="checkbox" checked={draft.enabled} onChange={e => update({ enabled: e.target.checked })} />
        Enable this rule
      </label>
      {Object.keys(errors).length > 0 && (
        <ul className="rule-errors" role="alert">
          {Object.entries(errors).map(([field, message]) => <li key={field}>{message}</li>)}
        </ul>
      )}
      <div className="rule-actions">
        <button type="submit" className="primary">{initialRule ? 'Save Changes' : 'Create Rule'}</button>
        <button type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
