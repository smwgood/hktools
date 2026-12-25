import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  site: 'https://www.852kit.com',
  build: {
    format: 'directory',
  },
});
