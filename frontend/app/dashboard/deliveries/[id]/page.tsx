'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ArrowLeft, CheckCircle, Truck, RefreshCw, ChevronDown, XCircle, Banknote } from 'lucide-react'
import api from '@/lib/api'
import { useToast } from '@/hooks/use-toast'
import Link from 'next/link'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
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

export default function DeliveryDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const [delivery, setDelivery] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [userRole, setUserRole] = useState<string>('')
  const [couriers, setCouriers] = useState<any[]>([])
  const [assignDialogOpen, setAssignDialogOpen] = useState(false)
  const [changeCourierDialogOpen, setChangeCourierDialogOpen] = useState(false)
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)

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
    register: registerCancel,
    handleSubmit: handleSubmitCancel,
    reset: resetCancel,
    formState: { errors: cancelErrors },
  } = useForm<z.infer<typeof cancelSchema>>({
    resolver: zodResolver(cancelSchema),
  })

  const watchedCourierId = watch('courierId')
  const watchedEarningsPercentage = watch('earningsPercentage')

  useEffect(() => {
    // Get user role
    api.get('/auth/me')
      .then((res) => {
        const role = res.data.user?.role || res.data.role || ''
        setUserRole(role)
        
        // Load couriers if admin
        if (role === 'ADMIN') {
          loadCouriers()
        }
      })
      .catch(() => {})
    
    loadDelivery()
  }, [params.id])

  // Watch courier selection and set default percentage
  useEffect(() => {
    if (watchedCourierId && delivery) {
      const selectedCourier = couriers.find(c => c.id === watchedCourierId)
      if (selectedCourier && !watchedEarningsPercentage) {
        setValue('earningsPercentage', Number(selectedCourier.earningsPercentage || 50))
      }
    }
  }, [watchedCourierId, couriers, delivery, watchedEarningsPercentage, setValue])

  const loadDelivery = async () => {
    try {
      setIsLoading(true)
      const response = await api.get(`/deliveries/${params.id}`)
      setDelivery(response.data)
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: 'Teslimat detayları yüklenirken bir hata oluştu',
        variant: 'destructive',
      })
      router.push('/dashboard/deliveries')
    } finally {
      setIsLoading(false)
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

  const handleMarkAsDelivered = async () => {
    try {
      await api.patch(`/deliveries/${params.id}/status`, { status: 'DELIVERED' })
      
      toast({
        title: 'Başarılı',
        description: 'Teslimat teslim edildi olarak işaretlendi',
      })
      
      loadDelivery()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Durum güncellenirken bir hata oluştu',
        variant: 'destructive',
      })
    }
  }

  const handleAssignClick = () => {
    setAssignDialogOpen(true)
    reset({
      courierId: '',
      earningsPercentage: undefined,
      estimatedDeliveryTime: '',
    })
  }

  const onSubmitAssign = async (data: z.infer<typeof assignSchema>) => {
    if (!delivery) return

    try {
      const isChanging = changeCourierDialogOpen
      
      // Calculate earnings amount from percentage if provided
      let earningsAmount: number | undefined = undefined
      if (data.earningsPercentage !== undefined && data.earningsPercentage !== null) {
        earningsAmount = Number(delivery.deliveryFee) * (Number(data.earningsPercentage) / 100)
      }
      
      await api.patch(`/deliveries/${delivery.id}/assign`, {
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
      reset()
      loadDelivery()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Kurye atama sırasında bir hata oluştu',
        variant: 'destructive',
      })
    }
  }

  const handleChangeCourierClick = () => {
    setChangeCourierDialogOpen(true)
    reset({
      courierId: delivery.courier?.id || '',
      earningsPercentage: undefined,
      estimatedDeliveryTime: delivery.estimatedDeliveryTime || '',
    })
  }

  const handleStatusChange = async (status: string) => {
    if (!delivery) return

    try {
      await api.patch(`/deliveries/${delivery.id}/status`, { status })
      
      toast({
        title: 'Başarılı',
        description: status === 'DELIVERED' ? 'Teslimat teslim edildi olarak işaretlendi ✅' : 'Teslimat durumu güncellendi',
      })
      
      loadDelivery()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Durum güncellenirken bir hata oluştu',
        variant: 'destructive',
      })
    }
  }

  const handleCancelClick = () => {
    setCancelDialogOpen(true)
    resetCancel()
  }

  const onSubmitCancel = async (data: z.infer<typeof cancelSchema>) => {
    if (!delivery) return

    setIsCancelling(true)
    try {
      await api.patch(`/deliveries/${delivery.id}/cancel`, {
        cancellationReason: data.cancellationReason,
      })
      
      toast({
        title: 'Başarılı',
        description: 'Teslimat iptal edildi',
      })
      
      setCancelDialogOpen(false)
      resetCancel()
      loadDelivery()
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

  const defaultEarningsPercentage = watchedCourierId 
    ? couriers.find(c => c.id === watchedCourierId)?.earningsPercentage || 50
    : 50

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

  if (!delivery) {
    return null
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

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
        <Link href="/dashboard/deliveries">
          <Button variant="outline" size="icon" className="shrink-0">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold break-words">Teslimat Detayı</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">Teslimat #{delivery.id.slice(0, 8)}</p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0 w-full sm:w-auto">
          {userRole === 'COURIER' && delivery.status !== 'DELIVERED' && delivery.status !== 'CANCELLED' && (
            <Button
              variant="default"
              onClick={handleMarkAsDelivered}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Teslim Et
            </Button>
          )}
          {userRole === 'ADMIN' && (
            <>
              {!delivery.courier && delivery.status !== 'DELIVERED' && delivery.status !== 'CANCELLED' && (
                <Button
                  variant="outline"
                  onClick={handleAssignClick}
                  className="flex-shrink-0"
                >
                  <Truck className="h-4 w-4 mr-2" />
                  Kurye Ata
                </Button>
              )}
              {delivery.courier && delivery.status !== 'DELIVERED' && delivery.status !== 'CANCELLED' && (
                <Button
                  variant="outline"
                  onClick={handleChangeCourierClick}
                  className="flex-shrink-0"
                >
                  <Truck className="h-4 w-4 mr-2" />
                  Kurye Değiştir
                </Button>
              )}
              {delivery.status !== 'DELIVERED' && delivery.status !== 'CANCELLED' && (
                <>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" className="flex-shrink-0">
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Durum Değiştir
                        <ChevronDown className="h-4 w-4 ml-2" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleStatusChange('PLANNED')}>
                        Planlandı
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleStatusChange('ASSIGNED_TO_COURIER')}>
                        Kuryeye Atandı
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleStatusChange('GOING_TO_SENDER')}>
                        Göndericiye Gidiyor
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleStatusChange('GOING_TO_RECEIVER')}>
                        Alıcıya Gidiyor
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleStatusChange('DELIVERED')}>
                        Teslim Edildi
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem 
                        onClick={() => handleStatusChange('CANCELLED')}
                        className="text-red-600"
                      >
                        İptal Edildi
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <Button
                    variant="destructive"
                    onClick={handleCancelClick}
                    className="flex-shrink-0"
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    İptal Et
                  </Button>
                </>
              )}
            </>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:gap-4 grid-cols-1 md:grid-cols-2">
        <Card className={delivery.status === 'DELIVERED' ? 'border-green-300 bg-green-50/30' : ''}>
          <CardHeader>
            <CardTitle>Gönderici Bilgileri</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-xs sm:text-sm break-words"><strong>Ad:</strong> {delivery.senderName}</p>
            <p className="text-xs sm:text-sm break-words"><strong>Telefon:</strong> {delivery.senderPhone}</p>
            <p className="text-xs sm:text-sm break-words"><strong>Adres:</strong> {delivery.senderAddressLine}</p>
            <p className="text-xs sm:text-sm break-words"><strong>İlçe:</strong> {delivery.senderDistrict}</p>
          </CardContent>
        </Card>

        <Card className={delivery.status === 'DELIVERED' ? 'border-green-300 bg-green-50/30' : ''}>
          <CardHeader>
            <CardTitle className="text-base sm:text-lg">Alıcı Bilgileri</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-xs sm:text-sm break-words"><strong>Ad:</strong> {delivery.receiverName}</p>
            <p className="text-xs sm:text-sm break-words"><strong>Telefon:</strong> {delivery.receiverPhone}</p>
            <p className="text-xs sm:text-sm break-words"><strong>Adres:</strong> {delivery.receiverAddressLine}</p>
            <p className="text-xs sm:text-sm break-words"><strong>İlçe:</strong> {delivery.receiverDistrict}</p>
          </CardContent>
        </Card>

        <Card className={`md:col-span-2 ${delivery.status === 'DELIVERED' ? 'border-green-300 bg-green-50/30' : ''}`}>
          <CardHeader>
            <CardTitle className="text-base sm:text-lg">Teslimat Bilgileri</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-xs sm:text-sm break-words">
              <strong>Durum:</strong>{' '}
              <span className={`px-2 py-1 rounded text-xs font-medium inline-block ${
                statusColors[delivery.status] || statusColors.PLANNED
              }`}>
                {statusLabels[delivery.status] || delivery.status}
              </span>
            </p>
            {userRole !== 'COURIER' && (
              <>
                <p className="text-xs sm:text-sm break-words"><strong>Ücret:</strong> {delivery.deliveryFee} ₺</p>
                <p className="text-xs sm:text-sm break-words"><strong>Ödeme Yöntemi:</strong>{' '}
                  {delivery.paymentMethod === 'CREDIT' ? (
                    <span className="inline-flex items-center gap-1 text-green-600">
                      💳 Kredi
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-blue-600">
                      🏦 Havale/EFT
                    </span>
                  )}
                </p>
              </>
            )}
            {userRole === 'COURIER' && delivery.earningsAmount !== null && delivery.earningsAmount !== undefined && (
              <div className="p-3 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/40 dark:to-emerald-950/40 rounded-md border border-green-200/50 dark:border-green-800/50">
                <div className="flex items-center gap-2">
                  <Banknote className="h-5 w-5 text-green-600 dark:text-green-400" />
                  <div>
                    <p className="text-xs font-medium text-green-700 dark:text-green-300">💰 Bu Teslimattan Kazanç</p>
                    <p className="text-lg font-bold text-green-900 dark:text-green-100">
                      {Number(delivery.earningsAmount).toFixed(2)} ₺
                    </p>
                  </div>
                </div>
              </div>
            )}
            {delivery.estimatedDeliveryTime && (
              <p className="text-xs sm:text-sm break-words"><strong>Tahmini Teslimat:</strong> {new Date(delivery.estimatedDeliveryTime).toLocaleString('tr-TR')}</p>
            )}
            {delivery.description && (
              <p className="text-xs sm:text-sm break-words"><strong>Açıklama:</strong> {delivery.description}</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Assign Courier Dialog */}
      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Kurye Ata</DialogTitle>
            <DialogDescription>
              Teslimatı bir kuryeye atayın ve kazanç miktarını belirleyin
            </DialogDescription>
          </DialogHeader>
          {delivery && (
            <form onSubmit={handleSubmit(onSubmitAssign)} className="space-y-4">
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm font-semibold mb-1">
                  Teslimat #{delivery.id.slice(0, 8)}
                </p>
                <p className="text-sm text-muted-foreground">
                  Gönderici: {delivery.senderName} → Alıcı: {delivery.receiverName}
                </p>
                <p className="text-sm text-muted-foreground">
                  İlçe: {delivery.receiverDistrict} | Ücret: {delivery.deliveryFee} ₺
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
                {watchedEarningsPercentage !== undefined && watchedEarningsPercentage !== null && delivery && (
                  <p className="text-xs text-green-600 font-medium">
                    💰 Hesaplanan Kazanç: {(Number(delivery.deliveryFee) * (Number(watchedEarningsPercentage) / 100)).toFixed(2)} ₺
                    <span className="text-muted-foreground ml-1">
                      (Teslimat Ücreti: {delivery.deliveryFee} ₺ × %{Number(watchedEarningsPercentage).toFixed(2)})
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
          {delivery && (
            <form onSubmit={handleSubmit(onSubmitAssign)} className="space-y-4">
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm font-semibold mb-1">
                  Teslimat #{delivery.id.slice(0, 8)}
                </p>
                <p className="text-sm text-muted-foreground">
                  Mevcut Kurye: {delivery.courier?.fullName || 'Atanmamış'}
                </p>
                <p className="text-sm text-muted-foreground">
                  Gönderici: {delivery.senderName} → Alıcı: {delivery.receiverName}
                </p>
                <p className="text-sm text-muted-foreground">
                  İlçe: {delivery.receiverDistrict} | Ücret: {delivery.deliveryFee} ₺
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
                {watchedEarningsPercentage !== undefined && watchedEarningsPercentage !== null && delivery && (
                  <p className="text-xs text-green-600 font-medium">
                    💰 Hesaplanan Kazanç: {(Number(delivery.deliveryFee) * (Number(watchedEarningsPercentage) / 100)).toFixed(2)} ₺
                    <span className="text-muted-foreground ml-1">
                      (Teslimat Ücreti: {delivery.deliveryFee} ₺ × %{Number(watchedEarningsPercentage).toFixed(2)})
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
            {delivery && (
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm font-semibold mb-1">
                  Teslimat #{delivery.id.slice(0, 8)}
                </p>
                <p className="text-sm text-muted-foreground">
                  Gönderici: {delivery.senderName} → Alıcı: {delivery.receiverName}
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
