/**
 * Мост между окном и системой. Наружу отдаём только признак «это десктоп» и версию —
 * никакого доступа к файлам или Node: файлы пользователь выбирает обычным диалогом.
 */
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('jawviewDesktop', {
  isDesktop: true,
  platform: process.platform,
  versions: { electron: process.versions.electron, chrome: process.versions.chrome },
});
