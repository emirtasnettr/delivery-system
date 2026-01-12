'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Package, Plus, Search, Truck, UserPlus, Edit, RefreshCw, ChevronDown, CheckCircle, CreditCard, Banknote, FileText, AlertCircle, X, XCircle } from 'lucide-react'
import api from '@/lib/api'
import { useToast } from '@/hooks/use-toast'
import Link from 'next/link'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'

const assignSchema = z.object({
  courierId: z.string().min(1, 'Kurye seçilmelidir'),
  earningsPercentage: z.number().min(0, 'Yüzde 0 veya daha büyük olmalıdır').max(100, 'Yüzde 100\'den fazla olamaz').optional(),
  estimatedDeliveryTime: z.string().optional(),
})

const cancelSchema = z.object({
  cancellationReason: z.string().min(30, 'İptal nedeni en az 30 karakter olmalıdır'),
})

const weightOptions = [
  { value: 'UP_TO_5KG', label: '5 KG\'ye kadar', extraFee: 0 },
  { value: 'UP_TO_10KG', label: '10 KG\'ye kadar', extraFee: 100 },
  { value: 'UP_TO_20KG', label: '20 KG\'ye kadar', extraFee: 150 },
  { value: 'OVER_50KG', label: '50 KG ve Üzeri', extraFee: 250 },
]

const vehicleTypes = [
  { value: 'MOTORCYCLE', label: 'Motosiklet', emoji: '🏍️' },
  { value: 'CAR', label: 'Araba', emoji: '🚗' },
]

const adminDeliverySchema = z.object({
  customerId: z.string().optional(),
  senderName: z.string().min(1, 'Gönderici adı gereklidir'),
  senderPhone: z.string().min(1, 'Gönderici telefon gereklidir'),
  senderAddressLine: z.string().min(1, 'Gönderici adresi gereklidir'),
  senderDistrict: z.string().min(1, 'Gönderici ilçe gereklidir'),
  senderCity: z.string().optional(),
  receiverName: z.string().min(1, 'Alıcı adı gereklidir'),
  receiverPhone: z.string().min(1, 'Alıcı telefon gereklidir'),
  receiverAddressLine: z.string().min(1, 'Alıcı adresi gereklidir'),
  receiverDistrict: z.string().min(1, 'Alıcı ilçe gereklidir'),
  receiverCity: z.string().optional(),
  weight: z.enum(['UP_TO_5KG', 'UP_TO_10KG', 'UP_TO_20KG', 'OVER_50KG']),
  vehicleType: z.enum(['MOTORCYCLE', 'CAR']),
  packageContent: z.string().min(10, 'Gönderi içeriği en az 10 karakter olmalıdır'),
  description: z.string().optional(),
  paymentMethod: z.enum(['CREDIT', 'BANK_TRANSFER', 'CURRENT_ACCOUNT']).optional(),
})

const newCustomerSchema = z.object({
  email: z.string().email('Geçerli bir e-posta adresi giriniz'),
  password: z.string().min(6, 'Şifre en az 6 karakter olmalıdır'),
  type: z.enum(['INDIVIDUAL', 'CORPORATE']),
  fullName: z.string().optional(),
  companyName: z.string().optional(),
  phone: z.string().optional(),
  creditEnabled: z.boolean().optional(),
})

interface Delivery {
  id: string
  status: string
  deliveryFee: number
  paymentMethod: string
  senderName: string
  senderPhone: string
  receiverName: string
  receiverPhone: string
  receiverDistrict: string
  estimatedDeliveryTime?: string
  createdAt: string
  cancellationReason?: string
  earningsAmount?: number | null
  courier?: {
    id: string
    fullName: string
    earningsPercentage?: number
  }
}

const statusLabels: Record<string, string> = {
  PLANNED: 'Planlandı',
  ASSIGNED_TO_COURIER: 'Kuryeye Atandı',
  GOING_TO_SENDER: 'Göndericiye Gidiyor',
  GOING_TO_RECEIVER: 'Alıcıya Gidiyor',
  DELIVERED: 'Teslim Edildi',
  CANCELLED: 'İptal Edildi',
}

const statusColors: Record<string, string> = {
  PLANNED: 'bg-gray-100 text-gray-800',
  ASSIGNED_TO_COURIER: 'bg-blue-100 text-blue-800',
  GOING_TO_SENDER: 'bg-yellow-100 text-yellow-800',
  GOING_TO_RECEIVER: 'bg-orange-100 text-orange-800',
  DELIVERED: 'bg-green-100 text-green-800 border-green-300',
  CANCELLED: 'bg-red-100 text-red-800',
}

