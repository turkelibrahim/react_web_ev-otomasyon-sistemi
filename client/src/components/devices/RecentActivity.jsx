
import {
  DEVICE_TYPES,
} from '../../features/devices/mockDevices.js';


// ========================================
// ACTIVITY THEMES
// ========================================

const ACTIVITY_THEMES = {
  [DEVICE_TYPES.LIGHT]: 'light',
  [DEVICE_TYPES.THERMOSTAT]: 'thermostat',
  [DEVICE_TYPES.DOOR_LOCK]: 'lock',
  [DEVICE_TYPES.MOTION_SENSOR]: 'motion',
};


// ========================================
// ACTIVITY ICONS
// ========================================

function ActivityIcon({ name, size = 22 }) {
  const icons = {
    history: (
      <>
        <path d="M3 12a9 9 0 1 1 9 9" />
        <path d="M3 4v8h8" />
        <path d="M12 7v5l3 2" />
      </>
    ),

    LIGHT: (
      <>
        <path d="M9 18h6M10 22h4" />
        <path d="M9 18c0-3-4-4-4-9a7 7 0 0 1 14 0c0 5-4 6-4 9" />
      </>
    ),

    THERMOSTAT: (
      <>
        <path d="M14 14.5V5a2 2 0 0 0-4 0v9.5a5 5 0 1 0 4 0Z" />
        <path d="M12 9v8" />
      </>
    ),

    DOOR_LOCK: (
      <>
        <rect x="4" y="11" width="16" height="11" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        <path d="M12 15v3" />
      </>
    ),

    MOTION_SENSOR: (
      <>
        <circle cx="12" cy="12" r="10" />
        <circle cx="12" cy="12" r="6" />
        <circle cx="12" cy="12" r="2" />
        <path d="m12 12 8-8" />
      </>
    ),

    added: (
      <path d="M12 5v14M5 12h14" />
    ),

    edited: (
      <>
        <path d="m16 3 5 5" />
        <path d="m4 16 13-13a2 2 0 0 1 3 3L7 19l-4 1Z" />
      </>
    ),

    deleted: (
      <>
        <path d="M3 6h18M9 6V3h6v3" />
        <path d="m5 6 1 15h12l1-15" />
        <path d="M10 10v7M14 10v7" />
      </>
    ),

    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[name] || icons.history}
    </svg>
  );
}


// ========================================
// ACTIVITY TIME FORMATTER
// ========================================

function formatActivityTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString(
    'en-GB',
    {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }
  );
}


// ========================================
// RECENT ACTIVITY COMPONENT
// ========================================

export default function RecentActivity({
  activities = [],
  onClear,
}) {
  return (
    <section
      className="recent-activity-panel"
      aria-labelledby="recent-activity-title"
    >

      {/* ACTIVITY HEADER */}

      <div className="recent-activity-header">

        <div className="recent-activity-heading">

          <div className="recent-activity-header-icon">
            <ActivityIcon name="history" size={25} />
          </div>

          <div>
            <h2 id="recent-activity-title">
              Recent Activity
            </h2>

            <p>
              Track your simulated device interactions.
            </p>
          </div>

        </div>

        <div className="recent-activity-header-actions">

          <span className="activity-session-label">
            <span className="activity-session-dot" />
            Current Session
          </span>

          {activities.length > 0 && (
            <button
              type="button"
              className="activity-clear-button"
              onClick={onClear}
            >
              <ActivityIcon name="deleted" size={16} />
              Clear History
            </button>
          )}

        </div>
      </div>


      {/* ACTIVITY SUMMARY */}

      <div className="recent-activity-summary">
        <span>
          Latest {activities.length} of up to 10 activities
        </span>

        <span>Newest first</span>
      </div>


      {/* ACTIVITY LIST */}

      {activities.length > 0 ? (

        <ul
          className="recent-activity-list"
          aria-label="Device activity history"
        >

          {activities.map((activity) => {
            const theme =
              activity.action === 'deleted'
                ? 'deleted'
                : ACTIVITY_THEMES[activity.deviceType]
                  || 'default';

            const iconName =
              ['added', 'edited', 'deleted'].includes(
                activity.action
              )
                ? activity.action
                : activity.deviceType;

            return (
              <li
                key={activity.id}
                className={`activity-item activity-${theme}`}
              >

                <div className="activity-item-icon">
                  <ActivityIcon
                    name={iconName}
                    size={22}
                  />
                </div>

                <div className="activity-item-information">

                  <strong>
                    {activity.deviceName}
                  </strong>

                  <p>
                    {activity.description}
                  </p>

                  <span className="activity-room">
                    {activity.room}
                  </span>

                </div>

                <div className="activity-item-time">

                  <ActivityIcon
                    name="clock"
                    size={15}
                  />

                  <time
                    dateTime={
                      new Date(
                        activity.timestamp
                      ).toISOString()
                    }
                  >
                    {formatActivityTime(
                      activity.timestamp
                    )}
                  </time>

                </div>

              </li>
            );
          })}

        </ul>

      ) : (

        /* EMPTY ACTIVITY STATE */

        <div className="activity-empty-state">

          <div className="activity-empty-icon">
            <ActivityIcon
              name="history"
              size={38}
            />
          </div>

          <h3>No Activity Yet</h3>

          <p>
            Interact with your devices to see
            their activity history here.
          </p>

        </div>
      )}


      {/* ACTIVITY FOOTER */}

      <div className="recent-activity-footer">

        <ActivityIcon name="clock" size={16} />

        <span>
          Activity history is temporary and resets
          when you leave or reload this page.
        </span>

      </div>

    </section>
  );
}
