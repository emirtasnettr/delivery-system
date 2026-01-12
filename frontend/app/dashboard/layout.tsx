'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { authService } from '@/lib/auth'
import Sidebar from '@/components/layout/Sidebar'
import Topbar from '@/components/layout/Topbar'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import api from '@/lib/api'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [isCourierInactive, setIsCourierInactive] = useState(false)
  const [userRole, setUserRole] = useState<string>('')

  useEffect(() => {
    const checkAuth = async () => {
      if (!authService.isAuthenticated()) {
        router.push('/auth/login')
        return
      }

      try {
        // Get user role
        const userRes = await api.get('/auth/me')
        const role = userRes.data.user?.role || userRes.data.role || ''
        setUserRole(role)

        // If courier, check if account is active
        if (role === 'COURIER') {
          try {
            const courierRes = await api.get('/couriers/me')
            const courier = courierRes.data
            
            if (courier && courier.isActive === false) {
              setIsCourierInactive(true)
            }
          } catch (error: any) {
            // If error getting courier info, allow access (might be a temporary issue)
            console.error('Error checking courier status:', error)
          }
        }

        setIsLoading(false)
      } catch (error) {
        console.error('Error checking auth:', error)
        setIsLoading(false)
      }
    }

    checkAuth()
  }, [router])

  const handleLogout = () => {
    authService.logout()
    router.push('/auth/login')
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Yükleniyor...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Inactive Courier Modal */}
      <Dialog open={isCourierInactive} onOpenChange={() => {}}>
        <DialogContent 
          className="sm:max-w-md [&>button]:hidden" 
          onInteractOutside={(e) => e.preventDefault()} 
          onEscapeKeyDown={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-red-600 flex items-center gap-2">
              <span>⚠️</span> Hesap Pasif
            </DialogTitle>
            <DialogDescription className="text-base pt-4 text-gray-700">
              Hesabınız pasif duruma getirilmiştir. Konuyla ilgili yetkili ekibe ulaşın.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="sm:justify-center pt-4">
            <Button 
              onClick={handleLogout}
              className="w-full sm:w-auto bg-red-600 hover:bg-red-700 text-white font-semibold py-6 text-base"
            >
              Çıkış Yap
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {!isCourierInactive && (
        <>
          <Topbar onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
          <div className="flex relative">
            {sidebarOpen && (
              <div 
                className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
                onClick={() => setSidebarOpen(false)}
              />
            )}
            <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
            <main className="flex-1 p-3 sm:p-4 md:p-6 w-full min-h-screen">{children}</main>
          </div>
        </>
      )}
    </div>
  )
}
