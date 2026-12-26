import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
// `npm run build` makes a normal site for Vercel; `npm run build:single` makes one portable HTML file.
export default defineConfig({
  plugins: [react(), tailwind(), ...(process.env.SINGLE ? [viteSingleFile()] : [])],
  build: { chunkSizeWarningLimit: 2500 },
})
