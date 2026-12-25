import { defineConfig } from 'vite';

export default defineConfig({
  // Relative paths, so the build also works in a subfolder
  base: './',
  // 5173 is already used by Docker on this machine
  server: { port: 5180, strictPort: true },
  build: { chunkSizeWarningLimit: 2000 },
});
