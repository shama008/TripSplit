import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
  },
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/scheduler/')) {
            return 'vendor-react';
          }
          if (id.includes('leaflet')) return 'vendor-leaflet';
          if (id.includes('@google/generative-ai')) return 'vendor-ai';
          if (id.includes('qrcode')) return 'vendor-qr';
          if (id.includes('lucide-react')) return 'vendor-icons';
        },
      },
    },
  },
  esbuild: {
    drop: ['debugger'],
  },
});

