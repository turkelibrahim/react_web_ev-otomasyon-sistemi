import { createContext, useContext, useRef, useState } from 'react';
import { mockDevices } from './mockDevices.js';
import { INITIAL_MOCK_RULES } from '../automations/mockRules.js';

const DeviceContext = createContext(null);
export function DeviceProvider({ children }) {
  const [devices, setDevices] = useState(() => mockDevices.map(device => ({ ...device, settings: { ...device.settings } })));
  const [rules, setRules] = useState(() => INITIAL_MOCK_RULES.map(rule => ({ ...rule })));
  const nextId = useRef(Math.max(0, ...mockDevices.map(device => device.id)) + 1);
  return <DeviceContext.Provider value={{ devices, setDevices, rules, setRules, nextId }}>{children}</DeviceContext.Provider>;
}
export const useDevices = () => useContext(DeviceContext);
