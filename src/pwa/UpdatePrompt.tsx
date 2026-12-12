import { useRegisterSW } from 'virtual:pwa-register/react';
import { useI18n } from '../i18n/I18nContext';

export function UpdatePrompt() {
  const { t } = useI18n();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh && !offlineReady) return null;

  return (
    <div className="update-banner glass-secondary" role="status" aria-live="polite">
      <span>
        {needRefresh ? t('pwa.newVersion') : t('pwa.offlineReady')}
      </span>
      <div className="update-actions">
        {needRefresh && (
          <button
            type="button"
            className="btn btn-primary btn-small"
            onClick={() => void updateServiceWorker(true)}
          >
            {t('pwa.reload')}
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
          {t('pwa.dismiss')}
        </button>
      </div>
    </div>
  );
}
