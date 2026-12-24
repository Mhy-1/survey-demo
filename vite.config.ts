import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import vercel from './vercel.json' with { type: 'json' }

// Preview, and so every browser test, answers with the headers of the deployed site.
const everyPage = vercel.headers.find(({ source }) => source === '/(.*)')
if (!everyPage) throw new Error('vercel.json has no headers for every page')

export default defineConfig({
  plugins: [react()],
  build: {
    assetsInlineLimit: 0,
    rolldownOptions: {
      output: {
        // Libraries change rarely, so returning visitors keep them cached across releases.
        codeSplitting: { groups: [{ name: 'libraries', test: /node_modules/ }] },
      },
    },
  },
  preview: {
    headers: Object.fromEntries(everyPage.headers.map(({ key, value }) => [key, value])),
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
})
