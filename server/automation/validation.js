const actions = {
  LIGHT: ['TURN_ON', 'TURN_OFF'],
  THERMOSTAT: ['SET_TEMPERATURE'],
  DOOR_LOCK: ['LOCK', 'UNLOCK'],
  MOTION_SENSOR: [],
};
const sharedDeviceRules = import('../../client/src/features/devices/deviceValidation.js');
async function validateDevice(device) {
  if (!device || typeof device.name !== 'string' || typeof device.room !== 'string' || !Object.hasOwn(actions, device.type) || !device.settings || typeof device.settings !== 'object' || Array.isArray(device.settings)) throw bad('Invalid device');
  const { validateDevice: validateSharedDevice } = await sharedDeviceRules;
  const errors = validateSharedDevice(device);
  if (Object.keys(errors).length) throw bad(Object.values(errors).join(' '));
}

function bad(message, status = 400) { const e = new Error(message); e.status = status; return e; }
function checkZone(zone) { try { if (typeof zone !== 'string' || !zone) return false; new Intl.DateTimeFormat('en', { timeZone: zone }); return true; } catch { return false; } }
function validateRule(rule, devices) {
  if (!rule || typeof rule.name !== 'string' || rule.name.trim().length < 2 || rule.name.trim().length > 80 || !['TIME', 'EVENT'].includes(rule.triggerType) || typeof rule.enabled !== 'boolean') throw bad('Invalid automation rule');
  const target = devices.find(d => d.id === Number(rule.targetDeviceId));
  if (!target || !actions[target.type].includes(rule.actionType)) throw bad('Invalid target or incompatible action');
  if (rule.actionType === 'SET_TEMPERATURE' && (rule.actionConfig?.temperatureC === '' || rule.actionConfig?.temperatureC == null || !Number.isFinite(Number(rule.actionConfig.temperatureC)) || Number(rule.actionConfig.temperatureC) < 16 || Number(rule.actionConfig.temperatureC) > 30)) throw bad('Temperature must be between 16 and 30 degrees');
  if (rule.triggerType === 'TIME') {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(rule.triggerConfig?.time || '') || !checkZone(rule.triggerConfig?.timeZone)) throw bad('Invalid time or timezone');
  } else {
    const source = devices.find(d => d.id === Number(rule.triggerDeviceId));
    if (!source || source.type !== 'MOTION_SENSOR' || rule.triggerConfig?.event !== 'MOTION_DETECTED') throw bad('Invalid motion sensor trigger');
  }
}
module.exports = { validateDevice, validateRule, bad, actions };
