import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Edison Tang Gallery',
  description: 'Photo gallery for edisontang.ca',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}

