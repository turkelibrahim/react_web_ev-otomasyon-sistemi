import { useState } from 'react';
import AutomationCard from '../components/automations/AutomationCard.jsx';
import AutomationForm from '../components/automations/AutomationForm.jsx';
import { MOCK_DEVICES } from '../features/automations/mockDevices.js';
import { INITIAL_MOCK_RULES } from '../features/automations/mockRules.js';
import { TRIGGER_TYPES } from '../features/automations/automationValidation.js';
import '../features/automations/automations.css';

export default function Automations() {
  const [rules, setRules] = useState(INITIAL_MOCK_RULES);
  const [mode, setMode] = useState('idle'); // 'idle' | 'create' | 'edit'
  const [editingRuleId, setEditingRuleId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [filterTrigger, setFilterTrigger] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [feedback, setFeedback] = useState(null);

  const editingRule =
    mode === 'edit' ? rules.find((rule) => rule.id === editingRuleId) ?? null : null;

  const activeCount = rules.filter((rule) => rule.enabled).length;
  const timeCount = rules.filter((rule) => rule.triggerType === TRIGGER_TYPES.TIME).length;
  const eventCount = rules.filter((rule) => rule.triggerType === TRIGGER_TYPES.EVENT).length;

  const filteredRules = rules.filter((rule) => {
    if (filterTrigger !== 'ALL' && rule.triggerType !== filterTrigger) return false;
    if (filterStatus === 'ENABLED' && !rule.enabled) return false;
    if (filterStatus === 'DISABLED' && rule.enabled) return false;
    return true;
  });

  function openCreateForm() {
    setMode('create');
    setEditingRuleId(null);
    setConfirmDeleteId(null);
  }

  function openEditForm(rule) {
    setMode('edit');
    setEditingRuleId(rule.id);
    setConfirmDeleteId(null);
  }

  function closeForm() {
    setMode('idle');
    setEditingRuleId(null);
  }

  function handleSaveRule(normalizedRule) {
    if (mode === 'edit' && editingRule) {
      const updatedRule = { ...normalizedRule, id: editingRule.id };
      setRules((prev) =>
        prev.map((rule) => (rule.id === editingRule.id ? updatedRule : rule))
      );
      setFeedback({
        type: 'success',
        message: `Rule "${updatedRule.name}" updated.`,
      });
      closeForm();
      return;
    }

    const nextId = rules.reduce((max, rule) => (rule.id > max ? rule.id : max), 0) + 1;
    const createdRule = { ...normalizedRule, id: nextId };
    setRules((prev) => [createdRule, ...prev]);
    setFeedback({
      type: 'success',
      message: `Rule "${createdRule.name}" created.`,
    });
    closeForm();
  }

  function handleToggleEnabled(ruleId) {
    let toggledRule = null;
    setRules((prev) =>
      prev.map((rule) => {
        if (rule.id !== ruleId) return rule;
        toggledRule = { ...rule, enabled: !rule.enabled };
        return toggledRule;
      })
    );
    if (toggledRule) {
      setFeedback({
        type: 'info',
        message: `Rule "${toggledRule.name}" ${toggledRule.enabled ? 'enabled' : 'disabled'}.`,
      });
    }
  }

  function handleConfirmDelete(ruleId) {
    const targetRule = rules.find((rule) => rule.id === ruleId);
    setRules((prev) => prev.filter((rule) => rule.id !== ruleId));
    setConfirmDeleteId(null);
    if (editingRuleId === ruleId) {
      closeForm();
    }
    if (targetRule) {
      setFeedback({
        type: 'success',
        message: `Rule "${targetRule.name}" deleted.`,
      });
    }
  }

  function handleRestoreSamples() {
    setRules(INITIAL_MOCK_RULES);
    setFilterTrigger('ALL');
    setFilterStatus('ALL');
    setConfirmDeleteId(null);
    closeForm();
    setFeedback({
      type: 'info',
      message: 'Sample automation rules restored.',
    });
  }

  function handleResetFilters() {
    setFilterTrigger('ALL');
    setFilterStatus('ALL');
  }

  return (
    <div className="automations-page">
      <header className="automations-header">
        <div>
          <h1>Automations</h1>
          <p className="automations-subtitle">
            Create and manage TIME (HH:mm) and EVENT (motion sensor) rules using Phase 1 client
            state and shared mock devices.
          </p>
        </div>
        <button
          type="button"
          className="automations-btn automations-btn--primary"
          onClick={openCreateForm}
          disabled={mode === 'create'}
        >
          + New Automation Rule
        </button>
      </header>

      <section className="automations-stats" aria-label="Automation summary">
        <div className="automations-stat-card">
          <span className="automations-stat-value">{rules.length}</span>
          <span className="automations-stat-label">Total Rules</span>
        </div>
        <div className="automations-stat-card">
          <span className="automations-stat-value">{activeCount}</span>
          <span className="automations-stat-label">Enabled</span>
        </div>
        <div className="automations-stat-card">
          <span className="automations-stat-value">{timeCount}</span>
          <span className="automations-stat-label">TIME Rules</span>
        </div>
        <div className="automations-stat-card">
          <span className="automations-stat-value">{eventCount}</span>
          <span className="automations-stat-label">EVENT Rules</span>
        </div>
      </section>

      {feedback && (
        <div
          className={`automations-banner${
            feedback.type === 'success' ? ' automations-banner--success' : ''
          }`}
          role="status"
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            className="automations-banner-close"
            onClick={() => setFeedback(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      {mode !== 'idle' && (
        <AutomationForm
          key={editingRule ? `edit-${editingRule.id}` : 'create-new'}
          devices={MOCK_DEVICES}
          initialRule={editingRule}
          onSubmit={handleSaveRule}
          onCancel={closeForm}
        />
      )}

      <section className="automations-panel" aria-labelledby="automation-list-heading">
        <div className="automations-toolbar">
          <h2 id="automation-list-heading">
            Automation Rules ({filteredRules.length})
          </h2>

          <div className="automations-filters">
            <label>
              <span>Trigger</span>
              <select
                value={filterTrigger}
                onChange={(e) => setFilterTrigger(e.target.value)}
                aria-label="Filter by trigger type"
              >
                <option value="ALL">All types</option>
                <option value={TRIGGER_TYPES.TIME}>TIME</option>
                <option value={TRIGGER_TYPES.EVENT}>EVENT</option>
              </select>
            </label>

            <label>
              <span>Status</span>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                aria-label="Filter by status"
              >
                <option value="ALL">All statuses</option>
                <option value="ENABLED">Enabled</option>
                <option value="DISABLED">Disabled</option>
              </select>
            </label>
          </div>
        </div>

        {rules.length === 0 ? (
          <div className="automations-empty">
            <h3>No automation rules yet</h3>
            <p>
              Create your first TIME or EVENT automation rule, or restore the sample Phase 1
              rules.
            </p>
            <div className="automations-form-actions">
              <button
                type="button"
                className="automations-btn automations-btn--primary"
                onClick={openCreateForm}
              >
                + New Automation Rule
              </button>
              <button
                type="button"
                className="automations-btn automations-btn--secondary"
                onClick={handleRestoreSamples}
              >
                Restore Sample Rules
              </button>
            </div>
          </div>
        ) : filteredRules.length === 0 ? (
          <div className="automations-empty">
            <h3>No rules match the current filters</h3>
            <p>Adjust your trigger or status filter to view existing automation rules.</p>
            <button
              type="button"
              className="automations-btn automations-btn--secondary"
              onClick={handleResetFilters}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="automations-list">
            {filteredRules.map((rule) => (
              <AutomationCard
                key={rule.id}
                rule={rule}
                devices={MOCK_DEVICES}
                isEditing={mode === 'edit' && editingRuleId === rule.id}
                isConfirmingDelete={confirmDeleteId === rule.id}
                onToggleEnabled={handleToggleEnabled}
                onEdit={openEditForm}
                onRequestDelete={(id) => setConfirmDeleteId(id)}
                onConfirmDelete={handleConfirmDelete}
                onCancelDelete={() => setConfirmDeleteId(null)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
