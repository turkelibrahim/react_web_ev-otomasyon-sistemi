import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mockDevices } from '../src/features/devices/mockDevices.js';
import { INITIAL_MOCK_RULES } from '../src/features/automations/mockRules.js';
import { ruleToDraft, validateAutomationRule } from '../src/features/automations/automationValidation.js';

test('all sample rules reference compatible shared devices', () => {
  for (const rule of INITIAL_MOCK_RULES) {
    const result = validateAutomationRule(ruleToDraft(rule), mockDevices);
    assert.equal(result.isValid, true, `${rule.name}: ${JSON.stringify(result.errors)}`);
  }
});

test('automation rejects missing and incompatible devices', () => {
  const draft = ruleToDraft(INITIAL_MOCK_RULES[1]);
  assert.equal(validateAutomationRule({ ...draft, targetDeviceId: '999' }, mockDevices).isValid, false);
  assert.equal(validateAutomationRule({ ...draft, triggerDeviceId: '12' }, mockDevices).isValid, false);
  assert.equal(validateAutomationRule({ ...draft, targetDeviceId: '13' }, mockDevices).isValid, false);
});
