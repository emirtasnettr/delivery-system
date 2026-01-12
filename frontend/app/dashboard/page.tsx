'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Package, Users, Truck, MapPin, Banknote, TrendingUp, ArrowRight, Mail, Phone, AlertTriangle, CreditCard, Plus, ChevronDown, ChevronUp, FileText } from 'lucide-react'
import api from '@/lib/api'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { useToast } from '@/hooks/use-toast'
import { useRouter } from 'next/navigation'

const deliverySchema = z.object({
  senderAddressId: z.string().optional(),
  senderAddressLine: z.string().optional(),
  senderDistrict: z.string().optional(),
  senderPhone: z.string().optional(),
  senderName: z.string().optional(),
  senderCity: z.string().optional(),
  receiverAddressLine: z.string().min(1, 'Alıcı adresi gereklidir'),
  receiverDistrict: z.string().min(1, 'Alıcı ilçe gereklidir'),
  receiverPhone: z.string().min(1, 'Alıcı telefon gereklidir'),
  receiverName: z.string().min(1, 'Alıcı adı gereklidir'),
  receiverCity: z.string().optional(),
  description: z.string().optional(),
  paymentMethod: z.enum(['CREDIT', 'BANK_TRANSFER', 'CURRENT_ACCOUNT']).optional(),
}).refine((data) => {
  if (!data.senderAddressId) {
    return data.senderAddressLine && data.senderDistrict && data.senderPhone && data.senderName;
  }
  return true;
}, {
  message: 'Gönderici bilgileri gereklidir',
  path: ['senderName'],
})

