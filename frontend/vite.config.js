import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    // Prevent production source maps from exposing source code
    sourcemap: false,
  },
  server: {
    port: 6472,
    strictPort: true,
    proxy: {
      '/api': 'http://localhost:6471',
      '/uploads': 'http://localhost:6471',
      '/sitemap.xml': 'http://localhost:6471',
      '/robots.txt': 'http://localhost:6471',
      '/llms.txt': 'http://localhost:6471',
    },
  },
});
