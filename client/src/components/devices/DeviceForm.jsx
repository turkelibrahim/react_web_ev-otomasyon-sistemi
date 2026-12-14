
import { useState } from 'react';

import DeviceVisual from './DeviceVisual.jsx';

import {
  DEVICE_TYPES,
  DEVICE_TYPE_LABELS,
} from '../../features/devices/mockDevices.js';

import {
  validateDevice,
  getDefaultSettings,
  getDeviceStatus,
  TEMPERATURE_LIMITS,
} from '../../features/devices/deviceValidation.js';


// ========================================
// DEVICE TYPE CONFIGURATION
// ========================================

const DEVICE_OPTIONS = [
  {
    type: DEVICE_TYPES.LIGHT,
    theme: 'light',
    description: 'Smart lighting and power control',
    placeholder: 'e.g. Living Room Light',
  },
  {
    type: DEVICE_TYPES.THERMOSTAT,
    theme: 'thermostat',
    description: 'Temperature and comfort control',
    placeholder: 'e.g. Bedroom Thermostat',
  },
  {
    type: DEVICE_TYPES.DOOR_LOCK,
    theme: 'lock',
    description: 'Simulated door lock monitoring',
    placeholder: 'e.g. Front Door Lock',
  },
  {
    type: DEVICE_TYPES.MOTION_SENSOR,
    theme: 'motion',
    description: 'Simulated motion detection',
    placeholder: 'e.g. Hallway Motion Sensor',
  },
];


// ========================================
// SVG ICON COMPONENT
// ========================================

