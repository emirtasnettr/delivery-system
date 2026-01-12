'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard,
  Package,
  Users,
  Truck,
  MapPin,
  FileText,
  CreditCard,
  Banknote,
  Settings,
  X,
  BarChart3,
  ChevronDown,
  ChevronRight,
  CheckCircle,
} from 'lucide-react'
import { authService } from '@/lib/auth'
import { useEffect, useState } from 'react'
import api from '@/lib/api'

interface MenuItem {
  title: string
  href?: string
  icon: React.ReactNode
  roles?: string[]
  children?: MenuItem[]
  menuKey?: string // Key for menu permissions
}

const menuItems: MenuItem[] = [
  {
    title: 'Dashboard',
    href: '/dashboard',
    icon: <LayoutDashboard className="h-5 w-5" />,
    menuKey: 'dashboard',
  },
  {
    title: 'Operasyon',
    href: '/dashboard/deliveries',
    icon: <Package className="h-5 w-5" />,
    roles: ['ADMIN'],
    menuKey: 'operasyon',
    children: [
      {
        title: 'Tüm Teslimatlar',
        href: '/dashboard/deliveries',
        icon: <Package className="h-4 w-4" />,
      },
      {
        title: 'Tamamlanan Teslimatlar',
        href: '/dashboard/deliveries/completed',
        icon: <Package className="h-4 w-4" />,
      },
      {
        title: 'İptal Edilen Teslimatlar',
        href: '/dashboard/deliveries/cancelled',
        icon: <Package className="h-4 w-4" />,
      },
    ],
  },
  {
    title: 'Teslimatlarım',
    href: '/dashboard/deliveries',
    icon: <Package className="h-5 w-5" />,
    roles: ['COURIER'],
  },
  {
    title: 'Tamamlanan Teslimatlar',
    href: '/dashboard/deliveries/completed',
    icon: <CheckCircle className="h-5 w-5" />,
    roles: ['COURIER'],
  },
  {
    title: 'Teslimat Havuzu',
    href: '/dashboard/deliveries/pool',
    icon: <Package className="h-5 w-5" />,
    roles: ['COURIER'],
  },
  {
    title: 'İlçeler',
    href: '/dashboard/districts',
    icon: <MapPin className="h-5 w-5" />,
    roles: ['ADMIN'],
    menuKey: 'ilceler',
  },
  {
    title: 'Kuryeler',
    href: '/dashboard/couriers',
    icon: <Truck className="h-5 w-5" />,
    roles: ['ADMIN'],
    menuKey: 'kuryeler',
  },
  {
    title: 'Müşteriler',
    href: '/dashboard/customers',
    icon: <Users className="h-5 w-5" />,
    roles: ['ADMIN'],
    menuKey: 'musteriler',
  },
  {
    title: 'Teslimatlarım',
    href: '/dashboard/my-deliveries',
    icon: <Package className="h-5 w-5" />,
    roles: ['CUSTOMER'],
  },
  {
    title: 'Adreslerim',
    href: '/dashboard/addresses',
    icon: <MapPin className="h-5 w-5" />,
    roles: ['CUSTOMER'],
  },
  {
    title: 'Faturalar',
    href: '/dashboard/invoices',
    icon: <FileText className="h-5 w-5" />,
    roles: ['CUSTOMER', 'ADMIN'],
    menuKey: 'faturalar',
  },
  {
    title: 'Kredi & Paketler',
    href: '/dashboard/packages',
    icon: <CreditCard className="h-5 w-5" />,
    roles: ['CUSTOMER', 'ADMIN'],
    menuKey: 'kredi-paketler',
  },
  {
    title: 'Kazançlarım',
    href: '/dashboard/earnings',
    icon: <Banknote className="h-5 w-5" />,
    roles: ['COURIER'],
  },
  {
    title: 'Banka Hesaplarım',
    href: '/dashboard/bank-accounts',
    icon: <Banknote className="h-5 w-5" />,
    roles: ['COURIER'],
  },
  {
    title: 'Raporlar',
    icon: <BarChart3 className="h-5 w-5" />,
    roles: ['ADMIN'],
    menuKey: 'raporlar',
    children: [
      {
        title: 'Teslimat Raporları',
        href: '/dashboard/reports/deliveries',
        icon: <Package className="h-4 w-4" />,
      },
      {
        title: 'Kurye Raporları',
        href: '/dashboard/reports/couriers',
        icon: <Truck className="h-4 w-4" />,
      },
      {
        title: 'İlçe Raporları',
        href: '/dashboard/reports/districts',
        icon: <MapPin className="h-4 w-4" />,
      },
    ],
  },
  {
    title: 'Cari Alacaklar',
    href: '/dashboard/current-accounts',
    icon: <FileText className="h-5 w-5" />,
    roles: ['ADMIN'],
    menuKey: 'cari-alacaklar',
  },
  {
    title: 'Kurye Ödemeleri',
    href: '/dashboard/courier-payments',
    icon: <Banknote className="h-5 w-5" />,
    roles: ['ADMIN'],
    menuKey: 'kurye-odemeleri',
  },
  {
    title: 'Ayarlar',
    href: '/dashboard/settings',
    icon: <Settings className="h-5 w-5" />,
    roles: ['ADMIN'],
    menuKey: 'ayarlar',
  },
]

