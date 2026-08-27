import { useEffect } from 'react';
import { useScheduleStore } from '../store/scheduleStore';

export function ToastView() {
  const toast = useScheduleStore((s) => s.toast);
  const dismissToast = useScheduleStore((s) => s.dismissToast);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(dismissToast, 4000);
    return () => clearTimeout(timer);
  }, [toast, dismissToast]);

  if (!toast) return null;

  return (
    <div className={`toast toast--${toast.tone}`} role="status">
      {toast.message}
      <button type="button" className="toast__close" onClick={dismissToast} aria-label="Закрыть">
        ×
      </button>
    </div>
  );
}
