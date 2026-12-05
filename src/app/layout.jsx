import './globals.css'
import './elder-friendly.css'

export const metadata = {
  title: 'Dose Fácil',
  description: 'Organize seus medicamentos e acompanhe seus lembretes com mais facilidade.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  )
}
