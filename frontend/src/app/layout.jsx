import './globals.css'

export const metadata = {
  title: 'DoseFácil',
  description: 'Organização e lembretes de medicamentos.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/icons/icon.svg',
    apple: '/icons/icon.svg',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'DoseFácil',
  },
}

export const viewport = {
  themeColor: '#3e6e3d',
}

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  )
}
