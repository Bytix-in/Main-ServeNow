import { WaiterAuthProvider } from '@/contexts/WaiterAuthContext'

export default function WaiterLayout({
  children
}: {
  children: React.ReactNode
}) {
  return (
    <WaiterAuthProvider>
      {children}
    </WaiterAuthProvider>
  )
}
