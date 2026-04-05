// vite.config.js — place in your React project root
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // In development, /api/* → http://localhost:8000/*
      // Alternatively set VITE_API_URL=http://localhost:8000 in .env
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        rewrite: path => path.replace(/^\/api/, ''),
      },
      // WebSocket proxy for /alerts/ws
      '/alerts/ws': {
        target: 'ws://localhost:8000',
        ws: true,
      }
    }
  }
})
