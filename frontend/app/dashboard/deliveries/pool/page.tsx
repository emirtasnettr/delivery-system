'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Package, Truck, RefreshCw, Banknote } from 'lucide-react'
import api from '@/lib/api'
import { useToast } from '@/hooks/use-toast'
import Link from 'next/link'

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
  createdAt: string
  customer?: {
    fullName?: string
    companyName?: string
    user: {
      email: string
    }
  }
}

export default function DeliveryPoolPage() {
  const [deliveries, setDeliveries] = useState<Delivery[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [assigningDeliveryId, setAssigningDeliveryId] = useState<string | null>(null)
  const [courier, setCourier] = useState<any>(null)
  const { toast } = useToast()

  useEffect(() => {
    loadPool()
    loadCourier()
  }, [])

  const loadPool = async () => {
    try {
      setIsLoading(true)
      const response = await api.get('/deliveries/pool')
      // Sadece atanmamış teslimatları göster (courierId null ve status PLANNED)
      const unassigned = response.data.filter((d: any) => 
        !d.courierId && d.status === 'PLANNED'
      )
      setDeliveries(unassigned)
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: 'Teslimat havuzu yüklenirken bir hata oluştu',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  const loadCourier = async () => {
    try {
      const response = await api.get('/couriers/me')
      setCourier(response.data)
    } catch (error: any) {
      console.error('Error loading courier:', error)
    }
  }

  const handleSelfAssign = async (deliveryId: string) => {
    setAssigningDeliveryId(deliveryId)
    try {
      await api.patch(`/deliveries/${deliveryId}/assign`, {})
      toast({
        title: 'Başarılı',
        description: 'Teslimat size atandı',
      })
      loadPool()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Teslimat atama sırasında bir hata oluştu',
        variant: 'destructive',
      })
    } finally {
      setAssigningDeliveryId(null)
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
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-0">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">📦 Teslimat Havuzu</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">
            Atanmamış teslimatları görüntüleyin ve kendinize atayın
          </p>
        </div>
        <Link href="/dashboard/deliveries" className="w-full sm:w-auto">
          <Button variant="outline" className="w-full sm:w-auto" size="sm">
            Atanan Teslimatlarım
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
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Package className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Havuzda teslimat yok</h3>
            <p className="text-muted-foreground text-center mb-4">
              Şu anda atanmamış teslimat bulunmuyor. Yeni teslimatlar geldiğinde burada görünecek.
            </p>
            <Link href="/dashboard/deliveries">
              <Button variant="outline">Atanan Teslimatlarım</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:gap-4">
          {deliveries.map((delivery) => (
            <Card key={delivery.id} className="border-blue-200">
              <CardHeader className="pb-3 sm:pb-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-0">
                  <CardTitle className="text-base sm:text-lg">
                    Teslimat #{delivery.id.slice(0, 8)}
                  </CardTitle>
                  <span className="px-2 sm:px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 w-fit">
                    Atanmamış
                  </span>
                </div>
                <CardDescription className="text-xs sm:text-sm mt-1">
                  Oluşturulma: {formatDate(delivery.createdAt)}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-3 sm:mb-4">
                  <div>
                    <h4 className="font-semibold mb-2 text-sm sm:text-base">📤 Gönderici</h4>
                    <p className="text-xs sm:text-sm text-muted-foreground break-words">
                      <strong>Ad:</strong> {delivery.senderName}
                    </p>
                    <p className="text-xs sm:text-sm text-muted-foreground break-words">
                      <strong>Telefon:</strong> {delivery.senderPhone}
                    </p>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2 text-sm sm:text-base">📥 Alıcı</h4>
                    <p className="text-xs sm:text-sm text-muted-foreground break-words">
                      <strong>Ad:</strong> {delivery.receiverName}
                    </p>
                    <p className="text-xs sm:text-sm text-muted-foreground break-words">
                      <strong>Telefon:</strong> {delivery.receiverPhone}
                    </p>
                    <p className="text-xs sm:text-sm text-muted-foreground break-words">
                      <strong>İlçe:</strong> {delivery.receiverDistrict}
                    </p>
                  </div>
                </div>
                {delivery.customer && (
                  <div className="mb-3 sm:mb-4 p-3 bg-muted rounded-lg">
                    <p className="text-xs sm:text-sm break-words">
                      <strong>Müşteri:</strong>{' '}
                      {delivery.customer.fullName || delivery.customer.companyName} -{' '}
                      {delivery.customer.user.email}
                    </p>
                  </div>
                )}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-0 pt-3 sm:pt-4 border-t">
                  <div className="flex-1 min-w-0 space-y-2">
                    {courier && courier.earningsPercentage && (
                      <div className="inline-flex items-center gap-2 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/40 dark:to-emerald-950/40 px-3 py-2 rounded-md border border-green-200/50 dark:border-green-800/50 shadow-sm w-fit">
                        <Banknote className="h-4 w-4 text-green-600 dark:text-green-400 flex-shrink-0" />
                        <span className="text-xs font-medium text-green-700 dark:text-green-300">💰 Potansiyel Kazanç:</span>
                        <span className="text-sm font-bold text-green-900 dark:text-green-100">
                          {(Number(delivery.deliveryFee) * (Number(courier.earningsPercentage) / 100)).toFixed(2)} ₺
                        </span>
                        <span className="text-xs text-green-600 dark:text-green-400">
                          (%{Number(courier.earningsPercentage).toFixed(2)})
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                    <Button
                      onClick={() => handleSelfAssign(delivery.id)}
                      className="w-full sm:w-auto"
                      size="sm"
                      disabled={assigningDeliveryId === delivery.id}
                    >
                      {assigningDeliveryId === delivery.id ? (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                          Atanıyor...
                        </>
                      ) : (
                        <>
                          <Truck className="h-4 w-4 mr-2" />
                          Kendime Ata
                        </>
                      )}
                    </Button>
                    <Link href={`/dashboard/deliveries/${delivery.id}`} className="w-full sm:w-auto">
                      <Button variant="outline" className="w-full sm:w-auto" size="sm">Detaylar</Button>
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
