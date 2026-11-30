/**
 * Разработка десктоп-версии: поднимает dev-сервер Vite и открывает его в окне Electron
 * (горячая перезагрузка работает как в браузере). Закрыли окно — сервер останавливается.
 */
import { createServer } from 'vite';
import { spawn } from 'node:child_process';
import electronPath from 'electron';

const server = await createServer({ server: { port: 5174, strictPort: false } });
await server.listen();
const url = server.resolvedUrls?.local?.[0]?.replace(/\/$/, '') ?? 'http://localhost:5174';
console.log(`[desktop:dev] Vite: ${url}`);

const child = spawn(electronPath, ['.'], { stdio: 'inherit', env: { ...process.env, JAWVIEW_DEV_URL: url } });
child.on('exit', async (code) => {
  await server.close();
  process.exit(code ?? 0);
});
