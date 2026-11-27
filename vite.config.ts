import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base relativo: l'app funziona anche servita da una sottocartella o da hosting statico
export default defineConfig({
  plugins: [react()],
  base: './',
});
