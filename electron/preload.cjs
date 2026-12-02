/**
 * Мост между окном и системой. Наружу отдаём только признак «это десктоп», версию и
 * язык системы — никакого доступа к файлам или Node: файлы пользователь выбирает
 * обычным диалогом.
 */
const { contextBridge } = require('electron');

const localeArg = (process.argv || []).find((a) => a.startsWith('--jawview-locale='));
const locale = localeArg ? localeArg.slice('--jawview-locale='.length) : undefined;

contextBridge.exposeInMainWorld('jawviewDesktop', {
  isDesktop: true,
  platform: process.platform,
  versions: { electron: process.versions.electron, chrome: process.versions.chrome },
  locale,
});
