import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  site: 'https://852tools.com',
  build: {
    format: 'directory',
  },
});
