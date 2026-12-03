export default function ErrorBanner({ message, onClose }) {
  if (!message) return null;
  return (
    <div className="alert alert-error" role="alert">
      <span>{message}</span>
      {onClose && (
        <button type="button" className="btn btn-sm btn-secondary" onClick={onClose}>
          Dismiss
        </button>
      )}
    </div>
  );
}
