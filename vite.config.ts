import { defineConfig } from 'vite';

export default defineConfig({
  // Relative paths, so the build also works in a subfolder
  base: './',
  // 5173 is already used by Docker on this machine
  server: { host: true, port: 5180, strictPort: true },
  // TV boxes can have an older browser inside
  build: { target: 'chrome80', chunkSizeWarningLimit: 2000 },
});
