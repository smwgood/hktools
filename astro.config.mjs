import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  site: 'https://www.852tools.com',
  build: {
    format: 'directory',
  },
});
