
import { useId } from 'react';

import {
  DEVICE_TYPES,
} from '../../features/devices/mockDevices.js';

function LightVisual({ on }) {
  const glowId = useId();

  return (
    <div className={`device-visual light-visual ${
      on ? 'light-on' : 'light-off'
    }`}>
      <svg viewBox="0 0 280 170" aria-hidden="true">
        <defs>
          <radialGradient id={glowId}>
            <stop offset="0%" stopColor="#ffd76a" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#ffd76a" stopOpacity="0" />
          </radialGradient>
        </defs>

        <ellipse
          className="light-glow"
          cx="140"
          cy="80"
          rx="125"
          ry="85"
          fill={`url(#${glowId})`}
        />

        <g className="light-rays">
          {Array.from({ length: 8 }, (_, index) => (
            <line
              key={index}
              x1="140"
              y1="13"
              x2="140"
              y2="26"
              transform={`rotate(${index * 45} 140 80)`}
              stroke="#eab849"
              strokeWidth="3"
              strokeLinecap="round"
            />
          ))}
        </g>

        <path
          className="light-bulb"
          d="M120 116
             C120 102 100 94 100 70
             A40 40 0 0 1 180 70
             C180 94 160 102 160 116 Z"
          strokeWidth="2.5"
        />

        <path
          className="light-filament"
          d="M130 115 L130 85 L140 95 L150 85 L150 115"
          fill="none"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <rect
          x="120"
          y="116"
          width="40"
          height="24"
          rx="5"
          fill="#94a3b8"
        />

        <path
          d="M124 122 H156 M124 130 H156"
          stroke="#64748b"
          strokeWidth="2"
        />

        <path
          d="M130 140 H150 L145 147 H135 Z"
          fill="#64748b"
        />
      </svg>

      <span className="visual-state-label">
        {on ? 'ILLUMINATED' : 'LIGHTS OFF'}
      </span>
    </div>
  );
}

function ThermostatVisual({ temperature }) {
  const progress = Math.max(
    0,
    Math.min(100, ((temperature - 16) / 14) * 100)
  );

  const mode =
    temperature <= 19
      ? 'cool'
      : temperature >= 25
        ? 'warm'
        : 'moderate';

  return (
    <div className={`device-visual thermostat-visual ${mode}`}>
      <svg viewBox="0 0 280 170" aria-hidden="true">
        <path
          d="M78 133 A80 80 0 1 1 202 133"
          className="temperature-track"
          fill="none"
          strokeWidth="12"
          strokeLinecap="round"
        />

        <path
          d="M78 133 A80 80 0 1 1 202 133"
          className="temperature-progress"
          fill="none"
          strokeWidth="12"
          strokeLinecap="round"
          pathLength="100"
          strokeDasharray={`${progress} 100`}
        />

        <text
          x="140"
          y="94"
          textAnchor="middle"
          className="temperature-value"
        >
          {temperature}°
        </text>

        <text
          x="140"
          y="116"
          textAnchor="middle"
          className="temperature-caption"
        >
          TARGET TEMPERATURE
        </text>

        <text
          x="65"
          y="156"
          className="temperature-limit"
        >
          16°
        </text>

        <text
          x="198"
          y="156"
          className="temperature-limit"
        >
          30°
        </text>
      </svg>

      <span className="visual-state-label">
        {mode === 'cool'
          ? 'COOL'
          : mode === 'warm'
            ? 'WARM'
            : 'MODERATE'}
      </span>
    </div>
  );
}

function DoorLockVisual({ locked }) {
  return (
    <div className={`device-visual lock-visual ${
      locked ? 'is-locked' : 'is-unlocked'
    }`}>
      <svg viewBox="0 0 280 170" aria-hidden="true">
        <circle
          cx="140"
          cy="85"
          r="70"
          className="lock-outer-circle"
        />

        <circle
          cx="140"
          cy="85"
          r="55"
          className="lock-inner-circle"
        />

        <g className="lock-shackle">
          <path
            d="M119 78 V58
               A21 21 0 0 1 161 58
               V78"
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            strokeLinecap="round"
          />
        </g>

        <rect
          x="108"
          y="76"
          width="64"
          height="53"
          rx="10"
          fill="currentColor"
        />

        <circle
          cx="140"
          cy="96"
          r="6"
          fill="white"
        />

        <rect
          x="137"
          y="96"
          width="6"
          height="14"
          rx="3"
          fill="white"
        />
      </svg>

      <span className="visual-state-label">
        {locked ? 'SECURED' : 'UNLOCKED'}
      </span>
    </div>
  );
}

function MotionSensorVisual({ motionDetected }) {
  return (
    <div className={`device-visual motion-visual ${
      motionDetected ? 'motion-detected' : 'motion-clear'
    }`}>
      <svg viewBox="0 0 280 170" aria-hidden="true">
        {[25, 48, 70].map((radius) => (
          <circle
            key={radius}
            cx="140"
            cy="85"
            r={radius}
            className="radar-ring"
          />
        ))}

        <path
          d="M70 85 H210 M140 15 V155"
          className="radar-grid"
        />

        <g className="radar-sweep">
          <path
            d="M140 85 L140 15
               A70 70 0 0 1 210 85 Z"
            fill="currentColor"
            opacity="0.15"
          />

          <line
            x1="140"
            y1="85"
            x2="210"
            y2="85"
            stroke="currentColor"
            strokeWidth="2"
          />
        </g>

        <circle
          cx="140"
          cy="85"
          r="5"
          fill="currentColor"
        />

        {motionDetected && (
          <g className="motion-target">
            <circle
              cx="172"
              cy="52"
              r="17"
              className="motion-pulse"
            />

            <circle
              cx="172"
              cy="52"
              r="6"
              fill="currentColor"
            />
          </g>
        )}
      </svg>

      <span className="visual-state-label">
        {motionDetected
          ? 'MOVEMENT DETECTED'
          : 'MONITORING AREA'}
      </span>
    </div>
  );
}

export default function DeviceVisual({ device }) {
  const { type, settings } = device;

  switch (type) {
    case DEVICE_TYPES.LIGHT:
      return <LightVisual on={settings.on} />;

    case DEVICE_TYPES.THERMOSTAT:
      return (
        <ThermostatVisual
          temperature={settings.temperatureC}
        />
      );

    case DEVICE_TYPES.DOOR_LOCK:
      return (
        <DoorLockVisual locked={settings.locked} />
      );

    case DEVICE_TYPES.MOTION_SENSOR:
      return (
        <MotionSensorVisual
          motionDetected={settings.motionDetected}
        />
      );

    default:
      return null;
  }
}