export default function DashboardPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [userRole, setUserRole] = useState<string>('')
  const [stats, setStats] = useState<any>({})
  const [assignedDeliveries, setAssignedDeliveries] = useState<any[]>([])
  const [recentDeliveries, setRecentDeliveries] = useState<any[]>([])
  const [recentCustomers, setRecentCustomers] = useState<any[]>([])
  const [recentCouriers, setRecentCouriers] = useState<any[]>([])
  const [urgentCount, setUrgentCount] = useState<number>(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isQuickDeliveryOpen, setIsQuickDeliveryOpen] = useState(true)
  const [districts, setDistricts] = useState<any[]>([])
  const [addresses, setAddresses] = useState<any[]>([])
  const [customer, setCustomer] = useState<any>(null)
  const [selectedDistrictFee, setSelectedDistrictFee] = useState<number | null>(null)
  const [useSavedSenderAddress, setUseSavedSenderAddress] = useState(false)
  
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<z.infer<typeof deliverySchema>>({
    resolver: zodResolver(deliverySchema),
  })

  const receiverDistrict = watch('receiverDistrict')
  const senderDistrict = watch('senderDistrict')
  const paymentMethod = watch('paymentMethod')
  const senderAddressId = watch('senderAddressId')

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    try {
      setIsLoading(true)
      
      // Get user role with timeout
      const userRes = await Promise.race([
        api.get('/auth/me'),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('İstek zaman aşımına uğradı')), 10000)
        )
      ]) as any
      
      const role = userRes.data.user?.role || userRes.data.role || ''
      setUserRole(role)

      if (role === 'COURIER') {
        // Get earnings summary (automatically gets courier from token)
        const earningsRes = await api.get('/earnings/summary')
        const earnings = earningsRes.data
        
        // Get deliveries
        const deliveriesRes = await api.get('/deliveries')
        const allDeliveries = deliveriesRes.data
        const deliveredDeliveries = allDeliveries.filter((d: any) => d.status === 'DELIVERED')
        
        // Get assigned deliveries (not delivered or cancelled)
        const assigned = allDeliveries.filter((d: any) => 
          d.status !== 'DELIVERED' && d.status !== 'CANCELLED'
        )
        setAssignedDeliveries(assigned)
        
        setStats({
          totalDeliveries: deliveredDeliveries.length,
          totalEarnings: earnings.total || 0,
          averageEarnings: earnings.totalJobs > 0 
            ? (earnings.total / earnings.totalJobs).toFixed(2) 
            : 0,
          paidEarnings: earnings.paid || 0,
          unpaidEarnings: earnings.unpaid || 0,
        })
      } else if (role === 'ADMIN') {
        // Load admin stats with timeout
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('İstek zaman aşımına uğradı')), 15000)
        )
        
        const [deliveriesRes, couriersRes, customersRes, districtsRes, urgentRes] = await Promise.race([
          Promise.all([
            api.get('/deliveries'),
            api.get('/couriers'),
            api.get('/customers?page=1&limit=200'),
            api.get('/districts?activeOnly=true'),
            api.get('/deliveries/urgent').catch(() => ({ data: [] })),
          ]),
          timeoutPromise
        ]) as any[]
        
        const customers = customersRes.data.data || customersRes.data || []
        
        // Get recent items (first 5)
        setRecentDeliveries(deliveriesRes.data.slice(0, 5))
        setRecentCustomers(customers.slice(0, 5))
        setRecentCouriers(couriersRes.data.slice(0, 5))
        
        // Set urgent count
        setUrgentCount(urgentRes.data?.length || 0)
        
        setStats({
          totalDeliveries: deliveriesRes.data.length,
          activeCouriers: couriersRes.data.filter((c: any) => c.isActive).length,
          totalCustomers: customers.length,
          activeDistricts: districtsRes.data.length,
        })
      } else if (role === 'CUSTOMER') {
        // Load customer stats
        const deliveriesRes = await api.get('/deliveries')
        const customerRes = await api.get('/customers/me')
        
        setStats({
          totalDeliveries: deliveriesRes.data.length,
          pendingDeliveries: deliveriesRes.data.filter((d: any) => 
            ['PLANNED', 'ASSIGNED_TO_COURIER', 'GOING_TO_SENDER', 'GOING_TO_RECEIVER'].includes(d.status)
          ).length,
          creditBalance: customerRes.data.creditBalance || 0,
          creditSpent: customerRes.data.creditSpent || 0,
          creditEnabled: customerRes.data.creditEnabled || false,
        })

        // Load districts and addresses for quick delivery form
        loadDistricts()
        loadAddresses()
        setCustomer(customerRes.data)
      }
    } catch (error: any) {
      console.error('Error loading dashboard data:', error)
      const errorMessage = error.message || error.response?.data?.message || 'Dashboard verileri yüklenirken bir hata oluştu'
      toast({
        title: 'Hata',
        description: errorMessage,
        variant: 'destructive',
      })
      // Set empty stats to prevent infinite loading
      setStats({})
    } finally {
      setIsLoading(false)
    }
  }

  const loadDistricts = async () => {
    try {
      const response = await api.get('/districts?activeOnly=true')
      setDistricts(response.data)
    } catch (error) {
      console.error('Error loading districts:', error)
    }
  }

  const loadAddresses = async () => {
    try {
      const response = await api.get('/addresses')
      setAddresses(response.data)
    } catch (error) {
      console.error('Error loading addresses:', error)
    }
  }

  useEffect(() => {
    const loadDistrictPrice = async () => {
      if (senderDistrict && receiverDistrict && senderDistrict !== receiverDistrict) {
        try {
          const response = await api.get(`/districts/prices/${senderDistrict}/${receiverDistrict}`)
          if (response.data && response.data.price) {
            const price = Number(response.data.price)
            setSelectedDistrictFee(price)
            // Set default payment method if customer has enough credit
            if (customer?.creditEnabled && customer?.creditBalance) {
              if (Number(customer.creditBalance) >= price) {
                setValue('paymentMethod', 'CREDIT')
              } else {
                setValue('paymentMethod', 'BANK_TRANSFER')
              }
            } else {
              setValue('paymentMethod', 'BANK_TRANSFER')
            }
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
  }, [senderDistrict, receiverDistrict, customer, setValue])

  useEffect(() => {
    if (senderAddressId && addresses.length > 0) {
      const selectedAddress = addresses.find(a => a.id === senderAddressId)
      if (selectedAddress) {
        setValue('senderAddressId', senderAddressId)
        setValue('senderAddressLine', selectedAddress.addressLine)
        setValue('senderDistrict', selectedAddress.district)
        setValue('senderCity', selectedAddress.city)
        setUseSavedSenderAddress(true)
      }
    }
  }, [senderAddressId, addresses, setValue])

  const handleSenderAddressChange = (addressId: string) => {
    if (addressId) {
      const address = addresses.find(a => a.id === addressId)
      if (address) {
        setValue('senderAddressId', addressId)
        setValue('senderAddressLine', address.addressLine)
        setValue('senderDistrict', address.district)
        setValue('senderCity', address.city)
        setUseSavedSenderAddress(true)
      }
    } else {
      setValue('senderAddressId', '')
      setUseSavedSenderAddress(false)
    }
  }

  const onSubmitQuickDelivery = async (data: z.infer<typeof deliverySchema>) => {
    try {
      const submitData: any = {
        ...data,
        senderAddressId: data.senderAddressId || undefined,
      }

      if (data.senderAddressId) {
        delete submitData.senderAddressLine
        delete submitData.senderDistrict
        delete submitData.senderCity
        delete submitData.senderPhone
        delete submitData.senderName
      }

      if (!submitData.paymentMethod) {
        if (customer?.creditEnabled && customer?.creditBalance && selectedDistrictFee) {
          if (Number(customer.creditBalance) >= selectedDistrictFee) {
            submitData.paymentMethod = 'CREDIT'
          } else {
            submitData.paymentMethod = 'BANK_TRANSFER'
          }
        } else {
          submitData.paymentMethod = 'BANK_TRANSFER'
        }
      }

      await api.post('/deliveries', submitData)
      toast({
        title: 'Başarılı',
        description: 'Teslimat talebi oluşturuldu',
      })
      reset()
      setIsQuickDeliveryOpen(false)
      loadDashboardData()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Teslimat talebi oluşturulurken bir hata oluştu',
        variant: 'destructive',
      })
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Yükleniyor...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold">Dashboard</h1>
        <p className="text-sm md:text-base text-muted-foreground mt-1">
          {userRole === 'ADMIN' && 'Hoş geldiniz! Sistem genel bakışı'}
          {userRole === 'CUSTOMER' && 'Hoş geldiniz! Teslimatlarınızın özeti'}
          {userRole === 'COURIER' && 'Hoş geldiniz! Kazanç ve teslimat özetiniz'}
        </p>
      </div>

      {userRole === 'COURIER' && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Toplam Teslimat
              </CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalDeliveries || 0}</div>
              <p className="text-xs text-muted-foreground">
                Tamamlanan teslimatlar
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Toplam Kazanç
              </CardTitle>
              <Banknote className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{Number(stats.totalEarnings || 0).toFixed(2)} ₺</div>
              <p className="text-xs text-muted-foreground">
                Tüm zamanlar
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Ortalama Kazanç
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{Number(stats.averageEarnings || 0).toFixed(2)} ₺</div>
              <p className="text-xs text-muted-foreground">
                Teslimat başına
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Ödenmemiş
              </CardTitle>
              <Banknote className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{Number(stats.unpaidEarnings || 0).toFixed(2)} ₺</div>
              <p className="text-xs text-muted-foreground">
                Bekleyen ödemeler
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {userRole === 'ADMIN' && (
        <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-5">
          <Link href="/dashboard/deliveries/urgent" className="sm:col-span-1">
            <Card className="transition-all hover:shadow-lg cursor-pointer border-red-500 bg-red-50/50 hover:bg-red-50">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-red-800">
                  🚨 Acil Durum
                </CardTitle>
                <AlertTriangle className="h-4 w-4 text-red-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">
                  {urgentCount || 0}
                </div>
                <p className="text-xs text-red-700">
                  {urgentCount > 0 
                    ? '30 dk+ atanmamış sipariş' 
                    : 'Acil durum yok'}
                </p>
              </CardContent>
            </Card>
          </Link>

          <Card className="border-blue-500 bg-blue-50/50">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-blue-800">
                📦 Toplam Teslimat
              </CardTitle>
              <Package className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-900">{stats.totalDeliveries || 0}</div>
              <p className="text-xs text-blue-700">
                Tüm teslimatlar
              </p>
            </CardContent>
          </Card>

          <Card className="border-green-500 bg-green-50/50">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-green-800">
                🚚 Aktif Kuryeler
              </CardTitle>
              <Truck className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-900">{stats.activeCouriers || 0}</div>
              <p className="text-xs text-green-700">
                Çalışan kuryeler
              </p>
            </CardContent>
          </Card>

          <Card className="border-purple-500 bg-purple-50/50">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-purple-800">
                👥 Müşteriler
              </CardTitle>
              <Users className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-900">{stats.totalCustomers || 0}</div>
              <p className="text-xs text-purple-700">
                Kayıtlı müşteriler
              </p>
            </CardContent>
          </Card>

          <Card className="border-orange-500 bg-orange-50/50">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-orange-800">
                📍 İlçeler
              </CardTitle>
              <MapPin className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-900">{stats.activeDistricts || 0}</div>
              <p className="text-xs text-orange-700">
                Aktif ilçeler
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Recent Items for Admin */}
      {userRole === 'ADMIN' && (
        <div className="grid gap-4 grid-cols-1 md:grid-cols-3">
          {/* Son 5 Sipariş */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg sm:text-xl">📦 Son 5 Sipariş</CardTitle>
                <CardDescription className="text-xs sm:text-sm mt-1">
                  En son oluşturulan teslimat talepleri
                </CardDescription>
              </div>
              <Link href="/dashboard/deliveries">
                <Button variant="outline" size="sm" className="hidden sm:flex">
                  Tümünü Gör
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {recentDeliveries.length === 0 ? (
                <div className="text-center py-8">
                  <Package className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Henüz sipariş yok</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentDeliveries.map((delivery: any) => (
                    <div
                      key={delivery.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <Link
                            href={`/dashboard/deliveries/${delivery.id}`}
                            className="font-semibold text-sm sm:text-base text-primary hover:underline"
                          >
                            #{delivery.id.slice(0, 8)}
                          </Link>
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-medium ${
                              delivery.status === 'DELIVERED'
                                ? 'bg-green-100 text-green-800'
                                : delivery.status === 'CANCELLED'
                                ? 'bg-red-100 text-red-800'
                                : delivery.status === 'ASSIGNED_TO_COURIER'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-yellow-100 text-yellow-800'
                            }`}
                          >
                            {delivery.status === 'PLANNED' && 'Planlandı'}
                            {delivery.status === 'ASSIGNED_TO_COURIER' && 'Atandı'}
                            {delivery.status === 'GOING_TO_SENDER' && 'Göndericiye Gidiyor'}
                            {delivery.status === 'GOING_TO_RECEIVER' && 'Alıcıya Gidiyor'}
                            {delivery.status === 'DELIVERED' && 'Teslim Edildi'}
                            {delivery.status === 'CANCELLED' && 'İptal Edildi'}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-muted-foreground break-words">
                          <strong>Müşteri:</strong> {delivery.customer?.fullName || delivery.customer?.companyName || '-'}
                        </p>
                        <p className="text-xs sm:text-sm text-muted-foreground break-words">
                          <strong>Alıcı:</strong> {delivery.receiverName} - {delivery.receiverDistrict}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(delivery.createdAt).toLocaleDateString('tr-TR', {
                            day: '2-digit',
                            month: 'long',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-semibold">{delivery.deliveryFee} ₺</span>
                        <Link href={`/dashboard/deliveries/${delivery.id}`}>
                          <Button variant="outline" size="sm" className="hidden sm:flex">
                            Detay
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                  {recentDeliveries.length === 5 && (
                    <div className="text-center pt-2">
                      <Link href="/dashboard/deliveries">
                        <Button variant="ghost" size="sm" className="w-full sm:w-auto">
                          Tüm Siparişleri Gör
                          <ArrowRight className="h-4 w-4 ml-2" />
                        </Button>
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Son 5 Müşteri */}
          <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg sm:text-xl">👥 Son 5 Müşteri</CardTitle>
                  <CardDescription className="text-xs sm:text-sm mt-1">
                    En son kayıt olan müşteriler
                  </CardDescription>
                </div>
                <Link href="/dashboard/customers">
                  <Button variant="outline" size="sm" className="hidden sm:flex">
                    Tümünü Gör
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                {recentCustomers.length === 0 ? (
                  <div className="text-center py-8">
                    <Users className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">Henüz müşteri yok</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {recentCustomers.map((customer: any) => (
                      <div
                        key={customer.id}
                        className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold text-sm shrink-0">
                          {(customer.fullName || customer.companyName || 'MU')
                            .substring(0, 2)
                            .toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <Link
                            href={`/dashboard/customers`}
                            className="font-semibold text-sm sm:text-base text-primary hover:underline block truncate"
                          >
                            {customer.fullName || customer.companyName || 'Müşteri'}
                          </Link>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Mail className="h-3 w-3" />
                              <span className="truncate max-w-[150px]">{customer.user.email}</span>
                            </div>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            {new Date(customer.createdAt).toLocaleDateString('tr-TR', {
                              day: '2-digit',
                              month: 'long',
                              year: 'numeric',
                            })}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-1 rounded text-xs font-medium shrink-0 ${
                            customer.isActive
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {customer.isActive ? 'Aktif' : 'Pasif'}
                        </span>
                      </div>
                    ))}
                    {recentCustomers.length === 5 && (
                      <div className="text-center pt-2">
                        <Link href="/dashboard/customers">
                          <Button variant="ghost" size="sm" className="w-full sm:w-auto">
                            Tüm Müşterileri Gör
                            <ArrowRight className="h-4 w-4 ml-2" />
                          </Button>
                        </Link>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Son 5 Kurye */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg sm:text-xl">🚚 Son 5 Kurye</CardTitle>
                  <CardDescription className="text-xs sm:text-sm mt-1">
                    En son kayıt olan kuryeler
                  </CardDescription>
                </div>
                <Link href="/dashboard/couriers">
                  <Button variant="outline" size="sm" className="hidden sm:flex">
                    Tümünü Gör
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                {recentCouriers.length === 0 ? (
                  <div className="text-center py-8">
                    <Truck className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">Henüz kurye yok</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {recentCouriers.map((courier: any) => (
                      <div
                        key={courier.id}
                        className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-green-500 to-teal-600 flex items-center justify-center text-white font-semibold text-sm shrink-0">
                          {(courier.fullName || 'KU')
                            .split(' ')
                            .map((n: string) => n[0])
                            .join('')
                            .substring(0, 2)
                            .toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <Link
                            href={`/dashboard/couriers`}
                            className="font-semibold text-sm sm:text-base text-primary hover:underline block truncate"
                          >
                            {courier.fullName || 'Kurye'}
                          </Link>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            {courier.phone && (
                              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                <Phone className="h-3 w-3" />
                                <span>{courier.phone}</span>
                              </div>
                            )}
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Mail className="h-3 w-3" />
                              <span className="truncate max-w-[150px]">{courier.user.email}</span>
                            </div>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            {new Date(courier.createdAt).toLocaleDateString('tr-TR', {
                              day: '2-digit',
                              month: 'long',
                              year: 'numeric',
                            })}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-1 rounded text-xs font-medium shrink-0 ${
                            courier.isActive
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {courier.isActive ? 'Aktif' : 'Pasif'}
                        </span>
                      </div>
                    ))}
                    {recentCouriers.length === 5 && (
                      <div className="text-center pt-2">
                        <Link href="/dashboard/couriers">
                          <Button variant="ghost" size="sm" className="w-full sm:w-auto">
                            Tüm Kuryeleri Gör
                            <ArrowRight className="h-4 w-4 ml-2" />
                          </Button>
                        </Link>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
        </div>
      )}

      {userRole === 'CUSTOMER' && (
        <div className={`grid gap-3 sm:gap-4 grid-cols-1 ${
          stats.creditEnabled === true 
            ? (Number(stats.creditSpent || 0) > 0 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2 lg:grid-cols-3')
            : 'sm:grid-cols-2 lg:grid-cols-3'
        }`}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Toplam Teslimat
              </CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalDeliveries || 0}</div>
              <p className="text-xs text-muted-foreground">
                Tüm teslimatlarınız
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Bekleyen Teslimatlar
              </CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.pendingDeliveries || 0}</div>
              <p className="text-xs text-muted-foreground">
                Devam eden teslimatlar
              </p>
            </CardContent>
          </Card>

          {/* Kredi bilgileri sadece creditEnabled true ise gösterilir */}
          {stats.creditEnabled === true && (
            <>
              <Card className="border-green-200 bg-green-50/50">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    💳 Mevcut Kredi
                  </CardTitle>
                  <Banknote className="h-4 w-4 text-green-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl sm:text-3xl font-bold text-green-600">
                    {Number(stats.creditBalance || 0).toFixed(2)} ₺
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Kullanılabilir kredi bakiyeniz
                  </p>
                  {Number(stats.creditBalance || 0) > 0 && (
                    <p className="text-xs text-green-600 mt-1 font-semibold">
                      ✅ Teslimatlarınızda kullanabilirsiniz
                    </p>
                  )}
                  {Number(stats.creditBalance || 0) === 0 && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Kredi paketi satın alarak bakiyenizi artırabilirsiniz
                    </p>
                  )}
                </CardContent>
              </Card>
              {Number(stats.creditSpent || 0) > 0 && (
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                      📊 Harcanan Kredi
                    </CardTitle>
                    <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {Number(stats.creditSpent || 0).toFixed(2)} ₺
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Toplam harcama
                    </p>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      )}

      {/* Quick Delivery Form for Customer */}
      {userRole === 'CUSTOMER' && (
        <Card className="border-blue-200 bg-blue-50/30">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg sm:text-xl flex items-center gap-2">
                  <Plus className="h-5 w-5" />
                  Hızlı Teslimat Oluştur
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm mt-1">
                  Yeni bir teslimat talebi oluşturun
                </CardDescription>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsQuickDeliveryOpen(!isQuickDeliveryOpen)}
              >
                {isQuickDeliveryOpen ? (
                  <>
                    <ChevronUp className="h-4 w-4 mr-2" />
                    Gizle
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-4 w-4 mr-2" />
                    Aç
                  </>
                )}
              </Button>
            </div>
          </CardHeader>
          {isQuickDeliveryOpen && (
            <CardContent>
              <form onSubmit={handleSubmit(onSubmitQuickDelivery)} className="space-y-4">
                {/* Sender Address Selection */}
                <div className="space-y-3">
                  <Label>Gönderici Adresi</Label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Button
                      type="button"
                      variant={!useSavedSenderAddress ? "default" : "outline"}
                      onClick={() => {
                        setUseSavedSenderAddress(false)
                        setValue('senderAddressId', '')
                      }}
                      size="sm"
                      className="w-full sm:w-auto"
                    >
                      Yeni Adres
                    </Button>
                    {addresses.length > 0 && (
                      <Button
                        type="button"
                        variant={useSavedSenderAddress ? "default" : "outline"}
                        onClick={() => setUseSavedSenderAddress(true)}
                        size="sm"
                        className="w-full sm:w-auto"
                      >
                        Kayıtlı Adreslerden Seç
                      </Button>
                    )}
                  </div>

                  {useSavedSenderAddress && addresses.length > 0 ? (
                    <div className="space-y-2">
                      <select
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        {...register('senderAddressId')}
                        onChange={(e) => handleSenderAddressChange(e.target.value)}
                      >
                        <option value="">Adres seçin</option>
                        {addresses.map((address) => (
                          <option key={address.id} value={address.id}>
                            {address.title} - {address.addressLine}, {address.district}
                          </option>
                        ))}
                      </select>
                      <Link href="/dashboard/addresses" className="text-xs text-primary hover:underline">
                        + Yeni adres ekle
                      </Link>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label htmlFor="quickSenderName" className="text-xs sm:text-sm">Ad Soyad *</Label>
                        <Input
                          id="quickSenderName"
                          placeholder="Ad Soyad"
                          className="text-xs sm:text-sm"
                          {...register('senderName')}
                        />
                        {errors.senderName && (
                          <p className="text-xs text-destructive">{errors.senderName.message}</p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="quickSenderPhone" className="text-xs sm:text-sm">Telefon *</Label>
                        <Input
                          id="quickSenderPhone"
                          placeholder="0555 555 55 55"
                          className="text-xs sm:text-sm"
                          {...register('senderPhone')}
                        />
                        {errors.senderPhone && (
                          <p className="text-xs text-destructive">{errors.senderPhone.message}</p>
                        )}
                      </div>
                      <div className="space-y-2 sm:col-span-2">
                        <Label htmlFor="quickSenderAddressLine" className="text-xs sm:text-sm">Adres *</Label>
                        <Input
                          id="quickSenderAddressLine"
                          placeholder="Adres satırı"
                          className="text-xs sm:text-sm"
                          {...register('senderAddressLine')}
                        />
                        {errors.senderAddressLine && (
                          <p className="text-xs text-destructive">{errors.senderAddressLine.message}</p>
                        )}
                      </div>
                      <div className="space-y-2 sm:col-span-2">
                        <Label htmlFor="quickSenderDistrict" className="text-xs sm:text-sm">İlçe *</Label>
                        <select
                          id="quickSenderDistrict"
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-xs sm:text-sm"
                          {...register('senderDistrict')}
                        >
                          <option value="">İlçe seçin</option>
                          {districts.map((district) => (
                            <option key={district.id} value={district.name}>
                              {district.name}
                            </option>
                          ))}
                        </select>
                        {errors.senderDistrict && (
                          <p className="text-xs text-destructive">{errors.senderDistrict.message}</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Receiver Info */}
                <div className="pt-3 border-t">
                  <Label className="text-sm font-semibold mb-3 block">Alıcı Bilgileri</Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="quickReceiverName" className="text-xs sm:text-sm">Ad Soyad *</Label>
                      <Input
                        id="quickReceiverName"
                        placeholder="Ad Soyad"
                        className="text-xs sm:text-sm"
                        {...register('receiverName')}
                      />
                      {errors.receiverName && (
                        <p className="text-xs text-destructive">{errors.receiverName.message}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="quickReceiverPhone" className="text-xs sm:text-sm">Telefon *</Label>
                      <Input
                        id="quickReceiverPhone"
                        placeholder="0555 555 55 55"
                        className="text-xs sm:text-sm"
                        {...register('receiverPhone')}
                      />
                      {errors.receiverPhone && (
                        <p className="text-xs text-destructive">{errors.receiverPhone.message}</p>
                      )}
                    </div>
                    <div className="space-y-2 sm:col-span-2">
                      <Label htmlFor="quickReceiverAddressLine" className="text-xs sm:text-sm">Adres *</Label>
                      <Input
                        id="quickReceiverAddressLine"
                        placeholder="Adres satırı"
                        className="text-xs sm:text-sm"
                        {...register('receiverAddressLine')}
                      />
                      {errors.receiverAddressLine && (
                        <p className="text-xs text-destructive">{errors.receiverAddressLine.message}</p>
                      )}
                    </div>
                    <div className="space-y-2 sm:col-span-2">
                      <Label htmlFor="quickReceiverDistrict" className="text-xs sm:text-sm">İlçe *</Label>
                      <select
                        id="quickReceiverDistrict"
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-xs sm:text-sm"
                        {...register('receiverDistrict')}
                      >
                        <option value="">İlçe seçin</option>
                        {districts.map((district) => (
                          <option key={district.id} value={district.name}>
                            {district.name}
                          </option>
                        ))}
                      </select>
                      {errors.receiverDistrict && (
                        <p className="text-xs text-destructive">{errors.receiverDistrict.message}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Payment Method */}
                {selectedDistrictFee && (
                  <div className="pt-3 border-t">
                    <Label className="text-sm font-semibold mb-2 block">💰 Ödeme Yöntemi</Label>
                    <div className="p-3 bg-blue-50 rounded-lg mb-3">
                      <p className="text-xs sm:text-sm font-semibold">
                        Teslimat Ücreti: <span className="text-base sm:text-lg text-primary">{selectedDistrictFee} ₺</span>
                      </p>
                      {customer?.creditEnabled && customer?.creditBalance && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Mevcut Kredi: <span className="font-semibold">{Number(customer.creditBalance).toFixed(2)} ₺</span>
                        </p>
                      )}
                    </div>
                    
                    {customer?.creditEnabled && customer?.creditBalance && Number(customer.creditBalance) >= selectedDistrictFee ? (
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <input
                            type="radio"
                            id="quickPaymentCredit"
                            value="CREDIT"
                            {...register('paymentMethod')}
                            className="h-4 w-4"
                            defaultChecked
                          />
                          <Label htmlFor="quickPaymentCredit" className="cursor-pointer flex items-center gap-2 text-xs sm:text-sm">
                            <CreditCard className="h-4 w-4 text-green-600" />
                            <span>Kredi ile Öde ({selectedDistrictFee} ₺)</span>
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <input
                            type="radio"
                            id="quickPaymentBank"
                            value="BANK_TRANSFER"
                            {...register('paymentMethod')}
                            className="h-4 w-4"
                          />
                          <Label htmlFor="quickPaymentBank" className="cursor-pointer flex items-center gap-2 text-xs sm:text-sm">
                            <Banknote className="h-4 w-4 text-blue-600" />
                            <span>Havale/EFT ile Öde ({selectedDistrictFee} ₺)</span>
                          </Label>
                        </div>
                        {customer?.currentAccountEnabled && (
                          <div className="flex items-center space-x-2">
                            <input
                              type="radio"
                              id="quickPaymentCurrentAccount"
                              value="CURRENT_ACCOUNT"
                              {...register('paymentMethod')}
                              className="h-4 w-4"
                            />
                            <Label htmlFor="quickPaymentCurrentAccount" className="cursor-pointer flex items-center gap-2 text-xs sm:text-sm">
                              <FileText className="h-4 w-4 text-purple-600" />
                              <span>Cari ile Öde ({selectedDistrictFee} ₺)</span>
                            </Label>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <input
                            type="radio"
                            id="quickPaymentBank"
                            value="BANK_TRANSFER"
                            {...register('paymentMethod')}
                            className="h-4 w-4"
                            defaultChecked
                          />
                          <Label htmlFor="quickPaymentBank" className="cursor-pointer flex items-center gap-2 text-xs sm:text-sm">
                            <Banknote className="h-4 w-4 text-blue-600" />
                            <span>Havale/EFT ile Öde ({selectedDistrictFee} ₺)</span>
                          </Label>
                        </div>
                        {customer?.currentAccountEnabled && (
                          <div className="flex items-center space-x-2">
                            <input
                              type="radio"
                              id="quickPaymentCurrentAccount"
                              value="CURRENT_ACCOUNT"
                              {...register('paymentMethod')}
                              className="h-4 w-4"
                            />
                            <Label htmlFor="quickPaymentCurrentAccount" className="cursor-pointer flex items-center gap-2 text-xs sm:text-sm">
                              <FileText className="h-4 w-4 text-purple-600" />
                              <span>Cari ile Öde ({selectedDistrictFee} ₺)</span>
                            </Label>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Description */}
                <div className="pt-3 border-t">
                  <Label htmlFor="quickDescription" className="text-xs sm:text-sm">Açıklama / Not</Label>
                  <textarea
                    id="quickDescription"
                    className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-xs sm:text-sm mt-2"
                    placeholder="Teslimat hakkında notlar..."
                    {...register('description')}
                  />
                </div>

                <div className="pt-2">
                  <Button 
                    type="submit" 
                    disabled={!selectedDistrictFee}
                    className="w-full sm:w-auto"
                    size="sm"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Teslimat Talebi Oluştur
                  </Button>
                </div>
              </form>
            </CardContent>
          )}
        </Card>
      )}

      {/* Assigned Deliveries for Courier */}
      {userRole === 'COURIER' && assignedDeliveries.length > 0 && (
        <div className="space-y-3 sm:space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-0">
            <h2 className="text-xl sm:text-2xl font-bold">📦 Atanmış Teslimatlarım</h2>
            <Link href="/dashboard/deliveries">
              <Button variant="outline" size="sm" className="w-full sm:w-auto">Tümünü Gör</Button>
            </Link>
          </div>
          <div className="grid gap-3 sm:gap-4">
            {assignedDeliveries.slice(0, 5).map((delivery: any) => (
              <Card 
                key={delivery.id}
                className={delivery.status === 'DELIVERED' ? 'border-green-300 bg-green-50/30' : ''}
              >
                <CardContent className="pt-4 sm:pt-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-0">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold">
                          Teslimat #{delivery.id.slice(0, 8)}
                        </h3>
                        <span
                          className={`px-2 py-1 rounded text-xs font-medium ${
                            delivery.status === 'DELIVERED'
                              ? 'bg-green-100 text-green-800 border-green-300'
                              : delivery.status === 'ASSIGNED_TO_COURIER'
                              ? 'bg-blue-100 text-blue-800'
                              : delivery.status === 'GOING_TO_SENDER'
                              ? 'bg-yellow-100 text-yellow-800'
                              : delivery.status === 'GOING_TO_RECEIVER'
                              ? 'bg-orange-100 text-orange-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {delivery.status === 'ASSIGNED_TO_COURIER' && 'Atandı'}
                          {delivery.status === 'GOING_TO_SENDER' && 'Göndericiye Gidiyor'}
                          {delivery.status === 'GOING_TO_RECEIVER' && 'Alıcıya Gidiyor'}
                          {delivery.status === 'DELIVERED' && 'Teslim Edildi'}
                          {delivery.status === 'PLANNED' && 'Planlandı'}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-muted-foreground mb-1 break-words">
                        <strong>Gönderici:</strong> {delivery.senderName} - {delivery.senderPhone}
                      </p>
                      <p className="text-xs sm:text-sm text-muted-foreground mb-1 break-words">
                        <strong>Alıcı:</strong> {delivery.receiverName} - {delivery.receiverPhone}
                      </p>
                      <p className="text-xs sm:text-sm text-muted-foreground">
                        <strong>İlçe:</strong> {delivery.receiverDistrict} | <strong>Ücret:</strong>{' '}
                        {delivery.deliveryFee} ₺
                      </p>
                    </div>
                    <Link href={`/dashboard/deliveries/${delivery.id}`} className="w-full sm:w-auto">
                      <Button variant="outline" size="sm" className="w-full sm:w-auto">Detaylar</Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          {assignedDeliveries.length > 5 && (
            <div className="text-center">
              <Link href="/dashboard/deliveries">
                <Button variant="outline">
                  {assignedDeliveries.length - 5} teslimat daha göster
                </Button>
              </Link>
            </div>
          )}
        </div>
      )}

      {userRole === 'COURIER' && assignedDeliveries.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Package className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Atanmış teslimat yok</h3>
            <p className="text-muted-foreground text-center mb-4">
              Size atanan teslimat bulunmuyor. Teslimat havuzundan iş alabilirsiniz.
            </p>
            <Link href="/dashboard/deliveries">
              <Button>Teslimat Havuzunu Gör</Button>
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
