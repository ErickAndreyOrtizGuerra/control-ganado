import type { ReactNode } from 'react'

export default function PageWrapper({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <main className="flex-1 pb-20">
        {children}
      </main>
    </div>
  )
}
