
import { useState, useRef, useCallback } from 'react';
import DeviceCard from '../components/devices/DeviceCard.jsx';
import DeviceForm from '../components/devices/DeviceForm.jsx';
import RecentActivity from '../components/devices/RecentActivity.jsx';

import {
  DEVICE_TYPES,
  DEVICE_TYPE_LABELS,
} from '../features/devices/mockDevices.js';

import {
  validateDevice,
  getDeviceStatus,
} from '../features/devices/deviceValidation.js';

import { useDevices } from '../features/devices/DeviceContext.jsx';
import '../features/devices/devices.css';
import ToastNotification from '../components/devices/ToastNotification.jsx';

// ========================================
// DASHBOARD SVG ICONS
// ========================================

function DashboardIcon({ name, size = 24 }) {
  const icons = {
    grid: (
  <>
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
    <rect x="14" y="14" width="7" height="7" rx="1" />
  </>
),

list: (
  <>
    <path d="M8 5h13M8 12h13M8 19h13" />
    <circle cx="3.5" cy="5" r="1" />
    <circle cx="3.5" cy="12" r="1" />
    <circle cx="3.5" cy="19" r="1" />
  </>
),
    home: (
      <>
        <path d="m3 10 9-7 9 7" />
        <path d="M5 9v12h14V9" />
        <path d="M9 21v-7h6v7" />
      </>
    ),

    devices: (
      <>
        <rect x="5" y="5" width="14" height="14" rx="3" />
        <rect x="9" y="9" width="6" height="6" rx="1" />
        <path d="M9 2v3M15 2v3M9 19v3M15 19v3" />
        <path d="M2 9h3M2 15h3M19 9h3M19 15h3" />
      </>
    ),

    light: (
      <>
        <path d="M9 18h6M10 22h4" />
        <path d="M9 18c0-3-4-4-4-9a7 7 0 0 1 14 0c0 5-4 6-4 9" />
      </>
    ),

    shield: (
      <>
        <path d="M12 2 3 6v6c0 5 9 10 9 10s9-5 9-10V6Z" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),

    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </>
    ),

    plus: (
      <path d="M12 5v14M5 12h14" />
    ),

    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 5 5" />
      </>
    ),

    wifi: (
      <>
        <path d="M2 8a16 16 0 0 1 20 0" />
        <path d="M5 12a11 11 0 0 1 14 0" />
        <path d="M9 16a5 5 0 0 1 6 0" />
        <circle cx="12" cy="20" r="1" />
      </>
    ),

    location: (
      <>
        <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),

    filter: (
      <>
        <path d="M3 5h18l-7 8v6l-4 2v-8Z" />
      </>
    ),

    close: (
      <path d="m6 6 12 12M18 6 6 18" />
    ),

    empty: (
      <>
        <rect x="3" y="7" width="18" height="14" rx="2" />
        <path d="M3 11h18M8 7V3h8v4" />
        <path d="M10 16h4" />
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
      {icons[name]}
    </svg>
  );
}


// ========================================
// DEVICES PAGE
// ========================================

function getSettingsActivity(device, settings) {
  switch (device.type) {
    case DEVICE_TYPES.LIGHT:
      return device.settings.on === settings.on ? null :
        settings.on ? 'Power switched on' : 'Power switched off';
    case DEVICE_TYPES.THERMOSTAT:
      return Number(device.settings.temperatureC) === Number(settings.temperatureC) ? null :
        `Temperature changed to ${settings.temperatureC}°C`;
    case DEVICE_TYPES.DOOR_LOCK:
      return device.settings.locked === settings.locked ? null :
        settings.locked ? 'Simulated door locked' : 'Simulated door unlocked';
    case DEVICE_TYPES.MOTION_SENSOR:
      return device.settings.motionDetected === settings.motionDetected ? null :
        settings.motionDetected ? 'Simulated motion detected' : 'Motion sensor cleared';
    default:
      return null;
  }
}