interface SidebarProps {
  isOpen?: boolean
  onClose?: () => void
}

export default function Sidebar({ isOpen = true, onClose }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [userRole, setUserRole] = useState<string>('')
  const [menuPermissions, setMenuPermissions] = useState<Record<string, boolean> | null>(null)
  const [openSubmenus, setOpenSubmenus] = useState<Record<string, boolean>>({})

  useEffect(() => {
    // Get user role and menu permissions from API
    api.get('/auth/me')
      .then((res) => {
        setUserRole(res.data.user?.role || res.data.role || '')
        setMenuPermissions(res.data.user?.menuPermissions || null)
      })
      .catch((error) => {
        console.error('Error fetching user role:', error)
        // Fallback: try to get from token if available
      })
  }, [])

  useEffect(() => {
    // Close sidebar when route changes on mobile
    if (isOpen && onClose && window.innerWidth < 768) {
      onClose()
    }
    
    // Auto-open submenu if current path matches
    menuItems.forEach((item) => {
      if (item.children) {
        const hasActiveChild = item.children.some(child => pathname === child.href)
        if (hasActiveChild) {
          setOpenSubmenus(prev => ({ ...prev, [item.title]: true }))
        }
      }
    })
  }, [pathname, isOpen, onClose])

  const filteredMenuItems = menuItems.filter((item) => {
    // Role check
    if (item.roles && !item.roles.includes(userRole)) {
      return false
    }
    
    // Menu permissions check for ADMIN users
    if (userRole === 'ADMIN' && item.menuKey) {
      // If menuPermissions is null or undefined, show all menus (default behavior)
      if (menuPermissions === null || menuPermissions === undefined) {
        return true
      }
      // Check if menu is allowed
      return menuPermissions[item.menuKey] !== false
    }
    
    return true
  })

  const toggleSubmenu = (title: string) => {
    setOpenSubmenus(prev => ({
      ...prev,
      [title]: !prev[title]
    }))
  }

  return (
    <>
      <aside
        className={cn(
          'fixed md:static inset-y-0 left-0 z-50 md:z-auto bg-white border-r min-h-screen w-64 transition-transform duration-300 ease-in-out',
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        )}
      >
        <div className="p-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">🚚 Teslimat</h2>
          <button
            onClick={onClose}
            className="md:hidden p-2 hover:bg-gray-100 rounded-lg"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="px-2 overflow-y-auto h-[calc(100vh-120px)] pb-20">
          {filteredMenuItems.map((item) => {
            const hasChildren = item.children && item.children.length > 0
            const isSubmenuOpen = openSubmenus[item.title] || false
            const hasActiveChild = item.children?.some(child => pathname === child.href)
            // For items with children, check if any child is active
            // For items without children, check exact match
            const isActive = hasChildren ? hasActiveChild : pathname === item.href

            if (hasChildren) {
              return (
                <div key={item.title} className="mb-1">
                  {item.href ? (
                    <Link
                      href={item.href}
                      onClick={(e) => {
                        toggleSubmenu(item.title)
                        if (window.innerWidth < 768 && onClose) {
                          onClose()
                        }
                      }}
                      className={cn(
                        'w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg transition-colors',
                        hasActiveChild
                          ? 'bg-primary text-primary-foreground'
                          : 'text-gray-700 hover:bg-gray-100'
                      )}
                    >
                      <div className="flex items-center gap-3">
                        {item.icon}
                        <span>{item.title}</span>
                      </div>
                      {isSubmenuOpen ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </Link>
                  ) : (
                    <button
                      onClick={() => toggleSubmenu(item.title)}
                      className={cn(
                        'w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg transition-colors',
                        hasActiveChild
                          ? 'bg-primary text-primary-foreground'
                          : 'text-gray-700 hover:bg-gray-100'
                      )}
                    >
                      <div className="flex items-center gap-3">
                        {item.icon}
                        <span>{item.title}</span>
                      </div>
                      {isSubmenuOpen ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </button>
                  )}
                  {isSubmenuOpen && (
                    <div className="ml-4 mt-1 space-y-1">
                      {item.children?.map((child) => {
                        const isChildActive = pathname === child.href
                        return (
                          <Link
                            key={child.href}
                            href={child.href || '#'}
                            onClick={() => {
                              if (window.innerWidth < 768 && onClose) {
                                onClose()
                              }
                            }}
                            className={cn(
                              'flex items-center gap-3 px-3 py-2 rounded-lg transition-colors text-sm',
                              isChildActive
                                ? 'bg-primary text-primary-foreground'
                                : 'text-gray-600 hover:bg-gray-100'
                            )}
                          >
                            {child.icon}
                            <span>{child.title}</span>
                          </Link>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            }

            return (
              <Link
                key={item.href}
                href={item.href || '#'}
                onClick={() => {
                  if (window.innerWidth < 768 && onClose) {
                    onClose()
                  }
                }}
                className={cn(
                  'flex items-center gap-3 px-3 py-2 rounded-lg mb-1 transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-gray-700 hover:bg-gray-100'
                )}
              >
                {item.icon}
                <span>{item.title}</span>
              </Link>
            )
          })}
        </nav>
      </aside>
    </>
  )
}
