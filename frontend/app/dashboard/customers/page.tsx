'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Plus, Edit, Trash2, Users, CreditCard, Check, X, DollarSign, FileText, User, Building2, Download, Search, ChevronLeft, ChevronRight, MoreVertical } from 'lucide-react'
import api from '@/lib/api'
import { useToast } from '@/hooks/use-toast'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface Customer {
  id: string
  type: string
  fullName?: string
  companyName?: string
  phone?: string
  isActive: boolean
  creditEnabled: boolean
  creditBalance: number
  currentAccountEnabled: boolean
  currentAccountDebt?: number // Cari borç bilgisi
  createdAt: string
  user: {
    email: string
  }
  _count?: {
    deliveries: number
    addresses: number
  }
}

const customerSchema = z.object({
  email: z.string().email('Geçerli bir e-posta adresi giriniz'),
  password: z.string().min(6, 'Şifre en az 6 karakter olmalıdır'),
  type: z.enum(['INDIVIDUAL', 'CORPORATE']),
  fullName: z.string().optional(),
  companyName: z.string().optional(),
  phone: z.string().optional(),
  creditEnabled: z.boolean().optional(),
  currentAccountEnabled: z.boolean().optional(),
})

const balanceSchema = z.object({
  operation: z.enum(['add', 'subtract']),
  amount: z.number().min(0.01, 'Miktar 0.01 veya daha büyük olmalıdır'),
})

const paymentSchema = z.object({
  amount: z.number().min(0.01, 'Tutar 0.01 veya daha büyük olmalıdır'),
  notes: z.string().optional(),
})