function FormIcon({ name, size = 24 }) {
  const icons = {
    LIGHT: (
      <>
        <path d="M9 18h6M10 22h4" />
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
        <path d="m12 12 8-8" />
      </>
    ),

    plus: (
      <path d="M12 5v14M5 12h14" />
    ),

    close: (
      <path d="m6 6 12 12M18 6 6 18" />
    ),

    check: (
      <path d="m5 12 4 4L19 6" />
    ),

    edit: (
      <>
        <path d="m16 3 5 5" />
        <path d="m4 16 13-13a2 2 0 0 1 3 3L7 19l-4 1Z" />
      </>
    ),

    info: (
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="M12 11v6M12 7h.01" />
      </>
    ),

    settings: (
      <>
        <circle cx="12" cy="12" r="4" />
        <circle cx="12" cy="12" r="9" />
        <path d="M12 1v3M12 20v3M1 12h3M20 12h3" />
      </>
    ),

    eye: (
      <>
        <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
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
      {icons[name]}
    </svg>
  );
}


// ========================================
// REUSABLE FORM SWITCH
// ========================================

function FormSwitch({
  label,
  description,
  checked,
  onChange,
  activeLabel,
  inactiveLabel,
}) {
  return (
    <div className="form-switch-row">
      <div className="form-switch-information">
        <strong>{label}</strong>
        <small>{description}</small>
      </div>

      <div className="form-switch-control">
        <span className="form-switch-status">
          {checked ? activeLabel : inactiveLabel}
        </span>

        <button
          type="button"
          role="switch"
          aria-label={label}
          aria-checked={checked}
          className={`device-switch ${
            checked ? 'is-on' : ''
          }`}
          onClick={() => onChange(!checked)}
        >
          <span />
        </button>
      </div>
    </div>
  );
}


// ========================================
// MAIN DEVICE FORM
// ========================================

export default function DeviceForm({
  device = null,
  onSave,
  onCancel,
}) {
  const isEditing = Boolean(device);

  const [formData, setFormData] = useState(() =>
    device
      ? {
          ...device,
          settings: { ...device.settings },
        }
      : {
          name: '',
          room: '',
          type: DEVICE_TYPES.LIGHT,
          settings: getDefaultSettings(
            DEVICE_TYPES.LIGHT
          ),
        }
  );

  const [errors, setErrors] = useState({});

  const selectedOption =
    DEVICE_OPTIONS.find(
      (option) => option.type === formData.type
    ) || DEVICE_OPTIONS[0];


  // ========================================
  // FORM EVENT HANDLERS
  // ========================================

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: '',
    }));
  }

  function handleTypeChange(type) {
    if (isEditing || type === formData.type) {
      return;
    }

    setFormData((previous) => ({
      ...previous,
      type,
      settings: getDefaultSettings(type),
    }));

    setErrors((previous) => ({
      name: previous.name || '',
      room: previous.room || '',
    }));
  }

  function handleSettingChange(key, value) {
    setFormData((previous) => ({
      ...previous,
      settings: {
        ...previous.settings,
        [key]: value,
      },
    }));

    setErrors((previous) => ({
      ...previous,
      [key]: '',
    }));
  }


  // ========================================
  // FORM VALIDATION AND SUBMISSION
  // ========================================

  function handleSubmit(event) {
    event.preventDefault();

    const settings = { ...formData.settings };

    if (formData.type === DEVICE_TYPES.THERMOSTAT) {
      settings.temperatureC =
        String(settings.temperatureC).trim() === ''
          ? NaN
          : Number(settings.temperatureC);
    }

    const normalizedDevice = {
      ...formData,
      name: formData.name.trim(),
      room: formData.room.trim(),
      settings,
    };

    const validationErrors =
      validateDevice(normalizedDevice);

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const savedDevice = {
      ...normalizedDevice,
      status: getDeviceStatus(
        normalizedDevice.type,
        settings
      ),
    };

    onSave(savedDevice);
  }

  function renderError(field) {
    return errors[field] ? (
      <span
        id={`device-error-${field}`}
        className="device-form-error"
        role="alert"
      >
        {errors[field]}
      </span>
    ) : null;
  }


  // ========================================
  // LIVE DEVICE PREVIEW
  // ========================================

  const previewSettings = {
    ...formData.settings,
  };

  if (formData.type === DEVICE_TYPES.THERMOSTAT) {
    const temperature = Number(
      previewSettings.temperatureC
    );

    previewSettings.temperatureC =
      String(previewSettings.temperatureC).trim() !== '' &&
      Number.isFinite(temperature)
        ? Math.min(
            TEMPERATURE_LIMITS.MAX,
            Math.max(
              TEMPERATURE_LIMITS.MIN,
              temperature
            )
          )
        : 21;
  }

  const previewDevice = {
    ...formData,
    name:
      formData.name.trim() ||
      DEVICE_TYPE_LABELS[formData.type],
    room: formData.room.trim() || 'Room not assigned',
    settings: previewSettings,
    status: getDeviceStatus(
      formData.type,
      previewSettings
    ),
  };


  // ========================================
  // DEVICE SPECIFIC SETTINGS
  // ========================================

  function renderDeviceSettings() {
    switch (formData.type) {
      case DEVICE_TYPES.LIGHT:
        return (
          <>
            <FormSwitch
              label="Initial Power State"
              description="Choose whether the light starts on or off."
              checked={formData.settings.on}
              activeLabel="On"
              inactiveLabel="Off"
              onChange={(value) =>
                handleSettingChange('on', value)
              }
            />

            {renderError('on')}
          </>
        );

      case DEVICE_TYPES.THERMOSTAT:
        return (
          <div className="form-temperature-settings">
            <div className="form-temperature-heading">
              <div>
                <strong>Target Temperature</strong>

                <small>
                  Configure the desired temperature.
                </small>
              </div>

              <span className="form-temperature-value">
                {previewSettings.temperatureC}°C
              </span>
            </div>

            <input
              id="device-temperature-slider"
              type="range"
              min={TEMPERATURE_LIMITS.MIN}
              max={TEMPERATURE_LIMITS.MAX}
              step={1}
              value={previewSettings.temperatureC}
              aria-label="Target temperature slider"
              onChange={(event) =>
                handleSettingChange(
                  'temperatureC',
                  Number(event.target.value)
                )
              }
            />

            <div className="form-temperature-limits">
              <span>{TEMPERATURE_LIMITS.MIN}°C</span>
              <span>{TEMPERATURE_LIMITS.MAX}°C</span>
            </div>

            <div className="device-form-field">
              <label htmlFor="device-temperature">
                Manual Temperature (°C)
              </label>

              <input
                id="device-temperature"
                type="number"
                min={TEMPERATURE_LIMITS.MIN}
                max={TEMPERATURE_LIMITS.MAX}
                step="any"
                value={formData.settings.temperatureC}
                onChange={(event) =>
                  handleSettingChange(
                    'temperatureC',
                    event.target.value
                  )
                }
                aria-invalid={
                  Boolean(errors.temperatureC)
                }
                aria-describedby={
                  errors.temperatureC
                    ? 'device-error-temperatureC'
                    : undefined
                }
              />

              {renderError('temperatureC')}
            </div>
          </div>
        );

      case DEVICE_TYPES.DOOR_LOCK:
        return (
          <>
            <FormSwitch
              label="Initial Lock State"
              description="Configure the simulated lock status."
              checked={formData.settings.locked}
              activeLabel="Locked"
              inactiveLabel="Unlocked"
              onChange={(value) =>
                handleSettingChange('locked', value)
              }
            />

            {renderError('locked')}

            {!formData.settings.locked && (
              <p className="device-warning">
                Warning: The simulated door will be unlocked.
              </p>
            )}
          </>
        );

      case DEVICE_TYPES.MOTION_SENSOR:
        return (
          <>
            <FormSwitch
              label="Initial Sensor State"
              description="Configure simulated motion detection."
              checked={formData.settings.motionDetected}
              activeLabel="Detected"
              inactiveLabel="Clear"
              onChange={(value) =>
                handleSettingChange(
                  'motionDetected',
                  value
                )
              }
            />

            {renderError('motionDetected')}

            {formData.settings.motionDetected && (
              <p className="device-warning">
                The sensor will initially report motion.
              </p>
            )}
          </>
        );

      default:
        return null;
    }
  }


  // ========================================
  // FORM RENDERING
  // ========================================

  return (
    <section
      className="device-form-panel enhanced-device-form"
      aria-labelledby="enhanced-form-title"
    >

      {/* FORM HEADER */}

      <div className="device-form-header">
        <div className="enhanced-form-heading">

          <div className="enhanced-form-header-icon">
            <FormIcon
              name={isEditing ? 'edit' : 'plus'}
              size={26}
            />
          </div>

          <div>
            <h2 id="enhanced-form-title">
              {isEditing
                ? 'Edit Device'
                : 'Add New Device'}
            </h2>

            <p>
              {isEditing
                ? 'Update your device information and settings.'
                : 'Configure a new simulated smart home device.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          className="device-form-close"
          aria-label="Close device form"
          onClick={onCancel}
        >
          <FormIcon name="close" size={22} />
        </button>
      </div>


      <form
        className="device-form enhanced-form-content"
        onSubmit={handleSubmit}
        noValidate
      >

        {/* SECTION 1 - DEVICE TYPE */}

        <div className="enhanced-form-section">

          <div className="form-section-heading">
            <span className="form-step-number">
              01
            </span>

            <div>
              <h3>Select Device Type</h3>
              <p>Choose the device you want to configure.</p>
            </div>
          </div>

          <fieldset className="device-type-fieldset">
            <legend className="device-visually-hidden">
              Device Type
            </legend>

            <div className="device-type-options">
              {DEVICE_OPTIONS.map((option) => {
                const selected =
                  formData.type === option.type;

                return (
                  <label
                    key={option.type}
                    className={`
                      device-type-option
                      type-${option.theme}
                      ${selected ? 'is-selected' : ''}
                      ${isEditing ? 'is-disabled' : ''}
                    `}
                  >
                    <input
                      type="radio"
                      name="type"
                      value={option.type}
                      checked={selected}
                      disabled={isEditing}
                      onChange={() =>
                        handleTypeChange(option.type)
                      }
                      aria-invalid={Boolean(errors.type)}
                    />

                    <div className="type-option-top">
                      <div className="type-option-icon">
                        <FormIcon
                          name={option.type}
                          size={26}
                        />
                      </div>

                      {selected && (
                        <span className="type-selected-check">
                          <FormIcon
                            name="check"
                            size={15}
                          />
                        </span>
                      )}
                    </div>

                    <strong>
                      {DEVICE_TYPE_LABELS[option.type]}
                    </strong>

                    <small>
                      {option.description}
                    </small>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {isEditing && (
            <p className="form-information-note">
              <FormIcon name="info" size={16} />

              Device type cannot be changed after creation.
            </p>
          )}

          {renderError('type')}
        </div>


        {/* SECTION 2 - DEVICE INFORMATION */}

        <div className="enhanced-form-section">

          <div className="form-section-heading">
            <span className="form-step-number">
              02
            </span>

            <div>
              <h3>Device Information</h3>
              <p>Give your device a name and location.</p>
            </div>
          </div>

          <div className="enhanced-form-fields">

            <div className="device-form-field">
              <label htmlFor="device-name">
                Device Name *
              </label>

              <input
                id="device-name"
                type="text"
                name="name"
                placeholder={selectedOption.placeholder}
                value={formData.name}
                onChange={handleChange}
                required
                aria-invalid={Boolean(errors.name)}
                aria-describedby={
                  errors.name
                    ? 'device-error-name'
                    : undefined
                }
              />

              {renderError('name')}
            </div>

            <div className="device-form-field">
              <label htmlFor="device-room">
                Room *
              </label>

              <input
                id="device-room"
                type="text"
                name="room"
                placeholder="e.g. Living Room"
                value={formData.room}
                onChange={handleChange}
                required
                aria-invalid={Boolean(errors.room)}
                aria-describedby={
                  errors.room
                    ? 'device-error-room'
                    : undefined
                }
              />

              {renderError('room')}
            </div>

          </div>
        </div>


        {/* SECTION 3 - CONFIGURATION */}

        <div className="enhanced-form-section">

          <div className="form-section-heading">
            <span className="form-step-number">
              03
            </span>

            <div>
              <h3>Device Configuration</h3>
              <p>Customize the device settings.</p>
            </div>
          </div>

          <div className="form-configuration-grid">

            {/* SETTINGS */}

            <div
              className={`
                enhanced-form-settings
                type-${selectedOption.theme}
              `}
            >
              <div className="form-settings-heading">
                <FormIcon
                  name={formData.type}
                  size={24}
                />

                <h4>
                  {DEVICE_TYPE_LABELS[formData.type]} Settings
                </h4>
              </div>

              {renderDeviceSettings()}
            </div>


            {/* LIVE PREVIEW */}

            <div className="form-preview-panel">

              <div className="form-preview-heading">
                <FormIcon name="eye" size={19} />
                <strong>Live Preview</strong>
              </div>

              <div className="form-preview-information">
                <h4>{previewDevice.name}</h4>
                <span>{previewDevice.room}</span>
              </div>

              <DeviceVisual device={previewDevice} />

              <small>
                Preview updates automatically as you
                configure the device.
              </small>
            </div>

          </div>
        </div>


        {/* VALIDATION MESSAGE */}

        {Object.values(errors).some(Boolean) && (
          <div
            className="enhanced-form-validation"
            role="alert"
          >
            <FormIcon name="info" size={19} />

            Please correct the highlighted fields
            before saving.
          </div>
        )}


        {/* SIMULATION NOTICE */}

        <div className="form-information-note">
          <FormIcon name="info" size={18} />

          <span>
            Changes apply only to the current simulation.
            No physical devices are connected.
          </span>
        </div>


        {/* FORM ACTIONS */}

        <div className="device-form-actions enhanced-form-actions">

          <button
            type="button"
            className="device-secondary-button"
            onClick={onCancel}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="device-primary-button"
          >
            <FormIcon
              name={isEditing ? 'check' : 'plus'}
              size={19}
            />

            {isEditing
              ? 'Save Changes'
              : 'Add Device'}
          </button>

        </div>
      </form>
    </section>
  );
}
