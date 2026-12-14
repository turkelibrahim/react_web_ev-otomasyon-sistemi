
import DeviceVisual from './DeviceVisual.jsx';

import {
  DEVICE_TYPES,
  DEVICE_TYPE_LABELS,
} from '../../features/devices/mockDevices.js';

import {
  TEMPERATURE_LIMITS,
} from '../../features/devices/deviceValidation.js';

const STATUS_LABELS = {
  ON: 'On',
  OFF: 'Off',
  ACTIVE: 'Active',
  LOCKED: 'Locked',
  UNLOCKED: 'Unlocked',
  MOTION_DETECTED: 'Motion Detected',
  CLEAR: 'No Motion',
};

function DeviceIcon({ type, size = 24 }) {
  const icons = {
    LIGHT: (
      <>
        <path d="M9 18h6" />
        <path d="M10 22h4" />
        <path d="M9 18c0-3-4-4-4-9a7 7 0 0 1 14 0c0 5-4 6-4 9" />
      </>
    ),

    THERMOSTAT: (
      <>
        <path d="M14 14.5V5a2 2 0 0 0-4 0v9.5a5 5 0 1 0 4 0Z" />
        <path d="M12 9v8" />
        <circle cx="12" cy="18" r="1.5" />
      </>
    ),

    DOOR_LOCK: (
      <>
        <rect x="4" y="11" width="16" height="11" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        <path d="M12 15v3" />
      </>
    ),

    MOTION_SENSOR: (
      <>
        <circle cx="12" cy="12" r="10" />
        <circle cx="12" cy="12" r="6" />
        <circle cx="12" cy="12" r="2" />
        <path d="M12 12 20 4" />
      </>
    ),

    LOCATION: (
      <>
        <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),

    EDIT: (
      <>
        <path d="m16 3 5 5" />
        <path d="m4 16 13-13a2 2 0 0 1 3 3L7 19l-4 1Z" />
      </>
    ),

    DELETE: (
      <>
        <path d="M3 6h18" />
        <path d="M9 6V3h6v3" />
        <path d="m5 6 1 15h12l1-15" />
        <path d="M10 10v7M14 10v7" />
      </>
    ),
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[type] || <circle cx="12" cy="12" r="8" />}
    </svg>
  );
}

