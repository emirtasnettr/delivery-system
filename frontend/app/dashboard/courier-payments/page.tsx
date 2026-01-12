'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Banknote, CheckCircle, Clock, Truck, DollarSign } from 'lucide-react'
import api from '@/lib/api'
import { useToast } from '@/hooks/use-toast'
import { format } from 'date-fns'
import { tr } from 'date-fns/locale'

interface Earnings {
  id: string
  courierId: string
  courier: {
    id: string
    fullName: string
    phone: string
    user: {
      email: string
    }
  }
  delivery: {
    id: string
    deliveryFee: number | string
    status: string
    createdAt: string
  }
  amount: number | string
  paymentStatus: 'UNPAID' | 'PAID'
  paidAt: string | null
  createdAt: string
}

interface CourierPaymentSummary {
  courierId: string
  courierName: string
  courierPhone: string
  courierEmail: string
  unpaidEarnings: Earnings[]
  totalUnpaidAmount: number
}

export default function CourierPaymentsPage() {
  const [earnings, setEarnings] = useState<Earnings[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false)
  const [selectedCourierId, setSelectedCourierId] = useState<string | null>(null)
  const [isProcessingPayment, setIsProcessingPayment] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    loadEarnings()
  }, [])

  const loadEarnings = async () => {
    try {
      setIsLoading(true)
      const response = await api.get('/earnings')
      const allEarnings = response.data || []
      // Filter only UNPAID earnings
      const unpaidEarnings = allEarnings.filter(
        (e: Earnings) => e.paymentStatus === 'UNPAID'
      )
      setEarnings(unpaidEarnings)
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: 'Kurye ödemeleri yüklenirken bir hata oluştu',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  const groupEarningsByCourier = (): CourierPaymentSummary[] => {
    const grouped: Record<string, CourierPaymentSummary> = {}

    earnings.forEach((earning) => {
      const courierId = earning.courierId
      if (!grouped[courierId]) {
        grouped[courierId] = {
          courierId,
          courierName: earning.courier.fullName,
          courierPhone: earning.courier.phone,
          courierEmail: earning.courier.user.email,
          unpaidEarnings: [],
          totalUnpaidAmount: 0,
        }
      }
      grouped[courierId].unpaidEarnings.push(earning)
      grouped[courierId].totalUnpaidAmount += Number(earning.amount)
    })

    return Object.values(grouped).sort(
      (a, b) => b.totalUnpaidAmount - a.totalUnpaidAmount
    )
  }

  const handleMarkAsPaid = async (courierId: string) => {
    setSelectedCourierId(courierId)
    setPaymentDialogOpen(true)
  }

  const confirmMarkAsPaid = async () => {
    if (!selectedCourierId) return

    try {
      setIsProcessingPayment(true)
      const courierEarnings = earnings.filter(
        (e) => e.courierId === selectedCourierId && e.paymentStatus === 'UNPAID'
      )

      // Mark all unpaid earnings as paid
      await Promise.all(
        courierEarnings.map((earning) =>
          api.patch(`/earnings/${earning.id}/payment-status`, {
            paymentStatus: 'PAID',
          })
        )
      )

      toast({
        title: 'Başarılı',
        description: 'Ödemeler başarıyla işaretlendi',
      })
      setPaymentDialogOpen(false)
      setSelectedCourierId(null)
      loadEarnings()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description:
          error.response?.data?.message || 'Ödemeler işaretlenirken bir hata oluştu',
        variant: 'destructive',
      })
    } finally {
      setIsProcessingPayment(false)
    }
  }

  const courierSummaries = groupEarningsByCourier()
  const totalUnpaidAmount = courierSummaries.reduce(
    (sum, c) => sum + c.totalUnpaidAmount,
    0
  )

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Kurye Ödemeleri</h1>
          <p className="text-muted-foreground mt-1">
            Ödeme bekleyen kuryeler ve ödeme tutarları
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Toplam Bekleyen</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {totalUnpaidAmount.toLocaleString('tr-TR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{' '}
              ₺
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Kurye Sayısı</CardTitle>
            <Truck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{courierSummaries.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Toplam Teslimat</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{earnings.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Courier List */}
      {courierSummaries.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <CheckCircle className="h-12 w-12 text-green-500 mb-4" />
            <h3 className="text-lg font-semibold mb-2">Tüm ödemeler tamamlandı</h3>
            <p className="text-muted-foreground text-sm">
              Şu anda ödeme bekleyen kurye bulunmamaktadır.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {courierSummaries.map((summary) => (
            <Card key={summary.courierId}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg mb-1">{summary.courierName}</CardTitle>
                    <CardDescription className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm">📞 {summary.courierPhone}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm">✉️ {summary.courierEmail}</span>
                      </div>
                    </CardDescription>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-primary mb-2">
                      {summary.totalUnpaidAmount.toLocaleString('tr-TR', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{' '}
                      ₺
                    </div>
                    <Badge variant="outline" className="text-sm">
                      {summary.unpaidEarnings.length} teslimat
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="text-sm font-medium mb-2">Teslimat Detayları:</div>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {summary.unpaidEarnings.map((earning) => (
                      <div
                        key={earning.id}
                        className="flex items-center justify-between p-2 bg-muted rounded-lg"
                      >
                        <div className="flex-1">
                          <div className="text-sm font-medium">
                            Teslimat #{earning.delivery.id.slice(0, 8)}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {format(new Date(earning.createdAt), 'dd MMMM yyyy, HH:mm', {
                              locale: tr,
                            })}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-semibold">
                            {Number(earning.amount).toLocaleString('tr-TR', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{' '}
                            ₺
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <Button
                    onClick={() => handleMarkAsPaid(summary.courierId)}
                    className="w-full mt-4"
                    size="sm"
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Ödemeyi Tamamla
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Payment Confirmation Dialog */}
      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ödemeyi Tamamla</DialogTitle>
            <DialogDescription>
              Bu kuryenin tüm bekleyen ödemelerini ödendi olarak işaretlemek istediğinize
              emin misiniz?
            </DialogDescription>
          </DialogHeader>
          {selectedCourierId && (
            <div className="space-y-4">
              {courierSummaries
                .find((c) => c.courierId === selectedCourierId)
                ?.unpaidEarnings.map((earning) => (
                  <div
                    key={earning.id}
                    className="flex items-center justify-between p-3 bg-muted rounded-lg"
                  >
                    <div>
                      <div className="text-sm font-medium">
                        Teslimat #{earning.delivery.id.slice(0, 8)}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {format(new Date(earning.createdAt), 'dd MMMM yyyy', {
                          locale: tr,
                        })}
                      </div>
                    </div>
                    <div className="text-sm font-semibold">
                      {Number(earning.amount).toLocaleString('tr-TR', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{' '}
                      ₺
                    </div>
                  </div>
                ))}
              <div className="flex items-center justify-between p-3 bg-primary/10 rounded-lg border border-primary">
                <span className="font-semibold">Toplam:</span>
                <span className="text-lg font-bold text-primary">
                  {courierSummaries
                    .find((c) => c.courierId === selectedCourierId)
                    ?.totalUnpaidAmount.toLocaleString('tr-TR', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{' '}
                  ₺
                </span>
              </div>
              <div className="flex gap-2 justify-end">
                <Button
                  variant="outline"
                  onClick={() => {
                    setPaymentDialogOpen(false)
                    setSelectedCourierId(null)
                  }}
                  disabled={isProcessingPayment}
                >
                  İptal
                </Button>
                <Button
                  onClick={confirmMarkAsPaid}
                  disabled={isProcessingPayment}
                >
                  {isProcessingPayment ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      İşleniyor...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Ödemeyi Tamamla
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
