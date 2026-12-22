// Vite configuration: in development, /api calls are forwarded to the
// Express server so the browser sees a single origin (cookies + CSRF work).
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3000' },
  },
});
