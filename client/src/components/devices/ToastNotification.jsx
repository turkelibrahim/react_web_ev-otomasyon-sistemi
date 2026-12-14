
import { useEffect, useState } from 'react';

// ========================================
// TOAST CONFIGURATION
// ========================================

const TOAST_DURATION = 5000;


// ========================================
// TOAST ICONS
// ========================================

function ToastIcon({ name, size = 24 }) {
  const icons = {
    success: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),

    error: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v6M12 17h.01" />
      </>
    ),

    close: (
      <path d="m6 6 12 12M18 6 6 18" />
    ),
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[name]}
    </svg>
  );
}


// ========================================
// TOAST NOTIFICATION COMPONENT
// ========================================

export default function ToastNotification({
  message,
  onClose,
}) {

  const [animationKey, setAnimationKey] = useState(0);

useEffect(() => {
  if (!message) return;

  setAnimationKey((previous) => previous + 1);

  const timer = setTimeout(() => {
    onClose();
  }, TOAST_DURATION);

  return () => clearTimeout(timer);
}, [message, onClose]);


  if (!message) return null;


  const isError = message.type === 'error';

  const toastType = isError
    ? 'error'
    : 'success';


  return (
    <div className="device-toast-container">

      <div
        className={`device-toast toast-${toastType}`}
        role={isError ? 'alert' : 'status'}
        aria-atomic="true"
      >

        {/* NOTIFICATION CONTENT */}

        <div className="device-toast-content">

          {/* STATUS ICON */}

          <div className="device-toast-icon">

            <ToastIcon
              name={toastType}
              size={24}
            />

          </div>


          {/* MESSAGE */}

          <div className="device-toast-information">

            <strong>
              {isError ? 'Error' : 'Success'}
            </strong>

            <p>{message.text}</p>

          </div>


          {/* CLOSE BUTTON */}

          <button
            type="button"
            className="device-toast-close"
            aria-label="Dismiss notification"
            onClick={onClose}
          >

            <ToastIcon
              name="close"
              size={18}
            />

          </button>

        </div>


        {/* AUTO DISMISS PROGRESS BAR */}
       <div
          key={animationKey}
          className="device-toast-progress"
          style={{
            animationDuration: `${TOAST_DURATION}ms`,
        }}
        />

        <div
          className="device-toast-progress-track"
          aria-hidden="true"
        >

          <div
            className="device-toast-progress"
            style={{
              animationDuration:
                `${TOAST_DURATION}ms`,
            }}
          />

        </div>

      </div>

    </div>
  );
}
