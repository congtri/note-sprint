import { useRegisterSW } from 'virtual:pwa-register/react';

export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh && !offlineReady) return null;

  return (
    <div className="update-banner" role="status" aria-live="polite">
      <span>
        {needRefresh
          ? 'A new version is ready. Reload to update.'
          : 'Ready to work offline.'}
      </span>
      <div className="update-actions">
        {needRefresh && (
          <button
            type="button"
            className="btn btn-primary btn-small"
            onClick={() => void updateServiceWorker(true)}
          >
            Reload
          </button>
        )}
        <button
          type="button"
          className="btn btn-ghost btn-small"
          onClick={() => {
            setNeedRefresh(false);
            setOfflineReady(false);
          }}
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
