import type { MetadataRoute } from 'next'

// Lets people "Add to Home Screen" so Matcha Home opens like an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Matcha Home', short_name: 'Matcha', description: 'Flexible childcare & household support',
    start_url: '/dashboard', display: 'standalone', background_color: '#fafaf8', theme_color: '#2f6b45',
    icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
  }
}