const updateCustomerSchema = z.object({
  email: z.string().email('Geçerli bir e-posta adresi giriniz').optional().or(z.literal('')),
  fullName: z.string().optional(),
  phone: z.string().optional(),
  type: z.enum(['INDIVIDUAL', 'CORPORATE']).optional(),
  isActive: z.boolean().optional(),
  currentAccountEnabled: z.boolean().optional(),
})

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [isEditFormOpen, setIsEditFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null)
  const [balanceDialogOpen, setBalanceDialogOpen] = useState(false)
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false)
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null)
  const [deleteConfirmDialogOpen, setDeleteConfirmDialogOpen] = useState(false)
  const [deleteFinalConfirmDialogOpen, setDeleteFinalConfirmDialogOpen] = useState(false)
  const [customerToDelete, setCustomerToDelete] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [searchTerm, setSearchTerm] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const { toast } = useToast()

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<z.infer<typeof customerSchema>>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      type: 'INDIVIDUAL',
      creditEnabled: false,
      currentAccountEnabled: false,
    },
  })

  const {
    register: registerBalance,
    handleSubmit: handleSubmitBalance,
    reset: resetBalance,
    formState: { errors: balanceErrors },
  } = useForm<z.infer<typeof balanceSchema>>({
    resolver: zodResolver(balanceSchema),
  })

  const {
    register: registerPayment,
    handleSubmit: handleSubmitPayment,
    reset: resetPayment,
    formState: { errors: paymentErrors },
  } = useForm<z.infer<typeof paymentSchema>>({
    resolver: zodResolver(paymentSchema),
  })

  const {
    register: registerEdit,
    handleSubmit: handleSubmitEdit,
    reset: resetEdit,
    setValue: setEditValue,
    watch: watchEdit,
    formState: { errors: editErrors },
  } = useForm<z.infer<typeof updateCustomerSchema>>({
    resolver: zodResolver(updateCustomerSchema),
  })

  const customerType = watch('type')
  const editCustomerType = watchEdit('type')

  useEffect(() => {
    loadCustomers()
  }, [currentPage, searchTerm])

  const loadCustomers = async () => {
    try {
      setIsLoading(true)
      const params = new URLSearchParams()
      params.append('page', currentPage.toString())
      params.append('limit', '50')
      if (searchTerm.trim()) {
        params.append('search', searchTerm.trim())
      }
      
      const response = await api.get(`/customers?${params.toString()}`)
      setCustomers(response.data.data || response.data)
      if (response.data.pagination) {
        setTotalPages(response.data.pagination.totalPages || 1)
        setTotalCount(response.data.pagination.total || 0)
      }
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: 'Müşteriler yüklenirken bir hata oluştu',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleSearchSubmit = () => {
    setSearchTerm(searchInput)
    setCurrentPage(1) // Reset to first page on search
  }

  const handleSearchKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSearchSubmit()
    }
  }

  const onSubmit = async (data: z.infer<typeof customerSchema>) => {
    try {
      // Backend doesn't accept currentAccountEnabled in create, remove it
      const { currentAccountEnabled, ...submitData } = data
      const response = await api.post('/customers', submitData)
      toast({
        title: 'Başarılı',
        description: 'Müşteri başarıyla eklendi',
      })
      reset()
      setIsFormOpen(false)
      loadCustomers()
    } catch (error: any) {
      console.error('Error creating customer:', error)
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error || 
                          (error.response?.data?.message && Array.isArray(error.response.data.message) 
                            ? error.response.data.message.join(', ') 
                            : error.response?.data?.message) ||
                          error.message || 
                          'Müşteri eklenirken bir hata oluştu'
      toast({
        title: 'Hata',
        description: errorMessage,
        variant: 'destructive',
      })
    }
  }

  const handleEdit = (customer: Customer) => {
    setEditingId(customer.id)
    setEditingCustomer(customer)
    setEditValue('email', customer.user.email)
    setEditValue('fullName', customer.fullName || customer.companyName || '')
    setEditValue('phone', customer.phone || '')
    setEditValue('type', customer.type as 'INDIVIDUAL' | 'CORPORATE')
    setEditValue('isActive', customer.isActive)
    setEditValue('currentAccountEnabled', customer.currentAccountEnabled)
    setIsEditFormOpen(true)
  }

  const onEditSubmit = async (data: z.infer<typeof updateCustomerSchema>) => {
    if (!editingId) return

    try {
      // Remove empty email string
      const submitData = { ...data }
      if (submitData.email === '') {
        delete submitData.email
      }
      
      await api.patch(`/customers/${editingId}`, submitData)
      toast({
        title: 'Başarılı',
        description: 'Müşteri güncellendi',
      })
      resetEdit()
      setIsEditFormOpen(false)
      setEditingId(null)
      setEditingCustomer(null)
      loadCustomers()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Müşteri güncellenirken bir hata oluştu',
        variant: 'destructive',
      })
    }
  }

  const handleDeleteClick = (id: string) => {
    setCustomerToDelete(id)
    setDeleteConfirmDialogOpen(true)
  }

  const handleFirstConfirm = () => {
    setDeleteConfirmDialogOpen(false)
    setDeleteFinalConfirmDialogOpen(true)
  }

  const handleFinalConfirm = async () => {
    if (!customerToDelete) return

    try {
      await api.delete(`/customers/${customerToDelete}`)
      toast({
        title: 'Başarılı',
        description: 'Müşteri silindi',
      })
      setDeleteFinalConfirmDialogOpen(false)
      setCustomerToDelete(null)
      loadCustomers()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Bir hata oluştu',
        variant: 'destructive',
      })
      setDeleteFinalConfirmDialogOpen(false)
      setCustomerToDelete(null)
    }
  }

  const handleToggleCredit = async (id: string) => {
    try {
      await api.patch(`/customers/${id}/toggle-credit`)
      toast({
        title: 'Başarılı',
        description: 'Kredi sistemi durumu güncellendi',
      })
      loadCustomers()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Bir hata oluştu',
        variant: 'destructive',
      })
    }
  }

  const handleToggleCurrentAccount = async (id: string) => {
    try {
      await api.patch(`/customers/${id}/toggle-current-account`)
      toast({
        title: 'Başarılı',
        description: 'Cari hesap durumu güncellendi',
      })
      loadCustomers()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Bir hata oluştu',
        variant: 'destructive',
      })
    }
  }

  const onBalanceSubmit = async (data: z.infer<typeof balanceSchema>) => {
    if (!selectedCustomerId) return

    try {
      await api.patch(`/customers/${selectedCustomerId}/balance`, data)
      toast({
        title: 'Başarılı',
        description: 'Bakiye güncellendi',
      })
      setBalanceDialogOpen(false)
      resetBalance()
      setSelectedCustomerId(null)
      loadCustomers()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Bir hata oluştu',
        variant: 'destructive',
      })
    }
  }

  const onPaymentSubmit = async (data: z.infer<typeof paymentSchema>) => {
    if (!selectedCustomerId) return

    try {
      await api.post(`/current-accounts/${selectedCustomerId}/payment`, data)
      toast({
        title: 'Başarılı',
        description: 'Tahsilat kaydedildi',
      })
      setPaymentDialogOpen(false)
      resetPayment()
      setSelectedCustomerId(null)
      loadCustomers()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Tahsilat kaydedilirken bir hata oluştu',
        variant: 'destructive',
      })
    }
  }

  const openPaymentDialog = (customerId: string) => {
    setSelectedCustomerId(customerId)
    setPaymentDialogOpen(true)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  const handleExportToExcel = () => {
    try {
      // CSV header with UTF-8 BOM for Excel compatibility
      const BOM = '\uFEFF'
      const headers = ['Müşteri Adı Soyadı', 'E-Posta', 'Telefon Numarası', 'Tür', 'Teslimat Sayısı', 'Kredi', 'Cari']
      
      // CSV rows
      const rows = customers.map((customer) => {
        const fullName = customer.fullName || customer.companyName || '-'
        const email = customer.user.email || '-'
        const phone = customer.phone || '-'
        const type = customer.type === 'INDIVIDUAL' ? 'Bireysel' : 'Kurumsal'
        const deliveryCount = customer._count?.deliveries || 0
        const credit = customer.creditEnabled 
          ? `${Number(customer.creditBalance).toFixed(2)} ₺` 
          : '-'
        const currentAccount = customer.currentAccountEnabled 
          ? `${customer.currentAccountDebt !== undefined ? Number(customer.currentAccountDebt).toFixed(2) : '0.00'} ₺` 
          : '-'
        
        return [fullName, email, phone, type, deliveryCount.toString(), credit, currentAccount]
      })

      // Convert to CSV format
      const csvContent = [
        headers.join(','),
        ...rows.map(row => 
          row.map(cell => {
            // Escape commas and quotes in cell values
            const cellString = String(cell)
            if (cellString.includes(',') || cellString.includes('"') || cellString.includes('\n')) {
              return `"${cellString.replace(/"/g, '""')}"`
            }
            return cellString
          }).join(',')
        )
      ].join('\n')

      // Create blob with UTF-8 BOM
      const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' })
      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)
      
      link.setAttribute('href', url)
      link.setAttribute('download', `musteri-listesi-${new Date().toISOString().split('T')[0]}.csv`)
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      
      toast({
        title: 'Başarılı',
        description: 'Müşteri listesi Excel olarak indirildi',
      })
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: 'Excel export sırasında bir hata oluştu',
        variant: 'destructive',
      })
    }
  }

  // Calculate statistics
  const totalCustomers = customers.length
  const individualCustomers = customers.filter((c) => c.type === 'INDIVIDUAL').length
  const corporateCustomers = customers.filter((c) => c.type === 'CORPORATE').length

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">👥 Müşteriler</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">
            Müşteri yönetimi ve bakiye işlemleri
          </p>
        </div>
        <Button 
          onClick={() => setIsFormOpen(!isFormOpen)}
          className="w-full sm:w-auto"
          size="sm"
        >
          <Plus className="h-4 w-4 mr-2" />
          {isFormOpen ? 'İptal' : 'Yeni Müşteri Ekle'}
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-base font-medium">Toplam Müşteri Sayısı</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalCustomers}</div>
            <p className="text-xs text-muted-foreground">Tüm müşteriler</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-base font-medium">👤 Bireysel Müşteri Sayısı</CardTitle>
            <User className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{individualCustomers}</div>
            <p className="text-xs text-muted-foreground">Bireysel müşteriler</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-base font-medium">🏢 Kurumsal Müşteri Sayısı</CardTitle>
            <Building2 className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">{corporateCustomers}</div>
            <p className="text-xs text-muted-foreground">Kurumsal müşteriler</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-base font-medium">📊 Dağılım</CardTitle>
            {totalCustomers > 0 && (
              <div className="flex items-center gap-3 text-xs">
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-blue-600"></div>
                  <span className="text-muted-foreground">Bireysel</span>
                  <span className="font-semibold text-gray-900">
                    {((individualCustomers / totalCustomers) * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-purple-600"></div>
                  <span className="text-muted-foreground">Kurumsal</span>
                  <span className="font-semibold text-gray-900">
                    {((corporateCustomers / totalCustomers) * 100).toFixed(1)}%
                  </span>
                </div>
              </div>
            )}
          </CardHeader>
          <CardContent>
            {totalCustomers > 0 ? (
              <div className="flex items-center justify-center">
                <div className="relative w-24 h-24 sm:w-28 sm:h-28">
                  <svg viewBox="0 0 100 100" className="transform -rotate-90">
                    <circle
                      cx="50"
                      cy="50"
                      r="45"
                      fill="none"
                      stroke="#e5e7eb"
                      strokeWidth="10"
                    />
                    {individualCustomers > 0 && (
                      <circle
                        cx="50"
                        cy="50"
                        r="45"
                        fill="none"
                        stroke="#3b82f6"
                        strokeWidth="10"
                        strokeDasharray={`${(individualCustomers / totalCustomers) * 282.6} 282.6`}
                        strokeLinecap="round"
                      />
                    )}
                    {corporateCustomers > 0 && (
                      <circle
                        cx="50"
                        cy="50"
                        r="45"
                        fill="none"
                        stroke="#9333ea"
                        strokeWidth="10"
                        strokeDasharray={`${(corporateCustomers / totalCustomers) * 282.6} 282.6`}
                        strokeDashoffset={`-${(individualCustomers / totalCustomers) * 282.6}`}
                        strokeLinecap="round"
                      />
                    )}
                  </svg>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-28 text-sm text-muted-foreground">
                Henüz müşteri yok
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Edit Form */}
      {isEditFormOpen && editingCustomer && (
        <Card>
          <CardHeader>
            <CardTitle>Müşteri Düzenle</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmitEdit(onEditSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="editEmail">E-posta</Label>
                <Input
                  id="editEmail"
                  type="email"
                  placeholder="ornek@email.com"
                  {...registerEdit('email')}
                />
                {editErrors.email && (
                  <p className="text-sm text-destructive">{editErrors.email.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="editType">Tür</Label>
                <select
                  id="editType"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  {...registerEdit('type')}
                >
                  <option value="INDIVIDUAL">Bireysel</option>
                  <option value="CORPORATE">Kurumsal</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="editFullName">
                  {editCustomerType === 'INDIVIDUAL' || editingCustomer.type === 'INDIVIDUAL' ? 'Ad Soyad' : 'Firma Ünvanı'}
                </Label>
                <Input
                  id="editFullName"
                  placeholder={editCustomerType === 'INDIVIDUAL' || editingCustomer.type === 'INDIVIDUAL' ? 'Ad Soyad' : 'Firma Ünvanı'}
                  {...registerEdit('fullName')}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="editPhone">Telefon</Label>
                <Input
                  id="editPhone"
                  placeholder="0555 555 55 55"
                  {...registerEdit('phone')}
                />
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="editIsActive"
                  {...registerEdit('isActive')}
                  className="rounded border-gray-300"
                />
                <Label htmlFor="editIsActive" className="cursor-pointer">
                  Aktif
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="editCurrentAccountEnabled"
                  {...registerEdit('currentAccountEnabled')}
                  className="rounded border-gray-300"
                />
                <Label htmlFor="editCurrentAccountEnabled" className="cursor-pointer">
                  Cari hesap aktif
                </Label>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-4">
                <Button type="submit" className="w-full sm:w-auto" size="sm">Kaydet</Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsEditFormOpen(false)
                    resetEdit()
                    setEditingId(null)
                    setEditingCustomer(null)
                  }}
                  className="w-full sm:w-auto"
                  size="sm"
                >
                  İptal
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Add Form */}
      {isFormOpen && (
        <Card>
          <CardHeader>
            <CardTitle>Yeni Müşteri</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">E-posta *</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="ornek@email.com"
                  {...register('email')}
                />
                {errors.email && (
                  <p className="text-sm text-destructive">{errors.email.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Şifre *</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••"
                  {...register('password')}
                />
                {errors.password && (
                  <p className="text-sm text-destructive">{errors.password.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="type">Müşteri Türü *</Label>
                <select
                  id="type"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  {...register('type')}
                >
                  <option value="INDIVIDUAL">Bireysel</option>
                  <option value="CORPORATE">Kurumsal</option>
                </select>
              </div>
              {customerType === 'INDIVIDUAL' ? (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Ad Soyad *</Label>
                    <Input
                      id="fullName"
                      placeholder="Ad Soyad"
                      {...register('fullName')}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Telefon *</Label>
                    <Input
                      id="phone"
                      placeholder="0555 555 55 55"
                      {...register('phone')}
                    />
                  </div>
                </>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="companyName">Firma Ünvanı *</Label>
                  <Input
                    id="companyName"
                    placeholder="Firma Ünvanı"
                    {...register('companyName')}
                  />
                </div>
              )}
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="creditEnabled"
                  {...register('creditEnabled')}
                  className="rounded border-gray-300"
                />
                <Label htmlFor="creditEnabled" className="cursor-pointer">
                  Kredi sistemi aktif
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="currentAccountEnabled"
                  {...register('currentAccountEnabled')}
                  className="rounded border-gray-300"
                />
                <Label htmlFor="currentAccountEnabled" className="cursor-pointer">
                  Cari hesap aktif
                </Label>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-4">
                <Button type="submit" className="w-full sm:w-auto" size="sm">Ekle</Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsFormOpen(false)
                    reset()
                  }}
                  className="w-full sm:w-auto"
                  size="sm"
                >
                  İptal
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Customers List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Yükleniyor...</p>
          </div>
        </div>
      ) : (
        <Card>
          <CardHeader className="space-y-4 pb-4">
            <div className="flex flex-row items-center justify-between">
              <div>
              <CardTitle className="text-lg sm:text-xl">👥 Müşteri Listesi</CardTitle>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportToExcel}
                className="h-9 px-3 sm:px-4"
              >
                <Download className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">Excel'e Aktar</span>
                <span className="sm:hidden">Excel</span>
              </Button>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Müşteri ara (ad, e-posta, telefon)..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onKeyPress={handleSearchKeyPress}
                  className="pl-10 h-9 text-sm"
                />
              </div>
              {totalPages > 1 && (
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                    className="h-9 px-3"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span className="hidden sm:inline ml-1">Önceki</span>
                  </Button>
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <span className="px-2">Sayfa</span>
                    <span className="font-semibold text-foreground">{currentPage}</span>
                    <span className="px-2">/</span>
                    <span className="font-semibold text-foreground">{totalPages}</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                    className="h-9 px-3"
                  >
                    <span className="hidden sm:inline mr-1">Sonraki</span>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b bg-gradient-to-r from-blue-50/50 to-purple-50/50">
                    <th className="text-left p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-700">Müşteri</th>
                    <th className="text-left p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-700">E-posta</th>
                    <th className="text-left p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-700">Telefon</th>
                    <th className="text-left p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-700">Tür</th>
                    <th className="text-left p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-700">Üyelik Tarihi</th>
                    <th className="text-left p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-700">Durum</th>
                    <th className="text-left p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-700">Kredi</th>
                    <th className="text-left p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-700">Cari</th>
                    <th className="text-left p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-700">İstatistikler</th>
                    <th className="text-right p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-700">İşlemler</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((customer, index) => (
                    <tr
                      key={customer.id}
                      className={`border-b transition-colors hover:bg-blue-50/30 ${
                        index % 2 === 0 
                          ? 'bg-white' 
                          : 'bg-gradient-to-r from-blue-50/20 to-purple-50/20'
                      }`}
                    >
                      <td className="p-3 sm:p-4">
                        <div className="font-semibold text-xs sm:text-sm text-gray-900">
                          {customer.fullName || customer.companyName || 'Müşteri'}
                        </div>
                      </td>
                      <td className="p-3 sm:p-4">
                        <div className="text-xs sm:text-sm text-gray-700 truncate max-w-[150px] sm:max-w-none">
                          {customer.user.email}
                        </div>
                      </td>
                      <td className="p-3 sm:p-4">
                        <div className="text-xs sm:text-sm text-gray-700">
                          {customer.phone || '-'}
                        </div>
                      </td>
                      <td className="p-3 sm:p-4">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          customer.type === 'INDIVIDUAL'
                            ? 'bg-blue-100/80 text-blue-800'
                            : 'bg-purple-100/80 text-purple-800'
                        }`}>
                          {customer.type === 'INDIVIDUAL' ? '👤 Bireysel' : '🏢 Kurumsal'}
                        </span>
                      </td>
                      <td className="p-3 sm:p-4">
                        <div className="text-xs sm:text-sm text-gray-700">
                          📅 {formatDate(customer.createdAt)}
                        </div>
                      </td>
                      <td className="p-3 sm:p-4">
                        <span
                          className={`px-2 py-1 rounded text-xs font-medium ${
                            customer.isActive
                              ? 'bg-green-100/80 text-green-800'
                              : 'bg-gray-100/80 text-gray-600'
                          }`}
                        >
                          {customer.isActive ? '✓ Aktif' : '✗ Pasif'}
                        </span>
                      </td>
                      <td className="p-3 sm:p-4">
                        {customer.creditEnabled ? (
                          <div className="space-y-1">
                            <span className="px-2 py-0.5 rounded text-xs font-medium bg-green-100/80 text-green-800 block w-fit">
                              💳 Aktif
                            </span>
                            <div className="text-xs text-gray-600">
                              {Number(customer.creditBalance).toFixed(2)} ₺
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">-</span>
                        )}
                      </td>
                      <td className="p-3 sm:p-4">
                        {customer.currentAccountEnabled ? (
                          <div className="space-y-1">
                            <span className="px-2 py-0.5 rounded text-xs font-medium bg-purple-100/80 text-purple-800 block w-fit">
                              📋 Aktif
                            </span>
                            <div className="text-xs text-gray-600">
                              {customer.currentAccountDebt !== undefined
                                ? Number(customer.currentAccountDebt).toFixed(2)
                                : '0.00'} ₺
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">-</span>
                        )}
                      </td>
                      <td className="p-3 sm:p-4">
                        {customer._count && (
                          <div className="flex flex-col gap-1 text-xs text-gray-600">
                            <span>📦 {customer._count.deliveries || 0} teslimat</span>
                            <span>📍 {customer._count.addresses || 0} adres</span>
                          </div>
                        )}
                      </td>
                      <td className="p-3 sm:p-4">
                        <div className="flex justify-end">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 px-2"
                              >
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuItem onClick={() => handleEdit(customer)}>
                                <Edit className="h-4 w-4 mr-2" />
                                Düzenle
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <Dialog open={balanceDialogOpen} onOpenChange={setBalanceDialogOpen}>
                                <DialogTrigger asChild>
                                  <DropdownMenuItem
                                    onSelect={(e) => {
                                      e.preventDefault()
                                      setSelectedCustomerId(customer.id)
                                      setBalanceDialogOpen(true)
                                    }}
                                  >
                                    <CreditCard className="h-4 w-4 mr-2" />
                                    Bakiye İşlemi
                                  </DropdownMenuItem>
                                </DialogTrigger>
                                <DialogContent>
                                  <DialogHeader>
                                    <DialogTitle>Bakiye İşlemi</DialogTitle>
                                    <DialogDescription>
                                      Müşteri bakiyesini artırın veya azaltın
                                    </DialogDescription>
                                  </DialogHeader>
                                  <form onSubmit={handleSubmitBalance(onBalanceSubmit)} className="space-y-4">
                                    <div className="space-y-2">
                                      <Label htmlFor="operation">İşlem Türü</Label>
                                      <select
                                        id="operation"
                                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                        {...registerBalance('operation')}
                                      >
                                        <option value="add">Bakiye Ekle</option>
                                        <option value="subtract">Bakiye Düş</option>
                                      </select>
                                    </div>
                                    <div className="space-y-2">
                                      <Label htmlFor="amount">Miktar (₺)</Label>
                                      <Input
                                        id="amount"
                                        type="number"
                                        step="0.01"
                                        placeholder="0.00"
                                        {...registerBalance('amount', { valueAsNumber: true })}
                                      />
                                      {balanceErrors.amount && (
                                        <p className="text-sm text-destructive">
                                          {balanceErrors.amount.message}
                                        </p>
                                      )}
                                    </div>
                                    <div className="flex flex-col sm:flex-row gap-2 sm:gap-4">
                                      <Button type="submit" className="w-full sm:w-auto">İşlemi Yap</Button>
                                      <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => {
                                          setBalanceDialogOpen(false)
                                          resetBalance()
                                          setSelectedCustomerId(null)
                                        }}
                                        className="w-full sm:w-auto"
                                      >
                                        İptal
                                      </Button>
                                    </div>
                                  </form>
                                </DialogContent>
                              </Dialog>
                              <DropdownMenuItem
                                onClick={() => handleToggleCredit(customer.id)}
                              >
                                {customer.creditEnabled ? (
                                  <X className="h-4 w-4 mr-2" />
                                ) : (
                                  <Check className="h-4 w-4 mr-2" />
                                )}
                                {customer.creditEnabled ? 'Kredi Kapat' : 'Kredi Aç'}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleToggleCurrentAccount(customer.id)}
                              >
                                {customer.currentAccountEnabled ? (
                                  <X className="h-4 w-4 mr-2" />
                                ) : (
                                  <Check className="h-4 w-4 mr-2" />
                                )}
                                {customer.currentAccountEnabled ? 'Cari Kapat' : 'Cari Aç'}
                              </DropdownMenuItem>
                              {customer.currentAccountEnabled && (
                                <DropdownMenuItem
                                  onClick={() => openPaymentDialog(customer.id)}
                                >
                                  <DollarSign className="h-4 w-4 mr-2" />
                                  Tahsilat Ekle
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => handleDeleteClick(customer.id)}
                                className="text-red-600 focus:text-red-600 focus:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Sil
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Payment Dialog */}
      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Tahsilat Ekle</DialogTitle>
            <DialogDescription>
              Müşteriden alınan tahsilat tutarını giriniz
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitPayment(onPaymentSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="paymentAmount">Tutar (₺) *</Label>
              <Input
                id="paymentAmount"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                {...registerPayment('amount', { valueAsNumber: true })}
              />
              {paymentErrors.amount && (
                <p className="text-sm text-destructive">{paymentErrors.amount.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="paymentNotes">Not (Opsiyonel)</Label>
              <textarea
                id="paymentNotes"
                className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                placeholder="Tahsilat hakkında notlar..."
                {...registerPayment('notes')}
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-4">
              <Button type="submit" className="w-full sm:w-auto">Kaydet</Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setPaymentDialogOpen(false)
                  resetPayment()
                  setSelectedCustomerId(null)
                }}
                className="w-full sm:w-auto"
              >
                İptal
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete First Confirm Dialog */}
      <Dialog open={deleteConfirmDialogOpen} onOpenChange={setDeleteConfirmDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="text-red-600">⚠️ Müşteriyi Sil</DialogTitle>
            <DialogDescription>
              Bu müşteriyi silmek istediğinize emin misiniz? Bu işlem geri alınamaz.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => {
                setDeleteConfirmDialogOpen(false)
                setCustomerToDelete(null)
              }}
            >
              Hayır
            </Button>
            <Button
              variant="destructive"
              onClick={handleFirstConfirm}
            >
              Evet
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Final Confirm Dialog */}
      <Dialog open={deleteFinalConfirmDialogOpen} onOpenChange={setDeleteFinalConfirmDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="text-red-600">🔴 Son Onay</DialogTitle>
            <DialogDescription>
              Şu an silme işlemi gerçekleştiriyor. Onaylıyor musunuz? Bu işlem kesinlikle geri alınamaz.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => {
                setDeleteFinalConfirmDialogOpen(false)
                setCustomerToDelete(null)
              }}
            >
              Hayır
            </Button>
            <Button
              variant="destructive"
              onClick={handleFinalConfirm}
            >
              Evet, Sil
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}