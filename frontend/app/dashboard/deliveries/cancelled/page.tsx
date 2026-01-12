'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Package, Truck, X } from 'lucide-react'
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
  estimatedDeliveryTime?: string
  createdAt: string
  cancellationReason?: string
  courier?: {
    id: string
    fullName: string
  }
}

const statusLabels: Record<string, string> = {
  CANCELLED: 'İptal Edildi',
}

const statusColors: Record<string, string> = {
  CANCELLED: 'bg-red-100 text-red-800',
}

export default function CancelledDeliveriesPage() {
  const [deliveries, setDeliveries] = useState<Delivery[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [userRole, setUserRole] = useState<string>('')
  const { toast } = useToast()

  useEffect(() => {
    // Get user role
    api.get('/auth/me')
      .then((res) => {
        const role = res.data.user?.role || res.data.role || ''
        setUserRole(role)
      })
      .catch(() => {})

    // Load deliveries
    loadDeliveries()
  }, [])

  const loadDeliveries = async () => {
    try {
      setIsLoading(true)
      const response = await api.get('/deliveries')
      // Filter only CANCELLED deliveries
      const filteredDeliveries = response.data.filter((d: Delivery) => 
        d.status === 'CANCELLED'
      )
      setDeliveries(filteredDeliveries)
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
          <h1 className="text-2xl md:text-3xl font-bold">❌ İptal Edilen Teslimatlar</h1>
          <p className="text-sm md:text-base text-muted-foreground mt-1">
            İptal edilmiş tüm teslimatları görüntüleyin
          </p>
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
            <X className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Henüz iptal edilen teslimat yok</h3>
            <p className="text-muted-foreground text-center mb-4">
              İptal edilen teslimatlar burada görüntülenecek
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {deliveries.map((delivery) => (
            <Card 
              key={delivery.id}
              className="border-red-300 bg-red-50/30"
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">
                    Teslimat #{delivery.id.slice(0, 8)}
                  </CardTitle>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[delivery.status] || statusColors.CANCELLED}`}>
                    {statusLabels[delivery.status] || delivery.status}
                  </span>
                </div>
                <CardDescription>
                  Oluşturulma: {formatDate(delivery.createdAt)}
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
                {delivery.cancellationReason && (
                  <div className="mt-4 pt-4 border-t">
                    <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg p-4">
                      <h4 className="font-semibold text-red-900 dark:text-red-100 mb-2 flex items-center gap-2">
                        <X className="h-4 w-4" />
                        İptal Nedeni
                      </h4>
                      <p className="text-sm text-red-800 dark:text-red-200">
                        {delivery.cancellationReason}
                      </p>
                    </div>
                  </div>
                )}
                <div className="mt-4 pt-4 border-t flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex-1">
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
                    {delivery.estimatedDeliveryTime && (
                      <p className="text-xs md:text-sm text-muted-foreground">
                        <strong>⏱️ Tahmini Teslimat:</strong>{' '}
                        {formatDate(delivery.estimatedDeliveryTime)}
                      </p>
                    )}
                  </div>
                </div>
                {delivery.courier && (
                  <div className="mt-3 pt-3 border-t flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/40 dark:to-indigo-950/40 px-3 py-2 rounded-md border border-blue-200/50 dark:border-blue-800/50 shadow-sm">
                      <Truck className="h-4 w-4 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                      <span className="text-xs font-medium text-blue-700 dark:text-blue-300">Kurye:</span>
                      <span className="text-sm font-semibold text-blue-900 dark:text-blue-100">
                        {delivery.courier.fullName}
                      </span>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                      <Link href={`/dashboard/deliveries/${delivery.id}`} className="w-full sm:w-auto">
                        <Button variant="outline" className="w-full sm:w-auto" size="sm">Detaylar</Button>
                      </Link>
                    </div>
                  </div>
                )}
                {!delivery.courier && (
                  <div className="mt-3 pt-3 border-t">
                    <Link href={`/dashboard/deliveries/${delivery.id}`} className="w-full sm:w-auto">
                      <Button variant="outline" className="w-full sm:w-auto" size="sm">Detaylar</Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
