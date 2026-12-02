// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://lanuevahistoria.tech',
  output: 'static',
  // Los estilos, íconos e imágenes se importan de ../frontend: el servidor de desarrollo debe poder leerlos.
  vite: { plugins: [tailwindcss()], server: { fs: { allow: ['..'] } } },
});
