import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    open: false,
  },
  build: {
    target: 'es2020',
    rollupOptions: {
      output: {
        manualChunks: {
          audio: ['tone'],
          vision: ['@mediapipe/tasks-vision'],
          vendor: ['react', 'react-dom', 'lucide-react'],
        },
      },
    },
  },
});
