import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AppPage } from '@/components/navigation/AppHeader';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { useViewerStore } from '@/stores/viewerStore';
import { useCaseStore } from '@/stores/caseStore';
import type { WorkspaceLayout } from '@/types/anatomy';

const LAYOUTS: WorkspaceLayout[] = ['3d-focus', 'quad', 'split'];
const DOCS = ['README.md', 'docs/PRODUCT_VISION.md', 'docs/ARCHITECTURE.md', 'docs/ROADMAP.md', 'docs/AI_INTEGRATION.md', 'docs/DICOM_INTEGRATION.md', 'docs/ASSET_LICENSES.md'];

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="text-fg">{label}</div>
        {hint && <div className="text-[12.5px] text-fg-2">{hint}</div>}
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
      className={`relative h-5 w-9 rounded-full transition-colors ${on ? 'bg-accent' : 'bg-line'}`}
    >
      <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-fg transition-all ${on ? 'left-[18px]' : 'left-0.5'}`} />
    </button>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-fg-2">{title}</h2>
      <div className="divide-y divide-line rounded-lg border border-line">{children}</div>
    </section>
  );
}

export default function SettingsPage() {
  const { t } = useTranslation();
  const { layout, setLayout, showGrid, showAxes, toggleGrid, toggleAxes } = useViewerStore();
  const clearSession = useCaseStore((s) => s.clearSession);
  const [cleared, setCleared] = useState(false);

  return (
    <AppPage>
      <h1 className="text-[22px] font-semibold tracking-tight text-fg">{t('pages.settings.title')}</h1>

      <Section title={t('pages.settings.general')}>
        <Row label={t('common.language')}>
          <LanguageSwitcher />
        </Row>
        <Row label={t('pages.settings.layout')} hint={t('pages.settings.layoutHint')}>
          <div className="flex overflow-hidden rounded-md border border-line" role="group">
            {LAYOUTS.map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={layout === l}
                onClick={() => setLayout(l)}
                className={`px-2.5 py-1 text-xs ${layout === l ? 'bg-accent/15 text-accent' : 'text-fg-2 hover:text-fg'}`}
              >
                {t(`pages.settings.layouts.${l}`)}
              </button>
            ))}
          </div>
        </Row>
        <Row label={t('pages.settings.grid')}>
          <Toggle on={showGrid} onClick={toggleGrid} testId="settings-grid" label={t('pages.settings.grid')} />
        </Row>
        <Row label={t('pages.settings.axes')}>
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
            className="rounded-md border border-line px-3 py-1.5 text-[13px] text-fg hover:border-error/60 hover:text-error"
          >
            {cleared ? t('pages.settings.cleared') : t('pages.settings.clear')}
          </button>
        </Row>
      </Section>

      <Section title={t('pages.settings.privacy')}>
        <div className="px-4 py-3 text-[13px] leading-relaxed text-fg-2">
          <p>{t('pages.settings.privacyText')}</p>
          <ul className="mt-2 list-disc space-y-0.5 pl-5">
            <li>
              <code className="font-mono text-fg">jawview.lang</code> — {t('pages.settings.storedLang')}
            </li>
          </ul>
          <p className="mt-2">{t('pages.settings.privacyNot')}</p>
        </div>
      </Section>

      <Section title={t('pages.settings.about')}>
        <div className="space-y-1 px-4 py-3 text-[13px] text-fg-2">
          <p className="text-fg">
            {t('common.appName')} · {t('common.version')}
          </p>
          <p>
            {t('common.team')} · {t('landing.footer.country')}
          </p>
          <p className="text-warn/90">{t('common.disclaimer')}</p>
          <p className="pt-2 text-fg-3">{t('pages.settings.docs')}</p>
          <ul className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[12px]">
            {DOCS.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </div>
      </Section>
    </AppPage>
  );
}
