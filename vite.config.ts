import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';

// Numer wersji pochodzi tylko z src/changelog.json (pierwszy wpis); build = kolejny numer z CI.
const version: string = JSON.parse(readFileSync('./src/changelog.json', 'utf8'))[0].version;

export default defineConfig({
  plugins: [react()],
  define: {
    __BUILD__: JSON.stringify(Number(process.env.VERSION_CODE || 0)),
    __VERSION__: JSON.stringify(version)
  },
  base: './',
  build: { outDir: 'dist', target: 'es2019' }
});
