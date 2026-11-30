import { useEffect } from "react";

interface Props {
  studentId: string;
  studentName: string;
  resultLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ConfirmModal({
  studentId,
  studentName,
  resultLabel,
  onCancel,
  onConfirm,
}: Props) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onCancel]);

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={onCancel}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        aria-describedby="confirm-modal-desc"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="modal-badge" aria-hidden="true">!</div>
          <h2 id="confirm-modal-title">Confirm Assessment Result</h2>
        </div>

        <p id="confirm-modal-desc" className="modal-body">
          Confirm recording <strong>{resultLabel}</strong> for{" "}
          <strong>{studentName}</strong> (<span className="modal-id">{studentId}</span>)?
          This action cannot be undone.
        </p>

        <div className="modal-actions">
          <button
            type="button"
            className="modal-cancel-btn"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="modal-confirm-btn"
            onClick={onConfirm}
            autoFocus
          >
            Confirm &amp; Save
          </button>
        </div>
      </div>
    </div>
  );
}

