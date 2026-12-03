import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AppPage } from '@/components/navigation/AppHeader';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { useViewerStore } from '@/stores/viewerStore';
import { useCaseStore } from '@/stores/caseStore';
import { useQuality, type QualityChoice } from '@/stores/qualityStore';

function Row({ label, hint, inline = false, children }: { label: string; hint?: string; inline?: boolean; children: ReactNode }) {
  return (
    <div
      className={`flex gap-3 px-5 py-4 sm:items-center sm:justify-between sm:gap-8 max-sm:px-4 ${inline ? 'flex-row items-center justify-between' : 'flex-col sm:flex-row'}`}
    >
      <div className="min-w-0">
        <div className="text-[14px] font-medium text-fg">{label}</div>
        {hint && <div className="mt-0.5 max-w-xl text-[13px] leading-relaxed text-fg-3">{hint}</div>}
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
      className={`relative h-6 w-11 rounded-full border transition-[background-color,border-color,box-shadow] duration-200 active:scale-[0.96] ${
        on ? 'border-accent-strong bg-accent-strong shadow-[0_0_16px_-2px_rgba(61,126,255,0.6)]' : 'border-line-strong bg-black/40'
      }`}
    >
      <span
        className={`absolute top-[2px] left-[2px] h-[18px] w-[18px] rounded-full shadow-[0_1px_3px_rgba(0,0,0,0.5)] transition-[transform,background-color] duration-[240ms] ease-[var(--jv-ease-out)] ${
          on ? 'translate-x-5 bg-white' : 'translate-x-0 bg-fg-2'
        }`}
      />
    </button>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8 first:mt-0">
      <h2 className="label mb-2.5 px-1">{title}</h2>
      <div className="card divide-y divide-line overflow-hidden">{children}</div>
    </section>
  );
}

const QUALITY: QualityChoice[] = ['auto', 'high', 'low'];

/** Graphics quality: auto (by this machine) / high / economy. A UI preference only. */
function QualityRow() {
  const { t } = useTranslation();
  const { choice, tier, degraded, setChoice } = useQuality();
  const tierName = t(`ui.settings.quality.tiers.${tier}`);
  return (
    <Row label={t('ui.settings.quality.label')} hint={t('ui.settings.quality.hint')}>
      <div className="flex flex-col items-start gap-1.5 sm:items-end">
        <div className="seg" role="group" aria-label={t('ui.settings.quality.label')}>
          {QUALITY.map((q) => (
            <button key={q} type="button" data-testid={`settings-quality-${q}`} aria-pressed={choice === q} onClick={() => setChoice(q)}>
              {t(`ui.settings.quality.${q}`)}
            </button>
          ))}
        </div>
        <span className="text-[12px] text-fg-3" data-testid="settings-quality-now">
          {choice === 'auto' ? t('ui.settings.quality.autoNow', { tier: tierName }) : t('ui.settings.quality.now', { tier: tierName })}
        </span>
        {degraded && <span className="text-[12px] text-warn">{t('ui.settings.quality.degraded')}</span>}
      </div>
    </Row>
  );
}

export default function SettingsPage() {
  const { t } = useTranslation();
  const { showGrid, showAxes, toggleGrid, toggleAxes } = useViewerStore();
  const clearSession = useCaseStore((s) => s.clearSession);
  const [cleared, setCleared] = useState(false);

  return (
    <AppPage title={t('pages.settings.title')}>
      <div className="jv-stagger max-w-3xl">
        <Section title={t('common.language')}>
          <Row label={t('pages.settings.langLabel')} hint={t('pages.settings.langHint')}>
            <LanguageSwitcher />
          </Row>
        </Section>

        <Section title={t('ui.settings.quality.title')}>
          <QualityRow />
        </Section>

        <Section title={t('pages.settings.view')}>
          <Row inline label={t('pages.settings.grid')} hint={t('pages.settings.gridHint')}>
            <Toggle on={showGrid} onClick={toggleGrid} testId="settings-grid" label={t('pages.settings.grid')} />
          </Row>
          <Row inline label={t('pages.settings.axes')} hint={t('pages.settings.axesHint')}>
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
          <div className="space-y-2 px-5 py-4 text-[14px] leading-relaxed text-fg-2 max-sm:px-4">
            <p>{t('pages.settings.privacyText')}</p>
            <p>{t('pages.settings.privacyNot')}</p>
          </div>
        </Section>

        <Section title={t('pages.settings.about')}>
          <div className="space-y-1 px-5 py-4 text-[14px] text-fg-2 max-sm:px-4">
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
