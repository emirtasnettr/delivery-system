'use client'

import { Bell, Menu, Settings, LogOut, X, FileText } from 'lucide-react'
import Link from 'next/link'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import { authService } from '@/lib/auth'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import api from '@/lib/api'

interface TopbarProps {
  onMenuClick?: () => void
}

interface Notification {
  id: string
  type: string
  status: string
  title: string
  message: string
  link: string | null
  invoiceId: string | null
  createdAt: string
}

export default function Topbar({ onMenuClick }: TopbarProps) {
  const router = useRouter()
  const [userEmail, setUserEmail] = useState<string>('')
  const [userRole, setUserRole] = useState<string>('')
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState<number>(0)
  const [isLoadingNotifications, setIsLoadingNotifications] = useState(false)

  useEffect(() => {
    loadUserInfo()
    loadNotifications()
    
    // Poll for new notifications every 30 seconds
    const interval = setInterval(() => {
      loadNotifications()
    }, 30000)

    return () => clearInterval(interval)
  }, [])

  const loadUserInfo = async () => {
    try {
      const response = await api.get('/auth/me')
      setUserEmail(response.data.user?.email || '')
      setUserRole(response.data.user?.role || response.data.role || '')
    } catch (error) {
      console.error('Error loading user info:', error)
    }
  }

  const getUserEmoji = () => {
    switch (userRole) {
      case 'ADMIN':
        return '👨‍💼'
      case 'COURIER':
        return '🚚'
      case 'CUSTOMER':
        return '👤'
      default:
        return '👤'
    }
  }

  const loadNotifications = async () => {
    try {
      setIsLoadingNotifications(true)
      const [notificationsRes, countRes] = await Promise.all([
        api.get('/notifications/unread'),
        api.get('/notifications/unread/count'),
      ])
      setNotifications(notificationsRes.data || [])
      setUnreadCount(countRes.data.count || 0)
    } catch (error) {
      console.error('Error loading notifications:', error)
    } finally {
      setIsLoadingNotifications(false)
    }
  }

  const handleViewNotification = async (notification: Notification) => {
    try {
      // Mark as read
      await api.patch(`/notifications/${notification.id}/read`)
      
      // Navigate to link if available
      if (notification.link) {
        router.push(notification.link)
      }
      
      // Reload notifications
      loadNotifications()
    } catch (error) {
      console.error('Error viewing notification:', error)
    }
  }

  const handleDismissNotification = async (notificationId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      await api.patch(`/notifications/${notificationId}/dismiss`)
      loadNotifications()
    } catch (error) {
      console.error('Error dismissing notification:', error)
    }
  }

  const handleLogout = () => {
    authService.logout()
  }

  const formatNotificationTime = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMins / 60)
    const diffDays = Math.floor(diffHours / 24)

    if (diffMins < 1) return 'Şimdi'
    if (diffMins < 60) return `${diffMins} dakika önce`
    if (diffHours < 24) return `${diffHours} saat önce`
    if (diffDays < 7) return `${diffDays} gün önce`
    return date.toLocaleDateString('tr-TR')
  }

  return (
    <header className="bg-white border-b sticky top-0 z-50">
      <div className="flex items-center justify-between px-1.5 py-3">
        <div className="flex items-center gap-1.5 md:gap-2">
          <button
            onClick={onMenuClick}
            className="md:hidden p-2 hover:bg-gray-100 rounded-lg"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link href="/dashboard" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
            {/* Logo Text */}
            <div className="hidden sm:flex flex-col">
              <div className="flex items-baseline gap-0">
                <span className="text-xl md:text-2xl font-bold text-[#1e40af] lowercase">point</span>
                <span className="text-xl md:text-2xl font-bold text-[#3b82f6] lowercase">kurye</span>
              </div>
              <p className="text-[10px] md:text-xs text-gray-500 uppercase tracking-wide">
                ZAMANINIZ BİZİM İÇİN DEĞERLİDİR
              </p>
            </div>
            {/* Mobile: Only show icon text */}
            <div className="sm:hidden">
              <div className="flex items-baseline gap-0">
                <span className="text-lg font-bold text-[#1e40af] lowercase">point</span>
                <span className="text-lg font-bold text-[#3b82f6] lowercase">kurye</span>
              </div>
            </div>
          </Link>
        </div>
        <div className="flex items-center gap-2 md:gap-4">
          <Popover>
            <PopoverTrigger asChild>
              <button className="relative p-2 hover:bg-gray-100 rounded-lg transition-colors">
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 h-4 w-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-semibold">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-80 sm:w-96 p-0" align="end">
              <div className="p-4 border-b">
                <h3 className="font-semibold text-lg">Bildirimler</h3>
              </div>
              <div className="max-h-96 overflow-y-auto">
                {isLoadingNotifications ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                    <div className="mb-3">
                      <span className="text-4xl">🔔</span>
                    </div>
                    <h3 className="text-sm font-semibold text-gray-900 mb-1">
                      Henüz bildirim yok
                    </h3>
                    <p className="text-xs text-gray-500">
                      Yeni bildirimler burada görünecek 😊
                    </p>
                  </div>
                ) : (
                  <div className="divide-y">
                    {notifications.map((notification) => (
                      <div
                        key={notification.id}
                        className="p-4 hover:bg-gray-50 transition-colors cursor-pointer relative group"
                        onClick={() => handleViewNotification(notification)}
                      >
                        <div className="flex items-start gap-3">
                          <div className="mt-1">
                            {notification.type === 'INVOICE_CREATED' && (
                              <FileText className="h-5 w-5 text-blue-600" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="text-sm font-semibold text-gray-900 mb-1">
                                {notification.title}
                              </h4>
                              <button
                                onClick={(e) => handleDismissNotification(notification.id, e)}
                                className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-200 rounded transition-opacity"
                                title="Kapat"
                              >
                                <X className="h-4 w-4 text-gray-500" />
                              </button>
                            </div>
                            <p className="text-sm text-gray-600 mb-1">{notification.message}</p>
                            <p className="text-xs text-gray-500">
                              {formatNotificationTime(notification.createdAt)}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </PopoverContent>
          </Popover>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 p-2 hover:bg-gray-100 rounded-lg transition-colors">
                <div className="h-9 w-9 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-2xl">
                  {getUserEmoji()}
                </div>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <div className="px-2 py-1.5 text-sm border-b">
                <p className="font-medium truncate">{userEmail}</p>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => router.push('/dashboard/account-settings')}>
                <Settings className="h-4 w-4 mr-2" />
                Hesap Ayarları
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout} className="text-red-600">
                <LogOut className="h-4 w-4 mr-2" />
                Çıkış Yap
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
