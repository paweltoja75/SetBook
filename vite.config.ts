import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  define: {
    __BUILD__: JSON.stringify(Number(process.env.VERSION_CODE || 0)),
    __VERSION__: JSON.stringify(process.env.VERSION_NAME || '3.0-dev')
  },
  base: './',
  build: { outDir: 'dist', target: 'es2019' }
});
