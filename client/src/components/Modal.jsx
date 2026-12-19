import { useEffect } from "react";

// Reusable confirm dialog controlled by the parent through props
export default function Modal({ open, onCancel, onConfirm }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onCancel();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  return (
    <div className={open ? "modal-overlay is-open" : "modal-overlay"}
      onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="modal-box">
        <h3 className="modal-title">Удалить продукт?</h3>
        <p className="modal-text muted">Это действие нельзя отменить.</p>
        <div className="modal-actions">
          <button className="btn btn-secondary" type="button" onClick={onCancel}>Отмена</button>
          <button className="btn btn-danger" type="button" onClick={onConfirm}>Удалить</button>
        </div>
      </div>
    </div>
  );
}
