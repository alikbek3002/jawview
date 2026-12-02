import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AppPage } from '@/components/navigation/AppHeader';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { useViewerStore } from '@/stores/viewerStore';
import { useCaseStore } from '@/stores/caseStore';

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <div className="text-[14px] text-fg">{label}</div>
        {hint && <div className="mt-0.5 text-[13px] text-fg-3">{hint}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Toggle({ on, onClick, testId, label }: { on: boolean; onClick: () => void; testId: string; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      data-testid={testId}
      onClick={onClick}
      className={`relative h-5 w-9 rounded-full border transition-colors ${on ? 'border-accent-strong bg-accent-strong' : 'border-line-strong bg-bg-2'}`}
    >
      <span className={`absolute top-[2px] h-3.5 w-3.5 rounded-full transition-all ${on ? 'left-[18px] bg-white' : 'left-[2px] bg-fg-3'}`} />
    </button>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8 first:mt-0">
      <h2 className="text-[16px] font-semibold text-fg">{title}</h2>
      <div className="mt-1 divide-y divide-line border-b border-line">{children}</div>
    </section>
  );
}

export default function SettingsPage() {
  const { t } = useTranslation();
  const { showGrid, showAxes, toggleGrid, toggleAxes } = useViewerStore();
  const clearSession = useCaseStore((s) => s.clearSession);
  const [cleared, setCleared] = useState(false);

  return (
    <AppPage title={t('pages.settings.title')}>
      <div className="max-w-3xl">
        <Section title={t('common.language')}>
          <Row label={t('pages.settings.langLabel')} hint={t('pages.settings.langHint')}>
            <LanguageSwitcher />
          </Row>
        </Section>

        <Section title={t('pages.settings.view')}>
          <Row label={t('pages.settings.grid')} hint={t('pages.settings.gridHint')}>
            <Toggle on={showGrid} onClick={toggleGrid} testId="settings-grid" label={t('pages.settings.grid')} />
          </Row>
          <Row label={t('pages.settings.axes')} hint={t('pages.settings.axesHint')}>
            <Toggle on={showAxes} onClick={toggleAxes} testId="settings-axes" label={t('pages.settings.axes')} />
          </Row>
        </Section>

        <Section title={t('pages.settings.session')}>
          <Row label={t('pages.settings.clear')} hint={t('pages.settings.clearHint')}>
            <button
              type="button"
              data-testid="settings-clear-session"
              onClick={() => {
                clearSession();
                setCleared(true);
              }}
              disabled={cleared}
              className="btn"
            >
              {cleared ? t('pages.settings.cleared') : t('pages.settings.clear')}
            </button>
          </Row>
        </Section>

        <Section title={t('pages.settings.privacy')}>
          <div className="space-y-2 py-4 text-[14px] text-fg-2">
            <p>{t('pages.settings.privacyText')}</p>
            <p>{t('pages.settings.privacyNot')}</p>
          </div>
        </Section>

        <Section title={t('pages.settings.about')}>
          <div className="space-y-1 py-4 text-[14px] text-fg-2">
            <p className="text-fg">
              {t('common.appName')} · {t('common.version')}
            </p>
            <p>
              {t('common.team')} · {t('landing.footer.country')}
            </p>
            <p>{t('common.disclaimer')}</p>
          </div>
        </Section>
      </div>
    </AppPage>
  );
}
