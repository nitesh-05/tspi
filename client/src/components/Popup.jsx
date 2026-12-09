
import React from 'react';

export default function Popup({
  open,
  title,
  message,
  type = 'success',
  onClose,
  onConfirm,
}) {
  if (!open) return null;

  const isConfirm = type === 'confirm';
  const isError = type === 'error';

  return (
    <div className="popup-overlay">
      <div className="popup-box">
        <div className={`popup-icon ${type}`}>
          {isConfirm ? '⚠' : isError ? '✕' : '✓'}
        </div>

        <h3>{title}</h3>
        <p>{message}</p>

        {isConfirm ? (
          <div className="popup-actions">
            <button className="popup-cancel" onClick={onClose}>
              Cancel
            </button>
            <button className="popup-delete" onClick={onConfirm}>
              Delete
            </button>
          </div>
        ) : (
          <button onClick={onClose}>OK</button>
        )}
      </div>
    </div>
  );
}