export default function DeviceCard({
  device,
  onUpdate,
  onEdit,
  onDelete,
}) {
  const {
    id,
    name,
    type,
    room,
    status,
    settings,
  } = device;

  function updateSettings(newSettings) {
    onUpdate(id, {
      ...settings,
      ...newSettings,
    });
  }

  function getCardTheme() {
    switch (type) {
      case DEVICE_TYPES.LIGHT:
        return settings.on
          ? 'card-light-on'
          : 'card-light-off';

      case DEVICE_TYPES.THERMOSTAT:
        if (settings.temperatureC <= 19) {
          return 'card-temperature-cool';
        }

        if (settings.temperatureC >= 25) {
          return 'card-temperature-warm';
        }

        return 'card-temperature-moderate';

      case DEVICE_TYPES.DOOR_LOCK:
        return settings.locked
          ? 'card-locked'
          : 'card-unlocked';

      case DEVICE_TYPES.MOTION_SENSOR:
        return settings.motionDetected
          ? 'card-motion-detected'
          : 'card-motion-clear';

      default:
        return '';
    }
  }

  function renderControls() {
    switch (type) {
      case DEVICE_TYPES.LIGHT:
        return (
          <div className="device-controls">
            <div className="device-control-row">
              <div className="device-control-text">
                <strong>Power Control</strong>

                <span>
                  {settings.on
                    ? 'The light is currently on.'
                    : 'The light is currently off.'}
                </span>
              </div>

              <button
                type="button"
                role="switch"
                aria-label={`${name} power`}
                aria-checked={settings.on}
                className={`device-switch ${
                  settings.on ? 'is-on' : ''
                }`}
                onClick={() =>
                  updateSettings({
                    on: !settings.on,
                  })
                }
              >
                <span />
              </button>
            </div>
          </div>
        );

      case DEVICE_TYPES.THERMOSTAT:
        return (
          <div className="device-controls">
            <div className="device-control-text">
              <strong>Temperature Control</strong>
              <span>Adjust your target temperature.</span>
            </div>

            <div className="temperature-control">
              <button
                type="button"
                aria-label="Decrease temperature"
                disabled={
                  settings.temperatureC <= TEMPERATURE_LIMITS.MIN
                }
                onClick={() =>
                  updateSettings({
                    temperatureC: Math.max(
                      TEMPERATURE_LIMITS.MIN,
                      settings.temperatureC - 1
                    ),
                  })
                }
              >
                −
              </button>

              <strong>
                {settings.temperatureC}°C
              </strong>

              <button
                type="button"
                aria-label="Increase temperature"
                disabled={
                  settings.temperatureC >= TEMPERATURE_LIMITS.MAX
                }
                onClick={() =>
                  updateSettings({
                    temperatureC: Math.min(
                      TEMPERATURE_LIMITS.MAX,
                      settings.temperatureC + 1
                    ),
                  })
                }
              >
                +
              </button>
            </div>

            <p className="device-description">
              Allowed range: 16–30°C
            </p>
          </div>
        );

      case DEVICE_TYPES.DOOR_LOCK:
        return (
          <div className="device-controls">
            <div className="device-control-text">
              <strong>Simulated Lock Control</strong>

              <span>
                {settings.locked
                  ? 'The simulated door is locked.'
                  : 'The simulated door is unlocked.'}
              </span>
            </div>

            {!settings.locked && (
              <p className="device-warning" role="status">
                Warning: Door is unlocked.
              </p>
            )}

            <button
              type="button"
              className="device-action-button"
              onClick={() =>
                updateSettings({
                  locked: !settings.locked,
                })
              }
            >
              <DeviceIcon
                type="DOOR_LOCK"
                size={17}
              />

              {settings.locked
                ? 'Unlock Door'
                : 'Lock Door'}
            </button>
          </div>
        );

      case DEVICE_TYPES.MOTION_SENSOR:
        return (
          <div className="device-controls">
            <div className="device-control-text">
              <strong>Motion Monitoring</strong>

              <span>
                {settings.motionDetected
                  ? 'Motion has been detected.'
                  : 'No motion detected in this area.'}
              </span>
            </div>

            {settings.motionDetected && (
              <p className="device-warning" role="status">
                Motion detected!
              </p>
            )}

            <button
              type="button"
              className="device-action-button"
              onClick={() =>
                updateSettings({
                  motionDetected: !settings.motionDetected,
                })
              }
            >
              <DeviceIcon
                type="MOTION_SENSOR"
                size={17}
              />

              {settings.motionDetected
                ? 'Reset Sensor'
                : 'Simulate Motion'}
            </button>
          </div>
        );

      default:
        return (
          <p className="device-warning">
            Unsupported device type.
          </p>
        );
    }
  }

  return (
    <article
      className={`device-card enhanced-device-card ${getCardTheme()}`}
    >
      <div className="device-card-header">
        <div className="device-heading">
          <div className={`device-icon ${type.toLowerCase()}`}>
            <DeviceIcon type={type} />
          </div>

          <div className="device-information">
            <h3>{name}</h3>

            <p className="device-type">
              {DEVICE_TYPE_LABELS[type] || type}
            </p>
          </div>
        </div>

        <span
          className={`device-status ${status.toLowerCase()}`}
          aria-live="polite"
        >
          {STATUS_LABELS[status] || status}
        </span>
      </div>

      <div className="device-location">
        <DeviceIcon type="LOCATION" size={16} />
        <span>{room}</span>
      </div>

      <DeviceVisual device={device} />

      {renderControls()}

      <div className="device-card-footer">
        <span className="device-id">
          Device #{id}
        </span>

        <div className="device-card-actions">
          <button
            type="button"
            className="device-edit-button"
            onClick={() => onEdit(device)}
          >
            <DeviceIcon type="EDIT" size={15} />
            Edit
          </button>

          <button
            type="button"
            className="device-delete-button"
            onClick={() => onDelete(id)}
          >
            <DeviceIcon type="DELETE" size={15} />
            Delete
          </button>
        </div>
      </div>
    </article>
  );
}
