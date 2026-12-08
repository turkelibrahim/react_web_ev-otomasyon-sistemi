import { formatActionSummary, formatTriggerSummary } from '../../features/automations/automationValidation.js';

export default function AutomationCard({
  rule, devices, isEditing, isConfirmingDelete, onToggleEnabled, onEdit,
  onRequestDelete, onConfirmDelete, onCancelDelete,
}) {
  return (
    <article className={isEditing ? 'rule-card editing' : 'rule-card'}>
      <h3>{rule.name}</h3>
      <small>Rule #{rule.id} · {rule.triggerType}</small>
      <p><strong>When</strong> {formatTriggerSummary(rule, devices)}</p>
      <p><strong>Then</strong> {formatActionSummary(rule, devices)}</p>
      <div className="rule-actions">
        <label className="rule-enabled">
          <input type="checkbox" role="switch" checked={rule.enabled}
            onChange={() => onToggleEnabled(rule)} />
          {rule.enabled ? 'Enabled' : 'Disabled'}
        </label>
        <button onClick={() => onEdit(rule)}>Edit</button>
        <button onClick={() => onRequestDelete(rule.id)} disabled={isConfirmingDelete}>Delete</button>
      </div>
      {isConfirmingDelete && (
        <div className="rule-actions delete-confirm" role="alert">
          <span>Delete “{rule.name}”?</span>
          <button onClick={() => onConfirmDelete(rule)}>Confirm Delete</button>
          <button onClick={onCancelDelete}>Cancel</button>
        </div>
      )}
    </article>
  );
}
