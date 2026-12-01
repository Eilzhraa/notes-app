import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  server: {
    // Forward API calls to the Express server during development
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
