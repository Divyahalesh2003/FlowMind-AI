import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/react/") || id.includes("node_modules/react-dom/")) {
            return "react-vendor";
          }
          if (id.includes("node_modules/reactflow/") || id.includes("node_modules/dagre/")) {
            return "flow-vendor";
          }
          if (id.includes("node_modules/framer-motion/") || id.includes("node_modules/lucide-react/")) {
            return "ui-vendor";
          }
        },
      },
    },
  },
})
