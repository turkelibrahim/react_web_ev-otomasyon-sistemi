import { useState } from 'react';
import AutomationCard from '../components/automations/AutomationCard.jsx';
import AutomationForm from '../components/automations/AutomationForm.jsx';
import { useDevices } from '../features/devices/DeviceContext.jsx';
import '../features/automations/automations.css';

export default function Automations() {
  const { devices, rules, saveRule: persistRule, removeRule } = useDevices();
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [triggerFilter, setTriggerFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [message, setMessage] = useState('');
  const editingRule = rules.find(rule => rule.id === editingId);
  const visibleRules = rules.filter(rule => {
    const status = rule.enabled ? 'ENABLED' : 'DISABLED';
    return (triggerFilter === 'ALL' || rule.triggerType === triggerFilter)
      && (statusFilter === 'ALL' || status === statusFilter);
  });

  function openForm(rule) {
    setEditingId(rule?.id ?? null);
    setFormOpen(true);
    setDeleteId(null);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
  }

  async function saveRule(rule) {
    try { await persistRule(rule); setMessage(editingRule ? 'Rule updated.' : 'Rule created.'); closeForm(); }
    catch (error) { setMessage(error.message); }
  }

  async function toggleRule(rule) {
    try { await persistRule({ ...rule, enabled: !rule.enabled }); setMessage(rule.enabled ? 'Rule disabled.' : 'Rule enabled.'); }
    catch (error) { setMessage(error.message); }
  }

  async function deleteRule(rule) {
    try { await removeRule(rule.id); setDeleteId(null); if (editingId === rule.id) closeForm(); setMessage('Rule deleted.'); }
    catch (error) { setMessage(error.message); }
  }

  function resetFilters() {
    setTriggerFilter('ALL');
    setStatusFilter('ALL');
  }


  return (
    <div className="automations-page">
      <header className="rule-toolbar">
        <h1>Automations</h1>
        <button className="primary" onClick={() => openForm()} disabled={formOpen && !editingRule}>
          New Automation Rule
        </button>
      </header>
      <p className="rule-summary">
        {rules.length} rules · {rules.filter(rule => rule.enabled).length} enabled ·{' '}
        {rules.filter(rule => rule.triggerType === 'TIME').length} time ·{' '}
        {rules.filter(rule => rule.triggerType === 'EVENT').length} event
      </p>
      {message && (
        <div className="rule-toolbar rule-message" role="status">
          {message}
          <button onClick={() => setMessage('')}>Dismiss</button>
        </div>
      )}
      {formOpen && (
        <AutomationForm key={editingId ?? 'new'} devices={devices} initialRule={editingRule}
          onSubmit={saveRule} onCancel={closeForm} />
      )}

      <section aria-label="Automation rules">
        <div className="rule-toolbar">
          <h2>Rules ({visibleRules.length})</h2>
          <div className="rule-actions">
            <label>Trigger <select value={triggerFilter} onChange={e => setTriggerFilter(e.target.value)}>
              <option value="ALL">All types</option>
              <option value="TIME">TIME</option>
              <option value="EVENT">EVENT</option>
            </select></label>
            <label>Status <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="ALL">All statuses</option>
              <option value="ENABLED">Enabled</option>
              <option value="DISABLED">Disabled</option>
            </select></label>
          </div>
        </div>
        {visibleRules.map(rule => (
          <AutomationCard key={rule.id} rule={rule} devices={devices}
            isEditing={rule.id === editingId} isConfirmingDelete={rule.id === deleteId}
            onEdit={openForm} onToggleEnabled={toggleRule} onRequestDelete={setDeleteId}
            onConfirmDelete={deleteRule} onCancelDelete={() => setDeleteId(null)} />
        ))}
        {rules.length === 0 && (
          <div className="rule-card">
            <p>No automation rules yet.</p>

          </div>
        )}
        {rules.length > 0 && visibleRules.length === 0 && (
          <div className="rule-card">
            <p>No rules match these filters.</p>
            <button onClick={resetFilters}>Reset Filters</button>
          </div>
        )}
      </section>
    </div>
  );
}
