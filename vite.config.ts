import { defineConfig } from 'vite'
import pyodideAssets from 'crypto-lab-hidden-bit/vite-pyodide'
import pythonKit from 'crypto-lab-hidden-bit/vite-python-kit'

export default defineConfig({
  base: '/crypto-lab-ciphertext-mirror/',
  plugins: [
    pyodideAssets(),
    pythonKit({
      directory: 'python',
      fileName: 'ciphertext-mirror-python-kit.zip',
      prefix: 'ciphertext-mirror-python-kit',
    }),
  ],
  build: {
    target: 'es2022',
    sourcemap: true,
    rollupOptions: { input: { index: 'index.html' } },
  },
  server: {
    port: 5173,
    host: true,
  },
})
