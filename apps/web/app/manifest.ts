import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ABLAJ Real Estate Operating System',
    short_name: 'ABLAJ',
    start_url: '/',
    display: 'standalone',
    background_color: '#F7F3ED',
    theme_color: '#1F1236',
    icons: [
      { src: '/brand/ablaj-app-icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/brand/ablaj-app-icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  }
}
