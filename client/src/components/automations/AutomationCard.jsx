import { getDeviceById } from '../../features/automations/mockDevices.js';
import {
  TRIGGER_TYPES,
  formatActionSummary,
  formatTriggerSummary,
} from '../../features/automations/automationValidation.js';

/**
 * Displays a single automation rule with status badges, target details, and controls.
 */
export default function AutomationCard({
  rule,
  devices,
  isEditing = false,
  isConfirmingDelete = false,
  onToggleEnabled,
  onEdit,
  onRequestDelete,
  onConfirmDelete,
  onCancelDelete,
}) {
  const triggerDevice =
    rule.triggerType === TRIGGER_TYPES.EVENT ? getDeviceById(devices, rule.triggerDeviceId) : null;
  const targetDevice = getDeviceById(devices, rule.targetDeviceId);
  const hasMissingDevice =
    !targetDevice || (rule.triggerType === TRIGGER_TYPES.EVENT && !triggerDevice);

  return (
    <article
      className={`automations-card${rule.enabled ? '' : ' automations-card--disabled'}${
        isEditing ? ' automations-card--editing' : ''
      }`}
    >
      <div className="automations-card-top">
        <div className="automations-card-title-group">
          <h3 className="automations-card-title">{rule.name}</h3>
          <div className="automations-badges">
            <span
              className={`automations-badge ${
                rule.enabled ? 'automations-badge--enabled' : 'automations-badge--disabled'
              }`}
            >
              {rule.enabled ? 'Enabled' : 'Disabled'}
            </span>
            <span
              className={`automations-badge ${
                rule.triggerType === TRIGGER_TYPES.TIME
                  ? 'automations-badge--time'
                  : 'automations-badge--event'
              }`}
            >
              {rule.triggerType}
            </span>
            <span className="automations-badge automations-badge--id">Rule #{rule.id}</span>
            {hasMissingDevice && (
              <span className="automations-badge automations-badge--warning">
                Missing device reference
              </span>
            )}
          </div>
        </div>
      </div>

      <dl className="automations-card-details">
        <div>
          <dt>When (Trigger)</dt>
          <dd>{formatTriggerSummary(rule, devices)}</dd>
        </div>
        <div>
          <dt>Then (Target &amp; Action)</dt>
          <dd>{formatActionSummary(rule, devices)}</dd>
        </div>
      </dl>

      <div className="automations-card-actions">
        <button
          type="button"
          role="switch"
          aria-checked={rule.enabled}
          className="automations-switch"
          onClick={() => onToggleEnabled(rule.id)}
        >
          <span className="automations-switch-dot" aria-hidden="true" />
          <span>{rule.enabled ? 'Active' : 'Paused'}</span>
        </button>

        <div className="automations-card-btn-group">
          <button
            type="button"
            className="automations-btn automations-btn--secondary automations-btn--sm"
            onClick={() => onEdit(rule)}
          >
            Edit
          </button>
          <button
            type="button"
            className="automations-btn automations-btn--danger-outline automations-btn--sm"
            onClick={() => onRequestDelete(rule.id)}
            disabled={isConfirmingDelete}
          >
            Delete
          </button>
        </div>
      </div>

      {isConfirmingDelete && (
        <div className="automations-confirm-delete" role="alert">
          <span>Delete &ldquo;{rule.name}&rdquo;?</span>
          <button
            type="button"
            className="automations-btn automations-btn--danger automations-btn--sm"
            onClick={() => onConfirmDelete(rule.id)}
          >
            Confirm Delete
          </button>
          <button
            type="button"
            className="automations-btn automations-btn--secondary automations-btn--sm"
            onClick={onCancelDelete}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}
