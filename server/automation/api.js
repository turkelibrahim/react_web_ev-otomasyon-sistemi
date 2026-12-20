const express = require('express');
const { validateDevice, validateRule, bad } = require('./validation');
function mapDevice(row) {
    const state = JSON.parse(row.state_json);
    // Phase 0 stored the device state directly; newer rows wrap it with room metadata.
    const defaults = { LIGHT: { on: false }, THERMOSTAT: { temperatureC: 21 }, DOOR_LOCK: { locked: true }, MOTION_SENSOR: { motionDetected: false } };
    const settings = { ...defaults[row.type], ...(state.settings || state) };
    const status = row.type === 'LIGHT' ? (settings.on ? 'ON' : 'OFF') : row.type === 'THERMOSTAT' ? 'ACTIVE' : row.type === 'DOOR_LOCK' ? (settings.locked ? 'LOCKED' : 'UNLOCKED') : (settings.motionDetected ? 'MOTION_DETECTED' : 'CLEAR');
    return { id: row.id, name: row.name, type: row.type, room: state.room || 'Unassigned', settings, status };
}
function createAutomationApi(db, engine) {
  const router = express.Router();
  const deviceRows = db.prepare('SELECT d.*, t.code AS type FROM devices d JOIN device_types t ON t.id = d.device_type_id WHERE d.user_id = ? ORDER BY d.id');
  function devices(userId) { return deviceRows.all(userId).map(mapDevice); }
  function mapRule(row) {
    const trigger = JSON.parse(row.trigger_json), action = JSON.parse(row.action_json);
    return { id: row.id, name: row.name, enabled: !!row.enabled, triggerType: row.trigger_type, triggerConfig: row.trigger_type === 'TIME' ? { time: trigger.time, timeZone: trigger.timeZone } : { event: trigger.event }, triggerDeviceId: trigger.deviceId ?? null, targetDeviceId: row.device_id, actionType: action.type, actionConfig: action.config || {} };
  }
  function getRule(id, uid) { return db.prepare('SELECT * FROM automations WHERE id = ? AND user_id = ?').get(id, uid); }
  function sendError(fn) { return (req, res, next) => { Promise.resolve().then(() => fn(req, res)).catch(next); }; }
  router.get('/devices', sendError((req, res) => res.json(devices(req.user.id))));
  router.post('/devices', sendError(async (req, res) => {
    const d = req.body; await validateDevice(d);
    const type = db.prepare('SELECT id FROM device_types WHERE code = ?').get(d.type);
    const result = db.prepare('INSERT INTO devices (user_id, device_type_id, name, state_json) VALUES (?, ?, ?, ?)').run(req.user.id, type.id, d.name.trim(), JSON.stringify({ room: d.room.trim(), settings: d.settings }));
    res.status(201).json(devices(req.user.id).find(x => x.id === Number(result.lastInsertRowid)));
  }));
  router.put('/devices/:id', sendError(async (req, res) => {
    const d = req.body; await validateDevice(d);
    const previous = devices(req.user.id).find(device => device.id === Number(req.params.id));
    if (!previous) throw bad('Device not found', 404);
    if (d.type !== previous.type) throw bad('Device type cannot be changed');
    db.transaction(() => {
      db.prepare('UPDATE devices SET name = ?, state_json = ? WHERE id = ? AND user_id = ?').run(d.name.trim(), JSON.stringify({ room: d.room.trim(), settings: d.settings }), previous.id, req.user.id);
      if (d.type === 'MOTION_SENSOR' && !previous.settings.motionDetected && d.settings.motionDetected) engine.motion(req.user.id, previous.id);
    })();
    res.json(devices(req.user.id).find(x => x.id === previous.id));
  }));
  router.delete('/devices/:id', sendError((req, res) => {
    const id = Number(req.params.id), uid = req.user.id;
    if (!devices(uid).some(d => d.id === id)) throw bad('Device not found', 404);
    const references = db.prepare('SELECT * FROM automations WHERE user_id = ?').all(uid).some(r => r.device_id === id || JSON.parse(r.trigger_json).deviceId === id);
    if (references) throw bad('Remove or update automation rules using this device first', 409);
    db.prepare('DELETE FROM devices WHERE id = ? AND user_id = ?').run(id, uid); res.json({ message: 'Deleted' });
  }));
  router.get('/automations', sendError((req, res) => res.json(db.prepare('SELECT * FROM automations WHERE user_id = ? ORDER BY id DESC').all(req.user.id).map(mapRule))));
  function writeRule(req, res, isNew) {
    const uid = req.user.id, rule = req.body; validateRule(rule, devices(uid));
    const trigger = rule.triggerType === 'TIME' ? { time: rule.triggerConfig.time, timeZone: rule.triggerConfig.timeZone } : { event: 'MOTION_DETECTED', deviceId: Number(rule.triggerDeviceId) };
    const action = { type: rule.actionType, config: rule.actionConfig || {} };
    let id;
    if (isNew) id = Number(db.prepare('INSERT INTO automations (user_id, device_id, name, enabled, trigger_type, trigger_json, action_json) VALUES (?, ?, ?, ?, ?, ?, ?)').run(uid, Number(rule.targetDeviceId), rule.name.trim(), Number(rule.enabled), rule.triggerType, JSON.stringify(trigger), JSON.stringify(action)).lastInsertRowid);
    else { id = Number(req.params.id); if (!getRule(id, uid)) throw bad('Automation not found', 404); db.prepare('UPDATE automations SET device_id = ?, name = ?, enabled = ?, trigger_type = ?, trigger_json = ?, action_json = ? WHERE id = ? AND user_id = ?').run(Number(rule.targetDeviceId), rule.name.trim(), Number(rule.enabled), rule.triggerType, JSON.stringify(trigger), JSON.stringify(action), id, uid); }
    res.status(isNew ? 201 : 200).json(mapRule(getRule(id, uid)));
  }
  router.post('/automations', sendError((req, res) => writeRule(req, res, true)));
  router.put('/automations/:id', sendError((req, res) => writeRule(req, res, false)));
  router.delete('/automations/:id', sendError((req, res) => { const result = db.prepare('DELETE FROM automations WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id); if (!result.changes) throw bad('Automation not found', 404); res.json({ message: 'Deleted' }); }));
  router.get('/notifications', sendError((req, res) => res.json(db.prepare('SELECT id, message, is_read AS isRead, created_at AS createdAt FROM notifications WHERE user_id = ? ORDER BY id DESC').all(req.user.id))));
  router.patch('/notifications/:id', sendError((req, res) => { const result = db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id); if (!result.changes) throw bad('Notification not found', 404); res.json({ message: 'Marked read' }); }));
  return router;
}
module.exports = { createAutomationApi, mapDevice };
