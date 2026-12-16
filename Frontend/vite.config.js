import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
const api = 'http://127.0.0.1:5000'
export default defineConfig({
  server: { port: 5175, strictPort: true,
    proxy: { '/api': api, '/socket.io': { target: api, ws: true } }
  },
  plugins: [react(), tailwindcss()],
})