export default function Devices() {

  // Device state
  const { devices, setDevices, rules, nextId } = useDevices();

  // Search and filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [roomFilter, setRoomFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState('grid');
  const [sortBy, setSortBy] = useState('DEFAULT');

  // Form and confirmation states
  const [showForm, setShowForm] = useState(false);
  const [editingDevice, setEditingDevice] = useState(null);
  const [deletingDevice, setDeletingDevice] = useState(null);

  // Feedback state
  const [message, setMessage] = useState(null);

  const handleCloseToast = useCallback(() => {
    setMessage(null);
  }, []);
  // Temporary activity history for the current page session
  const [activities, setActivities] = useState([]);
  const nextActivityId = useRef(1);

  function addActivity(device, action, description) {
    const activity = {
      id: nextActivityId.current++,
      deviceId: device.id,
      deviceName: device.name,
      deviceType: device.type,
      room: device.room,
      action,
      description,
      timestamp: Date.now(),
    };

    setActivities((previous) => [activity, ...previous].slice(0, 10));
  }

  function handleClearActivity() {
    setActivities([]);
  }



  // ========================================
  // DEVICE STATISTICS
  // ========================================

  const totalDevices = devices.length;

  const rooms = [
    ...new Map(
      devices.map((device) => [
        device.room.trim().toLowerCase(),
        device.room.trim(),
      ])
    ).entries(),
  ].sort((a, b) => a[1].localeCompare(b[1]));

  const totalRooms = rooms.length;

  const lightsOn = devices.filter(
    (device) =>
      device.type === DEVICE_TYPES.LIGHT &&
      device.settings.on
  ).length;

  const totalLocks = devices.filter(
    (device) =>
      device.type === DEVICE_TYPES.DOOR_LOCK
  ).length;

  const securedDoors = devices.filter(
    (device) =>
      device.type === DEVICE_TYPES.DOOR_LOCK &&
      device.settings.locked
  ).length;

  const warningCount = devices.filter(
    (device) =>
      device.status === 'UNLOCKED' ||
      device.status === 'MOTION_DETECTED'
  ).length;

  const statistics = [
    {
      label: 'Total Devices',
      value: totalDevices,
      icon: 'devices',
      theme: 'blue',
    },
    {
      label: 'Connected Rooms',
      value: totalRooms,
      icon: 'home',
      theme: 'slate',
    },
    {
      label: 'Lights On',
      value: lightsOn,
      icon: 'light',
      theme: 'yellow',
    },
    {
      label: 'Secured Doors',
      value: `${securedDoors}/${totalLocks}`,
      icon: 'shield',
      theme: 'green',
    },
    {
      label: 'Active Alerts',
      value: warningCount,
      icon: 'bell',
      theme: warningCount > 0 ? 'orange' : 'purple',
    },
  ];


  // ========================================
  // SEARCH AND FILTERING
  // ========================================

  const filteredDevices = devices.filter((device) => {
    const query = searchQuery.trim().toLowerCase();

    const matchesSearch =
      device.name.toLowerCase().includes(query) ||
      device.room.toLowerCase().includes(query) ||
      (DEVICE_TYPE_LABELS[device.type] || device.type)
        .toLowerCase()
        .includes(query);

    const matchesType =
      typeFilter === 'ALL' ||
      device.type === typeFilter;

    const matchesRoom =
      roomFilter === 'ALL' ||
      device.room.trim().toLowerCase() === roomFilter;

    return matchesSearch && matchesType && matchesRoom;
  });

  // Sort a copy so the original device state remains unchanged.
  const sortedDevices = [...filteredDevices].sort((a, b) => {
    const compareNames = () => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });
    const hasAlert = (device) =>
      device.status === 'UNLOCKED' || device.status === 'MOTION_DETECTED';

    switch (sortBy) {
      case 'NAME_ASC':
        return compareNames();
      case 'NAME_DESC':
        return -compareNames();
      case 'TYPE':
        return (DEVICE_TYPE_LABELS[a.type] || a.type).localeCompare(
          DEVICE_TYPE_LABELS[b.type] || b.type, 'en'
        ) || compareNames();
      case 'ROOM':
        return a.room.localeCompare(b.room, 'en', { sensitivity: 'base' }) || compareNames();
      case 'ALERTS':
        return Number(hasAlert(b)) - Number(hasAlert(a));
      case 'RECENT':
        return b.id - a.id;
      default:
        return 0;
    }
  });

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    typeFilter !== 'ALL' ||
    roomFilter !== 'ALL';


  // ========================================
  // DEVICE FORM HANDLERS
  // ========================================

  function handleAddDevice() {
    setEditingDevice(null);
    setDeletingDevice(null);
    setMessage(null);
    setShowForm(true);
  }

  function handleEditDevice(device) {
    setEditingDevice(device);
    setDeletingDevice(null);
    setMessage(null);
    setShowForm(true);
  }

  function handleCancelForm() {
    setShowForm(false);
    setEditingDevice(null);
  }

  function handleSaveDevice(device) {
    const errors = validateDevice(device);

    if (Object.keys(errors).length > 0) {
      setMessage({
        type: 'error',
        text: 'Device could not be saved. Please check the fields.',
      });

      return;
    }

    const savedDevice = {
      ...device,
      settings: { ...device.settings },
      status: getDeviceStatus(
        device.type,
        device.settings
      ),
    };

    if (editingDevice) {
      setDevices((previous) =>
        previous.map((item) =>
          item.id === editingDevice.id
            ? {
                ...savedDevice,
                id: editingDevice.id,
              }
            : item
        )
      );

      addActivity(
        { ...savedDevice, id: editingDevice.id },
        'edited',
        'Device information updated'
      );

      setMessage({
        type: 'success',
        text: `${device.name} was updated successfully.`,
      });
    } else {
      const newDevice = {
        ...savedDevice,
        id: nextId.current,
      };

      nextId.current += 1;

      setDevices((previous) => [
        ...previous,
        newDevice,
      ]);

      addActivity(newDevice, 'added', 'New device added');

      setMessage({
        type: 'success',
        text: `${device.name} was added successfully.`,
      });
    }

    handleClearFilters();
    handleCancelForm();
  }


  // ========================================
  // UPDATE DEVICE SETTINGS
  // ========================================

  function handleUpdateDevice(id, settings) {
    const device = devices.find(
      (item) => item.id === id
    );

    if (!device) return;

    // Prevent conflicting updates while editing
    if (editingDevice?.id === id) {
      setMessage({
        type: 'error',
        text: 'Please save or cancel the device form first.',
      });

      return;
    }

    const updatedDevice = {
      ...device,
      settings: { ...settings },
      status: getDeviceStatus(
        device.type,
        settings
      ),
    };

    const errors = validateDevice(updatedDevice);

    if (Object.keys(errors).length > 0) {
      setMessage({
        type: 'error',
        text: 'Invalid device settings.',
      });

      return;
    }

    const description = getSettingsActivity(device, settings);
    if (!description) return;

    setDevices((previous) =>
      previous.map((item) =>
        item.id === id
          ? updatedDevice
          : item
      )
    );

    addActivity(updatedDevice, 'updated', description);

    setMessage({
      type: 'success',
      text: `${device.name} settings updated.`,
    });
  }


  // ========================================
  // DELETE DEVICE HANDLERS
  // ========================================

  function handleDeleteDevice(id) {
    const device = devices.find(
      (item) => item.id === id
    );

    if (!device) return;
    if (rules.some(rule => rule.targetDeviceId === id || rule.triggerDeviceId === id)) {
      setMessage({ type: 'error', text: 'Remove or update automation rules using this device before deleting it.' });
      return;
    }

    handleCancelForm();
    setDeletingDevice(device);
    setMessage(null);
  }

  function confirmDeleteDevice() {
    if (!deletingDevice) return;

    setDevices((previous) =>
      previous.filter(
        (device) => device.id !== deletingDevice.id
      )
    );

    addActivity(deletingDevice, 'deleted', 'Device removed');

    setMessage({
      type: 'success',
      text: `${deletingDevice.name} was deleted successfully.`,
    });

    setRoomFilter('ALL');
    setDeletingDevice(null);
  }


  // ========================================
  // RESET FILTERS
  // ========================================

  function handleClearFilters() {
    setSearchQuery('');
    setTypeFilter('ALL');
    setRoomFilter('ALL');
  }


  // ========================================
  // PAGE RENDERING
  // ========================================

  return (
    <section className="devices-page">

      {/* SMART HOME HERO */}

      <header className="smart-home-hero">

        <div className="smart-home-hero-content">

          <span className="smart-home-eyebrow">
            <DashboardIcon name="wifi" size={16} />
            SMART HOME MANAGEMENT
          </span>

          <h1>My Smart Home</h1>

          <p>
            Monitor, manage and configure your smart home
            devices from one place.
          </p>

          <div className="smart-home-hero-actions">

            <button
              type="button"
              className="smart-home-add-button"
              onClick={handleAddDevice}
            >
              <DashboardIcon name="plus" size={19} />
              Add Device
            </button>

            <span className="smart-home-simulation">
              <span className="simulation-dot" />
              Simulation Mode
            </span>

          </div>
        </div>

        <div
          className="smart-home-hero-visual"
          aria-hidden="true"
        >

          <div className="hero-orbit hero-orbit-outer" />
          <div className="hero-orbit hero-orbit-inner" />

          <div className="hero-house-icon">
            <DashboardIcon name="home" size={70} />
          </div>

          <span className="hero-floating-icon hero-light">
            <DashboardIcon name="light" size={24} />
          </span>

          <span className="hero-floating-icon hero-shield">
            <DashboardIcon name="shield" size={24} />
          </span>

          <span className="hero-floating-icon hero-wifi">
            <DashboardIcon name="wifi" size={24} />
          </span>

        </div>
      </header>


      {/* SIMULATION NOTICE */}

      <div className="smart-home-notice">
        <DashboardIcon name="devices" size={18} />

        <span>
          Devices are simulated. Changes are temporary
          and reset when you reload or log out.
        </span>
      </div>


      {/* DEVICE STATISTICS */}

      <div className="smart-home-statistics">

        {statistics.map((stat) => (
          <div
            key={stat.label}
            className={`smart-stat-card stat-${stat.theme}`}
          >

            <div className="smart-stat-icon">
              <DashboardIcon
                name={stat.icon}
                size={22}
              />
            </div>

            <strong className="smart-stat-value">
              {stat.value}
            </strong>

            <span className="smart-stat-label">
              {stat.label}
            </span>

          </div>
        ))}

      </div>


      {/* TOAST NOTIFICATION */}

      <ToastNotification
        message={message}
        onClose={handleCloseToast}
      />


      {/* ADD / EDIT DEVICE FORM */}

      {showForm && (
        <DeviceForm
          key={editingDevice?.id ?? 'new-device'}
          device={editingDevice}
          onSave={handleSaveDevice}
          onCancel={handleCancelForm}
        />
      )}


      {/* DELETE CONFIRMATION */}

      {deletingDevice && (
        <section
          className="device-delete-confirmation"
          aria-labelledby="delete-confirmation-title"
        >

          <h2 id="delete-confirmation-title">
            Delete Device
          </h2>

          <p>
            Are you sure you want to delete{' '}
            <strong>{deletingDevice.name}</strong>?
          </p>

          <p>
            This will remove the device from the current
            simulation.
          </p>

          <div className="device-form-actions">

            <button
              type="button"
              className="device-secondary-button"
              onClick={() => setDeletingDevice(null)}
            >
              Cancel
            </button>

            <button
              type="button"
              className="device-danger-button"
              onClick={confirmDeleteDevice}
            >
              Delete Device
            </button>

          </div>
        </section>
      )}


      {/* SEARCH AND FILTER TOOLBAR */}

      <div className="devices-toolbar enhanced-toolbar">

        <div className="devices-search">

          <label htmlFor="device-search">
            Search Devices
          </label>

          <div className="device-search-wrapper">

            <DashboardIcon name="search" size={19} />

            <input
              id="device-search"
              type="search"
              placeholder="Search by name, room or type..."
              value={searchQuery}
              onChange={(event) =>
                setSearchQuery(event.target.value)
              }
            />

          </div>
        </div>


        {/* DEVICE TYPE FILTER */}

        <div className="devices-filter">

          <label htmlFor="device-type-filter">
            Device Type
          </label>

          <select
            id="device-type-filter"
            value={typeFilter}
            onChange={(event) =>
              setTypeFilter(event.target.value)
            }
          >

            <option value="ALL">
              All Devices
            </option>

            {Object.values(DEVICE_TYPES).map((type) => (
              <option
                key={type}
                value={type}
              >
                {DEVICE_TYPE_LABELS[type]}
              </option>
            ))}

          </select>
        </div>


        {/* ROOM FILTER */}

        <div className="devices-filter">

          <label htmlFor="device-room-filter">
            Room
          </label>

          <select
            id="device-room-filter"
            value={roomFilter}
            onChange={(event) =>
              setRoomFilter(event.target.value)
            }
          >

            <option value="ALL">
              All Rooms
            </option>

            {rooms.map(([key, room]) => (
              <option
                key={key}
                value={key}
              >
                {room}
              </option>
            ))}

          </select>
        </div>


        {/* DEVICE SORTING */}
        <div className="devices-filter device-sort-filter">
          <label htmlFor="device-sort-by">Sort By</label>
          <select
            id="device-sort-by"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
          >
            <option value="DEFAULT">Default Order</option>
            <option value="NAME_ASC">Name (A–Z)</option>
            <option value="NAME_DESC">Name (Z–A)</option>
            <option value="TYPE">Device Type</option>
            <option value="ROOM">Room</option>
            <option value="ALERTS">Alerts First</option>
            <option value="RECENT">Recently Added</option>
          </select>
        </div>

        {/* CLEAR FILTERS */}

        {hasActiveFilters && (
          <button
            type="button"
            className="device-secondary-button clear-filters-button"
            onClick={handleClearFilters}
          >
            <DashboardIcon name="close" size={16} />
            Clear Filters
          </button>
        )}

      </div>


      {/* DEVICE LIST HEADER */}

      <div className="devices-list-header">

        <div className="device-list-title">

          <h2>My Devices</h2>

          <span className="device-count-badge">
            {totalDevices}
          </span>

        </div>

        <div className="device-list-header-actions">

          <span
            className="device-results-count"
            aria-live="polite"
          >
            Showing {filteredDevices.length} of{' '}
            {totalDevices} devices
          </span>

          <div
            className="device-view-toggle"
            role="group"
            aria-label="Device display mode"
          >

            <button
              type="button"
              className={`device-view-button ${
                viewMode === 'grid' ? 'is-active' : ''
              }`}
              aria-pressed={viewMode === 'grid'}
              onClick={() => setViewMode('grid')}
              title="Grid view"
            >
              <DashboardIcon name="grid" size={18} />
              <span>Grid</span>
            </button>

            <button
              type="button"
              className={`device-view-button ${
                viewMode === 'list' ? 'is-active' : ''
              }`}
              aria-pressed={viewMode === 'list'}
              onClick={() => setViewMode('list')}
              title="List view"
            >
              <DashboardIcon name="list" size={18} />
              <span>List</span>
            </button>

          </div>

        </div>

      </div>

      {/* DEVICE CARDS */}

      {filteredDevices.length > 0 ? (

        <div
          className={`devices-grid ${
            viewMode === 'list' ? 'devices-list-view' : 'devices-grid-view'
          }`}
        >

          {sortedDevices.map((device) => (
            <DeviceCard
              key={device.id}
              device={device}
              onUpdate={handleUpdateDevice}
              onEdit={handleEditDevice}
              onDelete={handleDeleteDevice}
            />
          ))}

        </div>

      ) : (

        /* EMPTY STATE */

        <div className="devices-empty-state">

          <div className="smart-empty-icon">
            <DashboardIcon name="empty" size={42} />
          </div>

          <h3>No Devices Found</h3>

          <p>
            {totalDevices === 0
              ? 'Add your first smart home device to get started.'
              : 'No devices match your current search or filters.'}
          </p>

          <button
            type="button"
            className="device-primary-button"
            onClick={
              totalDevices === 0
                ? handleAddDevice
                : handleClearFilters
            }
          >

            <DashboardIcon
              name={
                totalDevices === 0
                  ? 'plus'
                  : 'filter'
              }
              size={18}
            />

            {totalDevices === 0
              ? 'Add Device'
              : 'Clear Filters'}

          </button>

        </div>
      )}

      {/* RECENT ACTIVITY */}
      <RecentActivity
        activities={activities}
        onClear={handleClearActivity}
      />

    </section>
  );
}
