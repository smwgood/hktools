import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  site: 'https://hktools.somywhat.workers.dev',
  build: {
    format: 'directory',
  },
});