export default function DeliveriesPage() {
  const [deliveries, setDeliveries] = useState<Delivery[]>([])
  const [couriers, setCouriers] = useState<any[]>([])
  const [districts, setDistricts] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isCreatingDelivery, setIsCreatingDelivery] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)
  const [userRole, setUserRole] = useState<string>('')
  const [assignDialogOpen, setAssignDialogOpen] = useState(false)
  const [changeCourierDialogOpen, setChangeCourierDialogOpen] = useState(false)
  const [statusDialogOpen, setStatusDialogOpen] = useState(false)
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false)
  const [newDeliveryDialogOpen, setNewDeliveryDialogOpen] = useState(false)
  const [selectedDelivery, setSelectedDelivery] = useState<Delivery | null>(null)
  const [selectedCourierId, setSelectedCourierId] = useState<string>('')
  const [selectedDistrictFee, setSelectedDistrictFee] = useState<number | null>(null)
  const [customers, setCustomers] = useState<any[]>([])
  const [customerSearchTerm, setCustomerSearchTerm] = useState('')
  const [customerSearchInput, setCustomerSearchInput] = useState('')
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null)
  const [isCustomerDropdownOpen, setIsCustomerDropdownOpen] = useState(false)
  const [newCustomerDialogOpen, setNewCustomerDialogOpen] = useState(false)
  const [isCreatingCustomer, setIsCreatingCustomer] = useState(false)
  const { toast } = useToast()

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<z.infer<typeof assignSchema>>({
    resolver: zodResolver(assignSchema),
  })

  const {
    register: registerAdminDelivery,
    handleSubmit: handleSubmitAdminDelivery,
    reset: resetAdminDelivery,
    watch: watchAdminDelivery,
    setValue: setAdminDeliveryValue,
    formState: { errors: adminDeliveryErrors },
  } = useForm<z.infer<typeof adminDeliverySchema>>({
    resolver: zodResolver(adminDeliverySchema),
    defaultValues: {
      senderCity: 'İstanbul',
      receiverCity: 'İstanbul',
      weight: 'UP_TO_5KG',
      vehicleType: 'MOTORCYCLE',
    },
  })

  const {
    register: registerNewCustomer,
    handleSubmit: handleSubmitNewCustomer,
    reset: resetNewCustomer,
    watch: watchNewCustomer,
    formState: { errors: newCustomerErrors },
  } = useForm<z.infer<typeof newCustomerSchema>>({
    resolver: zodResolver(newCustomerSchema),
    defaultValues: {
      type: 'INDIVIDUAL',
      creditEnabled: false,
    },
  })

  const {
    register: registerCancel,
    handleSubmit: handleSubmitCancel,
    reset: resetCancel,
    formState: { errors: cancelErrors },
  } = useForm<z.infer<typeof cancelSchema>>({
    resolver: zodResolver(cancelSchema),
  })

  const newCustomerType = watchNewCustomer('type')

  const adminSenderDistrict = watchAdminDelivery('senderDistrict')
  const adminReceiverDistrict = watchAdminDelivery('receiverDistrict')
  const adminWeight = watchAdminDelivery('weight')
  const adminVehicleType = watchAdminDelivery('vehicleType')

  const watchedCourierId = watch('courierId')
  const watchedEarningsPercentage = watch('earningsPercentage')
  
  // Get selected courier and calculate default percentage
  const selectedCourier = watchedCourierId ? couriers.find(c => c.id === watchedCourierId) : null
  const defaultEarningsPercentage = selectedCourier?.earningsPercentage 
    ? Number(selectedCourier.earningsPercentage).toFixed(2) 
    : '50'

  useEffect(() => {
    // Get user role
    api.get('/auth/me')
      .then((res) => {
        const role = res.data.user?.role || res.data.role || ''
        setUserRole(role)
        
        // Load couriers if admin
        if (role === 'ADMIN') {
          loadCouriers()
          loadDistricts()
          loadCustomers()
        }
      })
      .catch(() => {})

    // Load deliveries
    loadDeliveries()
  }, [])

  // Watch courier selection and set default percentage
  useEffect(() => {
    if (watchedCourierId && selectedDelivery) {
      const selectedCourier = couriers.find(c => c.id === watchedCourierId)
      if (selectedCourier && !watchedEarningsPercentage) {
        setValue('earningsPercentage', Number(selectedCourier.earningsPercentage || 50))
      }
    }
  }, [watchedCourierId, couriers, selectedDelivery, watchedEarningsPercentage, setValue])

  // Load districts and customers when dialog opens
  useEffect(() => {
    if (newDeliveryDialogOpen && userRole === 'ADMIN') {
      loadDistricts()
      loadCustomers()
    }
  }, [newDeliveryDialogOpen, userRole])

  // Load customers when search term changes
  useEffect(() => {
    if (isCustomerDropdownOpen) {
      loadCustomers()
    }
  }, [customerSearchTerm, isCustomerDropdownOpen])

  // Load district price when sender and receiver districts are selected
  useEffect(() => {
    const loadDistrictPrice = async () => {
      if (adminSenderDistrict && adminReceiverDistrict && adminSenderDistrict !== adminReceiverDistrict) {
        try {
          const response = await api.get(`/districts/prices/${adminSenderDistrict}/${adminReceiverDistrict}`)
          if (response.data && response.data.price) {
            setSelectedDistrictFee(Number(response.data.price))
          } else {
            setSelectedDistrictFee(null)
          }
        } catch (error: any) {
          if (error.response?.status === 404) {
            setSelectedDistrictFee(null)
          } else {
            console.error('Error loading district price:', error)
            setSelectedDistrictFee(null)
          }
        }
      } else {
        setSelectedDistrictFee(null)
      }
    }
    loadDistrictPrice()
  }, [adminSenderDistrict, adminReceiverDistrict])

  const loadDeliveries = async () => {
    try {
      setIsLoading(true)
      const response = await api.get('/deliveries')
      
      if (userRole === 'COURIER') {
        // For courier: show all assigned deliveries (including DELIVERED and CANCELLED), last 15, sorted by createdAt desc
        const courierDeliveries = response.data
          .filter((d: Delivery) => d.courier) // Only deliveries assigned to this courier (all statuses)
          .sort((a: Delivery, b: Delivery) => 
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          )
          .slice(0, 15) // Last 15 deliveries (including completed and cancelled)
        setDeliveries(courierDeliveries)
      } else {
        // For admin: Filter out DELIVERED and CANCELLED deliveries from main page
        const filteredDeliveries = response.data.filter((d: Delivery) => 
          d.status !== 'DELIVERED' && d.status !== 'CANCELLED'
        )
        setDeliveries(filteredDeliveries)
      }
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: 'Teslimatlar yüklenirken bir hata oluştu',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  const onSubmitAdminDelivery = async (data: z.infer<typeof adminDeliverySchema>) => {
    setIsCreatingDelivery(true)
    try {
      const submitData: any = {
        ...data,
        paymentMethod: data.paymentMethod || 'BANK_TRANSFER',
        customerId: selectedCustomerId || undefined,
      }

      await api.post('/deliveries/admin', submitData)
      toast({
        title: 'Başarılı',
        description: 'Teslimat oluşturuldu',
      })
      setNewDeliveryDialogOpen(false)
      resetAdminDelivery()
      setSelectedDistrictFee(null)
      setSelectedCustomerId(null)
      setCustomerSearchInput('')
      setCustomerSearchTerm('')
      setIsCustomerDropdownOpen(false)
      loadDeliveries()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Teslimat oluşturulurken bir hata oluştu',
        variant: 'destructive',
      })
    } finally {
      setIsCreatingDelivery(false)
    }
  }

  const loadCouriers = async () => {
    try {
      const response = await api.get('/couriers')
      setCouriers(response.data.filter((c: any) => c.isActive))
    } catch (error: any) {
      console.error('Error loading couriers:', error)
    }
  }

  const loadDistricts = async () => {
    try {
      const response = await api.get('/districts?activeOnly=true')
      setDistricts(response.data)
    } catch (error) {
      console.error('Error loading districts:', error)
      toast({
        title: 'Hata',
        description: 'İlçeler yüklenirken bir hata oluştu',
        variant: 'destructive',
      })
    }
  }

  const loadCustomers = async () => {
    try {
      const params = new URLSearchParams()
      params.append('page', '1')
      params.append('limit', '200')
      if (customerSearchTerm.trim()) {
        params.append('search', customerSearchTerm.trim())
      }
      
      const response = await api.get(`/customers?${params.toString()}`)
      setCustomers(response.data.data || response.data || [])
    } catch (error: any) {
      console.error('Error loading customers:', error)
    }
  }

  const handleCustomerSearchKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      setCustomerSearchTerm(customerSearchInput)
    }
  }

  const handleSelectCustomer = (customer: any) => {
    setSelectedCustomerId(customer.id)
    setAdminDeliveryValue('customerId', customer.id)
    setAdminDeliveryValue('senderName', customer.fullName || customer.companyName || '')
    setAdminDeliveryValue('senderPhone', customer.phone || '')
    setIsCustomerDropdownOpen(false)
    setCustomerSearchInput('')
    setCustomerSearchTerm('')
  }

  const handleCreateNewCustomer = async (data: z.infer<typeof newCustomerSchema>) => {
    setIsCreatingCustomer(true)
    try {
      const { currentAccountEnabled, ...submitData } = data
      const response = await api.post('/customers', submitData)
      const newCustomer = response.data
      
      toast({
        title: 'Başarılı',
        description: 'Müşteri başarıyla oluşturuldu',
      })
      
      // Select the newly created customer
      handleSelectCustomer(newCustomer)
      setNewCustomerDialogOpen(false)
      resetNewCustomer()
      loadCustomers()
    } catch (error: any) {
      console.error('Error creating customer:', error)
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error || 
                          (error.response?.data?.message && Array.isArray(error.response.data.message) 
                            ? error.response.data.message.join(', ') 
                            : error.response?.data?.message) ||
                          error.message || 
                          'Müşteri oluşturulurken bir hata oluştu'
      toast({
        title: 'Hata',
        description: errorMessage,
        variant: 'destructive',
      })
    } finally {
      setIsCreatingCustomer(false)
    }
  }

  const handleAssignClick = (delivery: Delivery) => {
    setSelectedDelivery(delivery)
    setAssignDialogOpen(true)
    reset({
      courierId: '',
      earningsPercentage: undefined,
      estimatedDeliveryTime: '',
    })
  }

  const onSubmitAssign = async (data: z.infer<typeof assignSchema>) => {
    if (!selectedDelivery) return

    try {
      const isChanging = changeCourierDialogOpen
      
      // Calculate earnings amount from percentage if provided, otherwise backend will use courier's default
      let earningsAmount: number | undefined = undefined
      if (data.earningsPercentage !== undefined && data.earningsPercentage !== null) {
        // Calculate from percentage
        earningsAmount = Number(selectedDelivery.deliveryFee) * (Number(data.earningsPercentage) / 100)
      }
      // If no percentage provided, backend will use courier's default percentage
      
      await api.patch(`/deliveries/${selectedDelivery.id}/assign`, {
        courierId: data.courierId,
        earningsAmount: earningsAmount,
        estimatedDeliveryTime: data.estimatedDeliveryTime || undefined,
      })
      
      toast({
        title: 'Başarılı',
        description: isChanging ? 'Kurye değiştirildi' : 'Teslimat kuryeye atandı',
      })
      
      setAssignDialogOpen(false)
      setChangeCourierDialogOpen(false)
      setSelectedDelivery(null)
      reset()
      loadDeliveries()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Kurye atama sırasında bir hata oluştu',
        variant: 'destructive',
      })
    }
  }

  const handleChangeCourierClick = (delivery: Delivery) => {
    setSelectedDelivery(delivery)
    setChangeCourierDialogOpen(true)
    reset({
      courierId: delivery.courier?.id || '',
      earningsPercentage: undefined,
      estimatedDeliveryTime: delivery.estimatedDeliveryTime || '',
    })
  }

  const handleChangeStatusClick = (delivery: Delivery) => {
    setSelectedDelivery(delivery)
    setStatusDialogOpen(true)
  }

  const handleStatusChange = async (status: string, deliveryId?: string) => {
    const targetDeliveryId = deliveryId || selectedDelivery?.id
    if (!targetDeliveryId) return

    try {
      await api.patch(`/deliveries/${targetDeliveryId}/status`, { status })
      
      toast({
        title: 'Başarılı',
        description: status === 'DELIVERED' ? 'Teslimat teslim edildi olarak işaretlendi ✅' : 'Teslimat durumu güncellendi',
      })
      
      setStatusDialogOpen(false)
      if (!deliveryId) {
        setSelectedDelivery(null)
      }
      loadDeliveries()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Durum güncellenirken bir hata oluştu',
        variant: 'destructive',
      })
    }
  }

  const handleCancelClick = (delivery: Delivery) => {
    setSelectedDelivery(delivery)
    setCancelDialogOpen(true)
    resetCancel()
  }

  const onSubmitCancel = async (data: z.infer<typeof cancelSchema>) => {
    if (!selectedDelivery) return

    setIsCancelling(true)
    try {
      await api.patch(`/deliveries/${selectedDelivery.id}/cancel`, {
        cancellationReason: data.cancellationReason,
      })
      
      toast({
        title: 'Başarılı',
        description: 'Teslimat iptal edildi',
      })
      
      setCancelDialogOpen(false)
      setSelectedDelivery(null)
      resetCancel()
      loadDeliveries()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Teslimat iptal edilirken bir hata oluştu',
        variant: 'destructive',
      })
    } finally {
      setIsCancelling(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">
            {userRole === 'COURIER' ? '📦 Teslimatlarım' : '📦 Teslimatlar'}
          </h1>
          <p className="text-sm md:text-base text-muted-foreground mt-1">
            {userRole === 'ADMIN' && 'Tüm teslimatları görüntüleyin ve yönetin'}
            {userRole === 'CUSTOMER' && 'Teslimat taleplerinizi görüntüleyin ve takip edin'}
            {userRole === 'COURIER' && 'Atanan teslimatlarınızı görüntüleyin'}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          {userRole === 'ADMIN' && (
            <Button 
              className="w-full sm:w-auto"
              onClick={() => setNewDeliveryDialogOpen(true)}
            >
              <Plus className="h-4 w-4 mr-2" />
              Yeni Teslimat
            </Button>
          )}
          {userRole === 'CUSTOMER' && (
            <Link href="/dashboard/deliveries/new" className="w-full sm:w-auto">
              <Button className="w-full sm:w-auto">
                <Plus className="h-4 w-4 mr-2" />
                Yeni Teslimat Talebi
              </Button>
            </Link>
          )}
          {userRole === 'COURIER' && (
            <Link href="/dashboard/deliveries/pool" className="w-full sm:w-auto">
              <Button className="w-full sm:w-auto">
                <Package className="h-4 w-4 mr-2" />
                Teslimat Havuzu
              </Button>
            </Link>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Yükleniyor...</p>
          </div>
        </div>
      ) : deliveries.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Package className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Henüz teslimat yok</h3>
            <p className="text-muted-foreground text-center mb-4">
              {userRole === 'CUSTOMER' && 'İlk teslimat talebinizi oluşturun'}
              {userRole === 'ADMIN' && 'Henüz teslimat talebi oluşturulmamış'}
              {userRole === 'COURIER' && 'Size atanan teslimat bulunmuyor'}
            </p>
            {userRole === 'CUSTOMER' && (
              <Link href="/dashboard/deliveries/new">
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Yeni Teslimat Talebi Oluştur
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {deliveries.map((delivery) => {
            // Check if delivery is urgent (30+ minutes unassigned) - Only for ADMIN
            const isUrgent = userRole === 'ADMIN' && !delivery.courier && delivery.status === 'PLANNED' && (() => {
              const now = new Date()
              const created = new Date(delivery.createdAt)
              const diffMs = now.getTime() - created.getTime()
              const diffMinutes = Math.floor(diffMs / (1000 * 60))
              return diffMinutes >= 30
            })()

            return (
            <Card 
              key={delivery.id}
              className={
                delivery.status === 'DELIVERED' 
                  ? 'border-green-300 bg-green-50/30' 
                  : delivery.status === 'CANCELLED'
                  ? 'border-red-300 bg-red-50/30'
                  : isUrgent
                  ? 'border-red-500 bg-red-50/50 animate-pulse'
                  : ''
              }
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {isUrgent && <span className="text-red-600">⚠️</span>}
                    <CardTitle className={`text-lg ${isUrgent ? 'text-red-800' : ''}`}>
                      Teslimat #{delivery.id.slice(0, 8)}
                    </CardTitle>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      isUrgent
                        ? 'bg-red-100 text-red-800 border border-red-300'
                        : statusColors[delivery.status] || statusColors.PLANNED
                    }`}
                  >
                    {isUrgent 
                      ? '⚠️ Acil Durum (30+ dk)'
                      : statusLabels[delivery.status] || delivery.status}
                  </span>
                </div>
                <CardDescription className={isUrgent ? 'text-red-700' : ''}>
                  Oluşturulma: {formatDate(delivery.createdAt)}
                  {isUrgent && (
                    <span className="ml-2 text-xs font-semibold text-red-600">
                      • 30+ dakikadır atanmamış!
                    </span>
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-semibold mb-2 text-sm md:text-base">📤 Gönderici</h4>
                    <p className="text-xs md:text-sm text-muted-foreground">
                      <strong>Ad:</strong> {delivery.senderName}
                    </p>
                    <p className="text-xs md:text-sm text-muted-foreground">
                      <strong>Telefon:</strong> {delivery.senderPhone}
                    </p>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2 text-sm md:text-base">📥 Alıcı</h4>
                    <p className="text-xs md:text-sm text-muted-foreground">
                      <strong>Ad:</strong> {delivery.receiverName}
                    </p>
                    <p className="text-xs md:text-sm text-muted-foreground">
                      <strong>Telefon:</strong> {delivery.receiverPhone}
                    </p>
                    <p className="text-xs md:text-sm text-muted-foreground">
                      <strong>İlçe:</strong> {delivery.receiverDistrict}
                    </p>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex-1">
                    {userRole !== 'COURIER' && (
                      <div className="flex flex-wrap items-center gap-4 mb-3">
                        <div className="flex items-center gap-2 bg-green-50 dark:bg-green-950/30 px-3 py-2 rounded-md border border-green-200 dark:border-green-800 shadow-sm">
                          <span className="text-xs font-semibold text-green-700 dark:text-green-300">Ücret:</span>
                          <span className="text-base font-bold text-green-900 dark:text-green-100">
                            {delivery.deliveryFee} ₺
                          </span>
                        </div>
                        <div className="flex items-center gap-2 bg-purple-50 dark:bg-purple-950/30 px-3 py-2 rounded-md border border-purple-200 dark:border-purple-800 shadow-sm">
                          <span className="text-xs font-semibold text-purple-700 dark:text-purple-300">Ödeme:</span>
                          {delivery.paymentMethod === 'CREDIT' ? (
                            <span className="inline-flex items-center gap-1 text-green-600 dark:text-green-400 font-semibold">
                              <span>💳</span> Kredi
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 font-semibold">
                              <span>🏦</span> Havale/EFT
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                    {delivery.estimatedDeliveryTime && (
                      <p className="text-xs md:text-sm text-muted-foreground">
                        <strong>⏱️ Tahmini Teslimat:</strong>{' '}
                        {formatDate(delivery.estimatedDeliveryTime)}
                      </p>
                    )}
                    {delivery.status === 'CANCELLED' && delivery.cancellationReason && (
                      <div className="mt-3 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-md">
                        <p className="text-xs font-semibold text-red-700 dark:text-red-300 mb-1">
                          ❌ İptal Nedeni:
                        </p>
                        <p className="text-xs text-red-600 dark:text-red-400">
                          {delivery.cancellationReason}
                        </p>
                      </div>
                    )}
                  </div>
                  {!delivery.courier && (
                    <div className="flex flex-wrap items-center gap-2">
                      {userRole === 'ADMIN' && delivery.status === 'PLANNED' && (
                        <Button
                          variant="default"
                          onClick={() => handleAssignClick(delivery)}
                          size="sm"
                          className="flex-shrink-0"
                        >
                          <UserPlus className="h-4 w-4 mr-2" />
                          Kurye Ata
                        </Button>
                      )}
                      <Link href={`/dashboard/deliveries/${delivery.id}`}>
                        <Button variant="outline" size="sm" className="flex-shrink-0">Detaylar</Button>
                      </Link>
                    </div>
                  )}
                </div>
                {delivery.courier && (
                  <div className="mt-3 pt-3 border-t space-y-3">
                    <div className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/40 dark:to-indigo-950/40 px-3 py-2 rounded-md border border-blue-200/50 dark:border-blue-800/50 shadow-sm w-fit">
                      <Truck className="h-4 w-4 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                      <span className="text-xs font-medium text-blue-700 dark:text-blue-300">Kurye:</span>
                      <span className="text-sm font-semibold text-blue-900 dark:text-blue-100">
                        {delivery.courier.fullName}
                      </span>
                    </div>
                    {userRole === 'COURIER' && delivery.earningsAmount !== null && delivery.earningsAmount !== undefined && (
                      <div className="inline-flex items-center gap-2 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/40 dark:to-emerald-950/40 px-3 py-2 rounded-md border border-green-200/50 dark:border-green-800/50 shadow-sm w-fit">
                        <Banknote className="h-4 w-4 text-green-600 dark:text-green-400 flex-shrink-0" />
                        <span className="text-xs font-medium text-green-700 dark:text-green-300">💰 Kazanç:</span>
                        <span className="text-sm font-bold text-green-900 dark:text-green-100">
                          {Number(delivery.earningsAmount).toFixed(2)} ₺
                        </span>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                      {userRole === 'ADMIN' && (
                        <>
                          {delivery.status !== 'DELIVERED' && delivery.status !== 'CANCELLED' && (
                            <Button
                              variant="outline"
                              onClick={() => handleChangeCourierClick(delivery)}
                              size="sm"
                              className="flex-shrink-0"
                            >
                              <Edit className="h-4 w-4 mr-2" />
                              <span className="hidden sm:inline">Kurye Değiştir</span>
                              <span className="sm:hidden">Değiştir</span>
                            </Button>
                          )}
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="outline" size="sm" className="flex-shrink-0">
                                <RefreshCw className="h-4 w-4 mr-2" />
                                <span className="hidden sm:inline">Durum</span>
                                <ChevronDown className="h-4 w-4 ml-2" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuItem onClick={() => {
                                setSelectedDelivery(delivery)
                                handleStatusChange('PLANNED')
                              }}>
                                Planlandı
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => {
                                setSelectedDelivery(delivery)
                                handleStatusChange('ASSIGNED_TO_COURIER')
                              }}>
                                Kuryeye Atandı
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => {
                                setSelectedDelivery(delivery)
                                handleStatusChange('GOING_TO_SENDER')
                              }}>
                                Göndericiye Gidiyor
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => {
                                setSelectedDelivery(delivery)
                                handleStatusChange('GOING_TO_RECEIVER')
                              }}>
                                Alıcıya Gidiyor
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => {
                                setSelectedDelivery(delivery)
                                handleStatusChange('DELIVERED')
                              }}>
                                Teslim Edildi
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem 
                                onClick={() => {
                                  setSelectedDelivery(delivery)
                                  handleStatusChange('CANCELLED')
                                }}
                                className="text-red-600"
                              >
                                İptal Edildi
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </>
                      )}
                      {userRole === 'COURIER' && delivery.status !== 'DELIVERED' && delivery.status !== 'CANCELLED' && (
                        <Button
                          variant="default"
                          onClick={() => {
                            setSelectedDelivery(delivery)
                            handleStatusChange('DELIVERED')
                          }}
                          className="bg-green-600 hover:bg-green-700 text-white flex-shrink-0"
                          size="sm"
                        >
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Teslim Et
                        </Button>
                      )}
                      {userRole === 'ADMIN' && delivery.status !== 'DELIVERED' && delivery.status !== 'CANCELLED' && (
                        <Button
                          variant="destructive"
                          onClick={() => handleCancelClick(delivery)}
                          size="sm"
                          className="flex-shrink-0"
                        >
                          <XCircle className="h-4 w-4 mr-2" />
                          İptal Et
                        </Button>
                      )}
                      <Link href={`/dashboard/deliveries/${delivery.id}`}>
                        <Button variant="outline" size="sm" className="flex-shrink-0">Detaylar</Button>
                      </Link>
                    </div>
                  </div>
                )}
                {!delivery.courier && userRole === 'ADMIN' && delivery.status !== 'DELIVERED' && delivery.status !== 'CANCELLED' && (
                  <div className="mt-3 pt-3 border-t">
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="destructive"
                        onClick={() => handleCancelClick(delivery)}
                        size="sm"
                        className="flex-shrink-0"
                      >
                        <XCircle className="h-4 w-4 mr-2" />
                        İptal Et
                      </Button>
                      <Link href={`/dashboard/deliveries/${delivery.id}`}>
                        <Button variant="outline" size="sm" className="flex-shrink-0">Detaylar</Button>
                      </Link>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
            )
          })}
        </div>
      )}

      {/* Assign Courier Dialog */}
      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Kurye Ata</DialogTitle>
            <DialogDescription>
              Teslimatı bir kuryeye atayın ve kazanç miktarını belirleyin
            </DialogDescription>
          </DialogHeader>
          {selectedDelivery && (
            <form onSubmit={handleSubmit(onSubmitAssign)} className="space-y-4">
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm font-semibold mb-1">
                  Teslimat #{selectedDelivery.id.slice(0, 8)}
                </p>
                <p className="text-sm text-muted-foreground">
                  Gönderici: {selectedDelivery.senderName} → Alıcı: {selectedDelivery.receiverName}
                </p>
                <p className="text-sm text-muted-foreground">
                  İlçe: {selectedDelivery.receiverDistrict} | Ücret: {selectedDelivery.deliveryFee} ₺
                </p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="courierId">Kurye *</Label>
                <select
                  id="courierId"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  {...register('courierId')}
                >
                  <option value="">Kurye seçin</option>
                  {couriers.map((courier) => (
                    <option key={courier.id} value={courier.id}>
                      {courier.fullName} - {courier.phone}
                      {courier.earningsPercentage && ` (Varsayılan: %${Number(courier.earningsPercentage).toFixed(2)})`}
                    </option>
                  ))}
                </select>
                {errors.courierId && (
                  <p className="text-sm text-destructive">{errors.courierId.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="earningsPercentage">
                  Kazanç Oranı (%) <span className="text-muted-foreground text-xs">(Opsiyonel)</span>
                </Label>
                <Input
                  id="earningsPercentage"
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  placeholder="Kuryenin varsayılan oranı kullanılacak"
                  {...register('earningsPercentage', { valueAsNumber: true })}
                />
                {errors.earningsPercentage && (
                  <p className="text-sm text-destructive">{errors.earningsPercentage.message}</p>
                )}
                {watchedEarningsPercentage !== undefined && watchedEarningsPercentage !== null && selectedDelivery && (
                  <p className="text-xs text-green-600 font-medium">
                    💰 Hesaplanan Kazanç: {(Number(selectedDelivery.deliveryFee) * (Number(watchedEarningsPercentage) / 100)).toFixed(2)} ₺
                    <span className="text-muted-foreground ml-1">
                      (Teslimat Ücreti: {selectedDelivery.deliveryFee} ₺ × %{Number(watchedEarningsPercentage).toFixed(2)})
                    </span>
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  Boş bırakılırsa kuryenin varsayılan kazanç oranı (%{defaultEarningsPercentage}) kullanılır
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="estimatedDeliveryTime">
                  Tahmini Teslimat Zamanı <span className="text-muted-foreground text-xs">(Opsiyonel)</span>
                </Label>
                <Input
                  id="estimatedDeliveryTime"
                  type="datetime-local"
                  {...register('estimatedDeliveryTime')}
                />
              </div>

              <div className="flex gap-4 pt-4">
                <Button type="submit" className="flex-1">
                  <Truck className="h-4 w-4 mr-2" />
                  Ata
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setAssignDialogOpen(false)
                    setSelectedDelivery(null)
                    reset()
                  }}
                >
                  İptal
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Change Courier Dialog */}
      <Dialog open={changeCourierDialogOpen} onOpenChange={setChangeCourierDialogOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Kurye Değiştir</DialogTitle>
            <DialogDescription>
              Teslimatı başka bir kuryeye atayın
            </DialogDescription>
          </DialogHeader>
          {selectedDelivery && (
            <form onSubmit={handleSubmit(onSubmitAssign)} className="space-y-4">
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm font-semibold mb-1">
                  Teslimat #{selectedDelivery.id.slice(0, 8)}
                </p>
                <p className="text-sm text-muted-foreground">
                  Mevcut Kurye: {selectedDelivery.courier?.fullName || 'Atanmamış'}
                </p>
                <p className="text-sm text-muted-foreground">
                  Gönderici: {selectedDelivery.senderName} → Alıcı: {selectedDelivery.receiverName}
                </p>
                <p className="text-sm text-muted-foreground">
                  İlçe: {selectedDelivery.receiverDistrict} | Ücret: {selectedDelivery.deliveryFee} ₺
                </p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="changeCourierId">Yeni Kurye *</Label>
                <select
                  id="changeCourierId"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  {...register('courierId')}
                >
                  <option value="">Kurye seçin</option>
                  {couriers.map((courier) => (
                    <option key={courier.id} value={courier.id}>
                      {courier.fullName} - {courier.phone}
                      {courier.earningsPercentage && ` (Varsayılan: %${Number(courier.earningsPercentage).toFixed(2)})`}
                    </option>
                  ))}
                </select>
                {errors.courierId && (
                  <p className="text-sm text-destructive">{errors.courierId.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="changeEarningsPercentage">
                  Kazanç Oranı (%) <span className="text-muted-foreground text-xs">(Opsiyonel)</span>
                </Label>
                <Input
                  id="changeEarningsPercentage"
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  placeholder="Kuryenin varsayılan oranı kullanılacak"
                  {...register('earningsPercentage', { valueAsNumber: true })}
                />
                {errors.earningsPercentage && (
                  <p className="text-sm text-destructive">{errors.earningsPercentage.message}</p>
                )}
                {watchedEarningsPercentage !== undefined && watchedEarningsPercentage !== null && selectedDelivery && (
                  <p className="text-xs text-green-600 font-medium">
                    💰 Hesaplanan Kazanç: {(Number(selectedDelivery.deliveryFee) * (Number(watchedEarningsPercentage) / 100)).toFixed(2)} ₺
                    <span className="text-muted-foreground ml-1">
                      (Teslimat Ücreti: {selectedDelivery.deliveryFee} ₺ × %{Number(watchedEarningsPercentage).toFixed(2)})
                    </span>
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  Boş bırakılırsa kuryenin varsayılan kazanç oranı (%{defaultEarningsPercentage}) kullanılır
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="changeEstimatedTime">
                  Tahmini Teslimat Zamanı <span className="text-muted-foreground text-xs">(Opsiyonel)</span>
                </Label>
                <Input
                  id="changeEstimatedTime"
                  type="datetime-local"
                  {...register('estimatedDeliveryTime')}
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 pt-4">
                <Button type="submit" className="flex-1 sm:flex-initial">
                  <Truck className="h-4 w-4 mr-2" />
                  Kurye Değiştir
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setChangeCourierDialogOpen(false)
                    setSelectedDelivery(null)
                    reset()
                  }}
                  className="flex-1 sm:flex-initial"
                >
                  İptal
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* New Delivery Dialog (Admin) */}
      <Dialog 
        open={newDeliveryDialogOpen} 
        onOpenChange={(open) => {
          setNewDeliveryDialogOpen(open)
          if (!open) {
            resetAdminDelivery()
            setSelectedDistrictFee(null)
            setSelectedCustomerId(null)
            setCustomerSearchInput('')
            setCustomerSearchTerm('')
            setIsCustomerDropdownOpen(false)
          }
        }}
      >
        <DialogContent className="max-w-[95vw] sm:max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Yeni Teslimat Oluştur</DialogTitle>
            <DialogDescription>
              Yeni bir teslimat oluşturun
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitAdminDelivery(onSubmitAdminDelivery)} className="space-y-6">
            {/* Customer Selection */}
            <div className="space-y-4 border-b pb-4">
              <h3 className="font-semibold text-lg">Müşteri Seçimi</h3>
              <div className="space-y-2">
                <Label htmlFor="customerSelect">Müşteri Seçin veya Yeni Oluşturun</Label>
                <div className="relative">
                  <div className="flex gap-2">
                    <div className="flex-1 relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="customerSelect"
                        placeholder="Müşteri ara..."
                        value={customerSearchInput}
                        onChange={(e) => setCustomerSearchInput(e.target.value)}
                        onKeyPress={handleCustomerSearchKeyPress}
                        onFocus={() => setIsCustomerDropdownOpen(true)}
                        className="pl-9"
                      />
                      {selectedCustomerId && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCustomerId(null)
                            setAdminDeliveryValue('customerId', '')
                            setAdminDeliveryValue('senderName', '')
                            setAdminDeliveryValue('senderPhone', '')
                          }}
                          className="absolute right-2 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setNewCustomerDialogOpen(true)}
                    >
                      <UserPlus className="h-4 w-4 mr-2" />
                      Yeni Müşteri
                    </Button>
                  </div>
                      {isCustomerDropdownOpen && (
                    <>
                      <div 
                        className="fixed inset-0 z-40" 
                        onClick={() => setIsCustomerDropdownOpen(false)}
                      />
                      <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-y-auto">
                        {customers.length === 0 ? (
                          <div className="p-4 text-sm text-muted-foreground text-center">
                            {customerSearchTerm ? 'Müşteri bulunamadı' : 'Müşteri yükleniyor...'}
                          </div>
                        ) : (
                          <>
                            {customers.map((customer) => (
                              <button
                                key={customer.id}
                                type="button"
                                onClick={() => handleSelectCustomer(customer)}
                                className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center justify-between"
                              >
                                <div>
                                  <div className="font-medium">
                                    {customer.fullName || customer.companyName || 'İsimsiz'}
                                  </div>
                                  <div className="text-sm text-muted-foreground">
                                    {customer.user?.email || customer.email} {customer.phone && `• ${customer.phone}`}
                                  </div>
                                </div>
                                {selectedCustomerId === customer.id && (
                                  <CheckCircle className="h-4 w-4 text-primary" />
                                )}
                              </button>
                            ))}
                          </>
                        )}
                      </div>
                    </>
                  )}
                </div>
                {selectedCustomerId && (
                  <div className="p-3 bg-green-50 rounded-lg">
                    <p className="text-sm text-green-800">
                      <strong>Seçili Müşteri:</strong> {customers.find(c => c.id === selectedCustomerId)?.fullName || customers.find(c => c.id === selectedCustomerId)?.companyName}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Sender Info */}
            <div className="space-y-4 border-t pt-4">
              <h3 className="font-semibold text-lg">Gönderici Bilgileri</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="adminSenderName">Ad Soyad *</Label>
                  <Input
                    id="adminSenderName"
                    placeholder="Ad Soyad"
                    {...registerAdminDelivery('senderName')}
                  />
                  {adminDeliveryErrors.senderName && (
                    <p className="text-sm text-destructive">{adminDeliveryErrors.senderName.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="adminSenderPhone">Telefon *</Label>
                  <Input
                    id="adminSenderPhone"
                    placeholder="0555 555 55 55"
                    {...registerAdminDelivery('senderPhone')}
                  />
                  {adminDeliveryErrors.senderPhone && (
                    <p className="text-sm text-destructive">{adminDeliveryErrors.senderPhone.message}</p>
                  )}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="adminSenderAddressLine">Adres *</Label>
                <Input
                  id="adminSenderAddressLine"
                  placeholder="Adres satırı"
                  {...registerAdminDelivery('senderAddressLine')}
                />
                {adminDeliveryErrors.senderAddressLine && (
                  <p className="text-sm text-destructive">{adminDeliveryErrors.senderAddressLine.message}</p>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="adminSenderCity">Şehir</Label>
                  <Input
                    id="adminSenderCity"
                    value="İstanbul"
                    readOnly
                    className="bg-gray-100"
                    {...registerAdminDelivery('senderCity')}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="adminSenderDistrict">İlçe *</Label>
                  <select
                    id="adminSenderDistrict"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    {...registerAdminDelivery('senderDistrict')}
                    disabled={districts.length === 0}
                  >
                    <option value="">{districts.length === 0 ? 'İlçeler yükleniyor...' : 'İlçe seçin'}</option>
                    {districts.map((district) => (
                      <option key={district.id} value={district.name}>
                        {district.name}
                      </option>
                    ))}
                  </select>
                  {adminDeliveryErrors.senderDistrict && (
                    <p className="text-sm text-destructive">{adminDeliveryErrors.senderDistrict.message}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Receiver Info */}
            <div className="space-y-4 border-t pt-4">
              <h3 className="font-semibold text-lg">Alıcı Bilgileri</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="adminReceiverName">Ad Soyad *</Label>
                  <Input
                    id="adminReceiverName"
                    placeholder="Ad Soyad"
                    {...registerAdminDelivery('receiverName')}
                  />
                  {adminDeliveryErrors.receiverName && (
                    <p className="text-sm text-destructive">{adminDeliveryErrors.receiverName.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="adminReceiverPhone">Telefon *</Label>
                  <Input
                    id="adminReceiverPhone"
                    placeholder="0555 555 55 55"
                    {...registerAdminDelivery('receiverPhone')}
                  />
                  {adminDeliveryErrors.receiverPhone && (
                    <p className="text-sm text-destructive">{adminDeliveryErrors.receiverPhone.message}</p>
                  )}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="adminReceiverAddressLine">Adres *</Label>
                <Input
                  id="adminReceiverAddressLine"
                  placeholder="Adres satırı"
                  {...registerAdminDelivery('receiverAddressLine')}
                />
                {adminDeliveryErrors.receiverAddressLine && (
                  <p className="text-sm text-destructive">{adminDeliveryErrors.receiverAddressLine.message}</p>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="adminReceiverCity">Şehir</Label>
                  <Input
                    id="adminReceiverCity"
                    value="İstanbul"
                    readOnly
                    className="bg-gray-100"
                    {...registerAdminDelivery('receiverCity')}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="adminReceiverDistrict">İlçe *</Label>
                  <select
                    id="adminReceiverDistrict"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    {...registerAdminDelivery('receiverDistrict')}
                    disabled={districts.length === 0}
                  >
                    <option value="">{districts.length === 0 ? 'İlçeler yükleniyor...' : 'İlçe seçin'}</option>
                    {districts.map((district) => (
                      <option key={district.id} value={district.name}>
                        {district.name}
                      </option>
                    ))}
                  </select>
                  {adminDeliveryErrors.receiverDistrict && (
                    <p className="text-sm text-destructive">{adminDeliveryErrors.receiverDistrict.message}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Weight Selection */}
            <div className="space-y-4 border-t pt-4">
              <h3 className="font-semibold text-lg">📦 Paket Ağırlığı</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                {weightOptions.map((weightOption) => (
                  <button
                    key={weightOption.value}
                    type="button"
                    onClick={() => setAdminDeliveryValue('weight', weightOption.value as any)}
                    className={`p-3 sm:p-4 border-2 rounded-lg transition-all text-left ${
                      adminWeight === weightOption.value
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="font-semibold text-sm sm:text-base mb-1">{weightOption.label}</div>
                    {weightOption.extraFee > 0 && (
                      <div className="text-xs sm:text-sm text-green-600 font-medium">
                        +{weightOption.extraFee} ₺
                      </div>
                    )}
                    {adminWeight === weightOption.value && (
                      <div className="mt-2 text-blue-600">✓</div>
                    )}
                  </button>
                ))}
              </div>
              {adminDeliveryErrors.weight && (
                <p className="text-sm text-destructive mt-2">{adminDeliveryErrors.weight.message}</p>
              )}
            </div>

            {/* Vehicle Type */}
            <div className="space-y-4 border-t pt-4">
              <h3 className="font-semibold text-lg">🚚 Araç Tipi</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                {vehicleTypes.map((vehicle) => {
                  const isDisabled = (adminWeight === 'UP_TO_20KG' || adminWeight === 'OVER_50KG') && vehicle.value === 'MOTORCYCLE'
                  return (
                    <button
                      key={vehicle.value}
                      type="button"
                      onClick={() => !isDisabled && setAdminDeliveryValue('vehicleType', vehicle.value as any)}
                      disabled={isDisabled}
                      className={`p-3 sm:p-4 border-2 rounded-lg transition-all text-left ${
                        isDisabled
                          ? 'border-gray-200 bg-gray-100 opacity-50 cursor-not-allowed'
                          : adminVehicleType === vehicle.value
                          ? 'border-blue-600 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl sm:text-3xl">{vehicle.emoji}</span>
                        <div>
                          <div className="font-semibold text-sm sm:text-base">{vehicle.label}</div>
                          {isDisabled && (
                            <div className="text-xs sm:text-sm text-red-600 mt-1">10 KG üzeri için uygun değil</div>
                          )}
                        </div>
                        {adminVehicleType === vehicle.value && !isDisabled && (
                          <div className="ml-auto text-blue-600">✓</div>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
              {adminDeliveryErrors.vehicleType && (
                <p className="text-sm text-destructive mt-2">{adminDeliveryErrors.vehicleType.message}</p>
              )}
            </div>

            {/* Payment Method */}
            {selectedDistrictFee && (
              <div className="space-y-4 border-t pt-4">
                <h3 className="font-semibold text-lg">💰 Ödeme Yöntemi</h3>
                <div className="p-3 bg-blue-50 rounded-lg mb-3">
                  <div className="space-y-2">
                    <p className="text-sm font-semibold">
                      Temel Ücret: <span className="text-lg text-primary">{selectedDistrictFee} ₺</span>
                    </p>
                    {weightOptions.find((w) => w.value === adminWeight)?.extraFee > 0 && (
                      <p className="text-sm">
                        Ağırlık Ek Ücreti: <span className="text-green-600 font-semibold">
                          +{weightOptions.find((w) => w.value === adminWeight)?.extraFee} ₺
                        </span>
                      </p>
                    )}
                    {adminVehicleType === 'CAR' && (
                      <p className="text-sm">
                        Araç Ek Ücreti (%20): <span className="font-semibold">
                          +{Math.round((selectedDistrictFee * 0.2) * 100) / 100} ₺
                        </span>
                      </p>
                    )}
                    <p className="text-sm font-semibold pt-2 border-t">
                      Toplam Ücret: <span className="text-lg text-primary">
                        {(
                          selectedDistrictFee + 
                          (weightOptions.find((w) => w.value === adminWeight)?.extraFee || 0) +
                          (adminVehicleType === 'CAR' ? Math.round((selectedDistrictFee * 0.2) * 100) / 100 : 0)
                        ).toFixed(2)} ₺
                      </span>
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <input
                      type="radio"
                      id="adminPaymentBankOnly"
                      value="BANK_TRANSFER"
                      {...registerAdminDelivery('paymentMethod')}
                      className="h-4 w-4"
                      defaultChecked
                    />
                    <Label htmlFor="adminPaymentBankOnly" className="cursor-pointer flex items-center gap-2">
                      <Banknote className="h-4 w-4 text-blue-600" />
                      <span>Havale/EFT ile Öde ({adminWeight && adminVehicleType ? (
                        selectedDistrictFee + 
                        (weightOptions.find((w) => w.value === adminWeight)?.extraFee || 0) +
                        (adminVehicleType === 'CAR' ? Math.round((selectedDistrictFee * 0.2) * 100) / 100 : 0)
                      ).toFixed(2) : selectedDistrictFee.toFixed(2)} ₺)</span>
                    </Label>
                  </div>
                </div>
              </div>
            )}

            {/* Package Content */}
            <div className="space-y-2 border-t pt-4">
              <Label htmlFor="adminPackageContent">Gönderi İçeriği *</Label>
              <textarea
                id="adminPackageContent"
                className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                placeholder="Gönderi içeriğini detaylı olarak açıklayın (en az 10 karakter)..."
                {...registerAdminDelivery('packageContent')}
              />
              {adminDeliveryErrors.packageContent && (
                <p className="text-sm text-destructive">{adminDeliveryErrors.packageContent.message}</p>
              )}
            </div>

            {/* Description */}
            <div className="space-y-2 border-t pt-4">
              <Label htmlFor="adminDescription">Açıklama / Not</Label>
              <textarea
                id="adminDescription"
                className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                placeholder="Teslimat hakkında notlar..."
                {...registerAdminDelivery('description')}
              />
            </div>

            <div className="flex gap-4 pt-4">
              <Button 
                type="submit" 
                disabled={isCreatingDelivery || !selectedDistrictFee}
                className="flex-1"
              >
                {isCreatingDelivery ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Oluşturuluyor...
                  </>
                ) : (
                  'Teslimat Oluştur'
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setNewDeliveryDialogOpen(false)
                  resetAdminDelivery()
                  setSelectedDistrictFee(null)
                }}
              >
                İptal
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* New Customer Dialog */}
      <Dialog open={newCustomerDialogOpen} onOpenChange={setNewCustomerDialogOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Yeni Müşteri Oluştur</DialogTitle>
            <DialogDescription>
              Yeni bir müşteri kaydı oluşturun
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitNewCustomer(handleCreateNewCustomer)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="newCustomerEmail">E-posta *</Label>
              <Input
                id="newCustomerEmail"
                type="email"
                placeholder="ornek@email.com"
                {...registerNewCustomer('email')}
              />
              {newCustomerErrors.email && (
                <p className="text-sm text-destructive">{newCustomerErrors.email.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="newCustomerPassword">Şifre *</Label>
              <Input
                id="newCustomerPassword"
                type="password"
                placeholder="••••••"
                {...registerNewCustomer('password')}
              />
              {newCustomerErrors.password && (
                <p className="text-sm text-destructive">{newCustomerErrors.password.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="newCustomerType">Müşteri Türü *</Label>
              <select
                id="newCustomerType"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                {...registerNewCustomer('type')}
              >
                <option value="INDIVIDUAL">Bireysel</option>
                <option value="CORPORATE">Kurumsal</option>
              </select>
            </div>
            {newCustomerType === 'INDIVIDUAL' ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="newCustomerFullName">Ad Soyad *</Label>
                  <Input
                    id="newCustomerFullName"
                    placeholder="Ad Soyad"
                    {...registerNewCustomer('fullName')}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="newCustomerPhone">Telefon *</Label>
                  <Input
                    id="newCustomerPhone"
                    placeholder="0555 555 55 55"
                    {...registerNewCustomer('phone')}
                  />
                </div>
              </>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="newCustomerCompanyName">Firma Ünvanı *</Label>
                <Input
                  id="newCustomerCompanyName"
                  placeholder="Firma Ünvanı"
                  {...registerNewCustomer('companyName')}
                />
              </div>
            )}
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="newCustomerCreditEnabled"
                {...registerNewCustomer('creditEnabled')}
                className="rounded border-gray-300"
              />
              <Label htmlFor="newCustomerCreditEnabled" className="cursor-pointer">
                Kredi sistemi aktif
              </Label>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 pt-4">
              <Button type="submit" className="flex-1 sm:flex-initial" disabled={isCreatingCustomer}>
                {isCreatingCustomer ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Oluşturuluyor...
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4 mr-2" />
                    Oluştur
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setNewCustomerDialogOpen(false)
                  resetNewCustomer()
                }}
                className="flex-1 sm:flex-initial"
              >
                İptal
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Cancel Delivery Dialog */}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Teslimatı İptal Et</DialogTitle>
            <DialogDescription>
              Bu teslimatı iptal etmek istediğinize emin misiniz? İptal nedeni belirtmeniz gerekmektedir.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitCancel(onSubmitCancel)} className="space-y-4">
            {selectedDelivery && (
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm font-semibold mb-1">
                  Teslimat #{selectedDelivery.id.slice(0, 8)}
                </p>
                <p className="text-sm text-muted-foreground">
                  Gönderici: {selectedDelivery.senderName} → Alıcı: {selectedDelivery.receiverName}
                </p>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="cancellationReason">İptal Nedeni *</Label>
              <Textarea
                id="cancellationReason"
                placeholder="İptal nedenini detaylı olarak açıklayın (en az 30 karakter)..."
                rows={4}
                {...registerCancel('cancellationReason')}
              />
              {cancelErrors.cancellationReason && (
                <p className="text-sm text-destructive">{cancelErrors.cancellationReason.message}</p>
              )}
              <p className="text-xs text-muted-foreground">
                Minimum 30 karakter gereklidir
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 pt-4">
              <Button 
                type="submit" 
                variant="destructive" 
                className="flex-1 sm:flex-initial"
                disabled={isCancelling}
              >
                {isCancelling ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    İptal Ediliyor...
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4 mr-2" />
                    İptal Et
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setCancelDialogOpen(false)
                  setSelectedDelivery(null)
                  resetCancel()
                }}
                className="flex-1 sm:flex-initial"
                disabled={isCancelling}
              >
                Vazgeç
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
