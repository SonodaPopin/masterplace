import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // tesseract.js busca este archivo por su nombre exacto (src/features/cuentas/buscarNumero.ts).
        assetFileNames: (archivo) =>
          archivo.names.includes('spa.traineddata.gz')
            ? 'assets/ocr-4.0.0/[name][extname]'
            : 'assets/[name]-[hash][extname]',
      },
    },
  },
})
