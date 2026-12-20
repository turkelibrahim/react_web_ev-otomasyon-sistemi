const crypto = require('crypto');
const { actions } = require('./validation');
function createEngine(db, clock = () => new Date()) {
  function execute(rule, occurrenceKey, now = clock()) {
    return db.transaction(() => {
      if (db.prepare('SELECT 1 FROM automation_executions WHERE automation_id = ? AND occurrence_key = ?').get(rule.id, occurrenceKey)) return false;
      const when = now.toISOString();
      const target = db.prepare('SELECT d.*, t.code AS type FROM devices d JOIN device_types t ON t.id = d.device_type_id WHERE d.id = ? AND d.user_id = ?').get(rule.device_id, rule.user_id);
      let result = 'SUCCESS', detail;
      const action = JSON.parse(rule.action_json);
      try {
        if (!target || !actions[target.type]?.includes(action.type)) throw new Error('Target or action is no longer available');
        let state = JSON.parse(target.state_json);
        if (!state.settings) state = { room: state.room || 'Unassigned', settings: state };
        if (action.type === 'TURN_ON') state.settings.on = true;
        else if (action.type === 'TURN_OFF') state.settings.on = false;
        else if (action.type === 'LOCK') state.settings.locked = true;
        else if (action.type === 'UNLOCK') state.settings.locked = false;
        else if (action.type === 'SET_TEMPERATURE') {
          const temp = Number(action.config?.temperatureC);
          if (!Number.isFinite(temp) || temp < 16 || temp > 30) throw new Error('Invalid target temperature');
          state.settings.temperatureC = temp;
        }
        db.prepare('UPDATE devices SET state_json = ? WHERE id = ? AND user_id = ?').run(JSON.stringify(state), target.id, rule.user_id);
        detail = `${rule.name}: ${target.name} — ${action.type} succeeded at ${when}.`;
      } catch (err) { result = 'FAILURE'; detail = `${rule.name}: ${target?.name || 'device'} — ${action.type || 'action'} failed at ${when}: ${err.message}.`; }
      db.prepare('INSERT INTO automation_executions (automation_id, user_id, occurrence_key, result, executed_at) VALUES (?, ?, ?, ?, ?)').run(rule.id, rule.user_id, occurrenceKey, result, when);
      db.prepare('INSERT INTO notifications (user_id, message) VALUES (?, ?)').run(rule.user_id, detail);
      db.prepare('INSERT INTO activity_logs (user_id, device_id, action, details_json) VALUES (?, ?, ?, ?)').run(rule.user_id, target?.id ?? null, 'AUTOMATION_' + result, JSON.stringify({ automationId: rule.id, name: rule.name, action: action.type, executedAt: when }));
      return true;
    })();
  }
  function tick(now = clock()) {
    const rules = db.prepare("SELECT * FROM automations WHERE enabled = 1 AND trigger_type = 'TIME'").all();
    for (const rule of rules) {
      const trigger = JSON.parse(rule.trigger_json);
      try {
        const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: trigger.timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now).map(p => [p.type, p.value]));
        if (`${parts.hour}:${parts.minute}` === trigger.time) execute(rule, `daily:${parts.year}-${parts.month}-${parts.day}:${trigger.time}`, now);
      } catch (err) { console.error('Scheduler error for rule', rule.id, err.message); }
    }
  }
  function motion(userId, sensorId, now = clock()) {
    const occurrence = crypto.randomUUID();
    for (const rule of db.prepare("SELECT * FROM automations WHERE user_id = ? AND enabled = 1 AND trigger_type = 'EVENT'").all(userId)) {
      const trigger = JSON.parse(rule.trigger_json);
      if (trigger.deviceId === sensorId && trigger.event === 'MOTION_DETECTED') execute(rule, `event:${occurrence}`, now);
    }
  }
  return { execute, tick, motion };
}
module.exports = { createEngine };
