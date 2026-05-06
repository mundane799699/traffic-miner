import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    action: {
      default_title: 'Traffic Miner',
    },
    host_permissions: ['https://data.similarweb.com/*'],
  },
  vite: () => ({
    plugins: [tailwindcss()],
  }),
});
