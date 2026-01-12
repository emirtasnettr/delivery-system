'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Package, ArrowLeft, AlertTriangle, UserPlus, Truck } from 'lucide-react'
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
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'

const assignSchema = z.object({
  courierId: z.string().min(1, 'Kurye seçilmelidir'),
  earningsPercentage: z.number().min(0, 'Yüzde 0 veya daha büyük olmalıdır').max(100, 'Yüzde 100\'den fazla olamaz').optional(),
  estimatedDeliveryTime: z.string().optional(),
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
  courier?: {
    id: string
    fullName: string
  }
  customer?: {
    fullName?: string
    companyName?: string
  }
}

export default function UrgentDeliveriesPage() {
  const [deliveries, setDeliveries] = useState<Delivery[]>([])
  const [couriers, setCouriers] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [assignDialogOpen, setAssignDialogOpen] = useState(false)
  const [selectedDelivery, setSelectedDelivery] = useState<Delivery | null>(null)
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

  const watchedCourierId = watch('courierId')
  const watchedEarningsPercentage = watch('earningsPercentage')
  
  // Get selected courier and calculate default percentage
  const selectedCourier = watchedCourierId ? couriers.find(c => c.id === watchedCourierId) : null
  const defaultEarningsPercentage = selectedCourier?.earningsPercentage 
    ? Number(selectedCourier.earningsPercentage).toFixed(2) 
    : '50'

  useEffect(() => {
    loadUrgentDeliveries()
    loadCouriers()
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

  const loadUrgentDeliveries = async () => {
    try {
      setIsLoading(true)
      const response = await api.get('/deliveries/urgent')
      setDeliveries(response.data)
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: 'Acil durum siparişleri yüklenirken bir hata oluştu',
        variant: 'destructive',
      })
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
        description: 'Teslimat kuryeye atandı',
      })
      
      setAssignDialogOpen(false)
      setSelectedDelivery(null)
      reset()
      loadUrgentDeliveries()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Kurye atama sırasında bir hata oluştu',
        variant: 'destructive',
      })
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
        <div className="flex items-center gap-2 sm:gap-4">
          <Link href="/dashboard">
            <Button variant="outline" size="icon" className="shrink-0">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-2">
              <AlertTriangle className="h-6 w-6 md:h-8 md:w-8 text-red-600" />
              Acil Durum Siparişleri
            </h1>
            <p className="text-sm md:text-base text-muted-foreground mt-1">
              30 dakikadır atanmamış siparişler
            </p>
          </div>
        </div>
        <Link href="/dashboard/deliveries" className="w-full sm:w-auto">
          <Button variant="outline" className="w-full sm:w-auto">
            Tüm Teslimatlar
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Yükleniyor...</p>
          </div>
        </div>
      ) : deliveries.length === 0 ? (
        <Card className="border-green-200 bg-green-50/30">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Package className="h-12 w-12 text-green-600 mb-4" />
            <h3 className="text-lg font-semibold mb-2 text-green-800">Acil durum yok! ✅</h3>
            <p className="text-muted-foreground text-center mb-4">
              Şu anda 30 dakikadır atanmamış sipariş bulunmuyor.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {deliveries.map((delivery) => {
            return (
              <Card 
                key={delivery.id}
                className="border-red-500 bg-red-50/50 animate-pulse"
              >
                <CardHeader>
                  <div className="flex flex-col gap-3">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-0">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-5 w-5 text-red-600" />
                        <CardTitle className="text-lg text-red-800">
                          Teslimat #{delivery.id.slice(0, 8)}
                        </CardTitle>
                      </div>
                      <Button
                        variant="default"
                        onClick={() => handleAssignClick(delivery)}
                        className="bg-red-600 hover:bg-red-700 text-white w-full sm:w-auto"
                        size="sm"
                      >
                        <UserPlus className="h-4 w-4 mr-2" />
                        Hemen Ata
                      </Button>
                    </div>
                    <div className="flex items-center justify-center sm:justify-start">
                      <span className="px-3 py-2 rounded-full text-xs sm:text-sm font-medium bg-red-100 text-red-800 border border-red-300 inline-flex items-center gap-1.5">
                        <span>⚠️</span>
                        <span>30+ Dakikadır Atama Bekliyor!</span>
                      </span>
                    </div>
                  </div>
                  <CardDescription className="text-red-700 mt-2">
                    Oluşturulma: {formatDate(delivery.createdAt)}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h4 className="font-semibold mb-2 text-sm md:text-base">📤 Gönderici</h4>
                      <p className="text-xs md:text-sm text-muted-foreground break-words">
                        <strong>Ad:</strong> {delivery.senderName}
                      </p>
                      <p className="text-xs md:text-sm text-muted-foreground break-words">
                        <strong>Telefon:</strong> {delivery.senderPhone}
                      </p>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-2 text-sm md:text-base">📥 Alıcı</h4>
                      <p className="text-xs md:text-sm text-muted-foreground break-words">
                        <strong>Ad:</strong> {delivery.receiverName}
                      </p>
                      <p className="text-xs md:text-sm text-muted-foreground break-words">
                        <strong>Telefon:</strong> {delivery.receiverPhone}
                      </p>
                      <p className="text-xs md:text-sm text-muted-foreground break-words">
                        <strong>İlçe:</strong> {delivery.receiverDistrict}
                      </p>
                    </div>
                  </div>
                  {delivery.customer && (
                    <div className="mt-4 p-3 bg-red-100/50 rounded-lg border border-red-200">
                      <p className="text-sm break-words">
                        <strong>Müşteri:</strong>{' '}
                        {delivery.customer.fullName || delivery.customer.companyName}
                      </p>
                    </div>
                  )}
                  <div className="mt-4 pt-4 border-t flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex-1">
                      <p className="text-xs md:text-sm text-muted-foreground break-words">
                        <strong>Ücret:</strong> {delivery.deliveryFee} ₺
                      </p>
                      <p className="text-xs md:text-sm text-muted-foreground mt-1 break-words">
                        <strong>Ödeme:</strong>{' '}
                        {delivery.paymentMethod === 'CREDIT' ? (
                          <span className="inline-flex items-center gap-1 text-green-600">
                            <span>💳</span> Kredi
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-blue-600">
                            <span>🏦</span> Havale/EFT
                          </span>
                        )}
                      </p>
                    </div>
                    <Link href={`/dashboard/deliveries/${delivery.id}`} className="w-full sm:w-auto">
                      <Button variant="outline" className="w-full sm:w-auto" size="sm">
                        Detaylar
                      </Button>
                    </Link>
                  </div>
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
            <DialogTitle>Kurye Ata - Acil Durum</DialogTitle>
            <DialogDescription>
              Teslimatı bir kuryeye atayın ve kazanç miktarını belirleyin
            </DialogDescription>
          </DialogHeader>
          {selectedDelivery && (
            <form onSubmit={handleSubmit(onSubmitAssign)} className="space-y-4">
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm font-semibold mb-1 text-red-800">
                  ⚠️ Acil: Teslimat #{selectedDelivery.id.slice(0, 8)}
                </p>
                <p className="text-sm text-muted-foreground">
                  Gönderici: {selectedDelivery.senderName} → Alıcı: {selectedDelivery.receiverName}
                </p>
                <p className="text-sm text-muted-foreground">
                  İlçe: {selectedDelivery.receiverDistrict} | Ücret: {selectedDelivery.deliveryFee} ₺
                </p>
                <p className="text-xs text-red-600 mt-2">
                  ⏱️ 30+ Dakikadır Atama Bekliyor!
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
                <Button type="submit" className="flex-1 bg-red-600 hover:bg-red-700">
                  <Truck className="h-4 w-4 mr-2" />
                  Hemen Ata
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
    </div>
  )
}
