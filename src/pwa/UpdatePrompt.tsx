import { useRegisterSW } from 'virtual:pwa-register/react';
import { useI18n } from '../i18n/I18nContext';

export function UpdatePrompt() {
  const { t } = useI18n();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;

  return (
    <div className="update-banner glass-secondary" role="status" aria-live="polite">
      <span>{t('pwa.newVersion')}</span>
      <div className="update-actions">
        <button
          type="button"
          className="btn btn-primary btn-small"
          onClick={() => void updateServiceWorker(true)}
        >
          {t('pwa.reload')}
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-small"
          onClick={() => setNeedRefresh(false)}
        >
          {t('pwa.dismiss')}
        </button>
      </div>
    </div>
  );
}
