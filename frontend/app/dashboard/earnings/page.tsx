'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Banknote, CheckCircle, XCircle, CreditCard } from 'lucide-react'
import api from '@/lib/api'
import { useToast } from '@/hooks/use-toast'

interface Earnings {
  id: string
  amount: number
  paymentStatus: string
  paidAt?: string
  createdAt: string
  delivery: {
    id: string
    receiverName: string
    receiverDistrict: string
    deliveryFee: number
    paymentMethod?: string
  }
}

export default function EarningsPage() {
  const [earnings, setEarnings] = useState<Earnings[]>([])
  const [summary, setSummary] = useState<any>({})
  const [isLoading, setIsLoading] = useState(true)
  const { toast } = useToast()

  useEffect(() => {
    loadEarnings()
  }, [])

  const loadEarnings = async () => {
    try {
      setIsLoading(true)
      const [earningsRes, summaryRes] = await Promise.all([
        api.get('/earnings'),
        api.get('/earnings/summary'),
      ])
      setEarnings(earningsRes.data)
      setSummary(summaryRes.data)
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: 'Kazançlar yüklenirken bir hata oluştu',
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
      <div>
        <h1 className="text-2xl md:text-3xl font-bold">💰 Kazançlarım</h1>
        <p className="text-sm md:text-base text-muted-foreground mt-1">
          Teslimat kazançlarınızı görüntüleyin
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Toplam Kazanç</CardTitle>
            <Banknote className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{Number(summary.total || 0).toFixed(2)} ₺</div>
            <p className="text-xs text-muted-foreground">Tüm zamanlar</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ödenen</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {Number(summary.paid || 0).toFixed(2)} ₺
            </div>
            <p className="text-xs text-muted-foreground">
              {summary.paidJobs || 0} teslimat
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ödenmemiş</CardTitle>
            <XCircle className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {Number(summary.unpaid || 0).toFixed(2)} ₺
            </div>
            <p className="text-xs text-muted-foreground">
              {summary.unpaidJobs || 0} teslimat
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Earnings List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Yükleniyor...</p>
          </div>
        </div>
      ) : earnings.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Banknote className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Henüz kazanç yok</h3>
            <p className="text-muted-foreground text-center">
              Teslim ettiğiniz teslimatlar burada görünecek
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Kazanç Detayları</h2>
          {earnings.map((earning) => (
            <Card key={earning.id}>
              <CardContent className="pt-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <h3 className="font-semibold text-sm md:text-base truncate">
                        Teslimat #{earning.delivery.id.slice(0, 8)}
                      </h3>
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium shrink-0 ${
                          earning.paymentStatus === 'PAID'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-orange-100 text-orange-800'
                        }`}
                      >
                        {earning.paymentStatus === 'PAID' ? 'Ödendi' : 'Ödenmedi'}
                      </span>
                    </div>
                    <p className="text-xs md:text-sm text-muted-foreground break-words">
                      <strong>Alıcı:</strong> {earning.delivery.receiverName} -{' '}
                      {earning.delivery.receiverDistrict}
                    </p>
                    {earning.delivery.paymentMethod && (
                      <p className="text-xs md:text-sm text-muted-foreground">
                        <strong>Ödeme:</strong>{' '}
                        {earning.delivery.paymentMethod === 'CREDIT' ? (
                          <span className="inline-flex items-center gap-1 text-green-600">
                            <span>💳</span> Kredi
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-blue-600">
                            <span>🏦</span> Havale/EFT
                          </span>
                        )}
                      </p>
                    )}
                    <p className="text-xs md:text-sm text-muted-foreground">
                      <strong>Tarih:</strong> {formatDate(earning.createdAt)}
                    </p>
                    {earning.paidAt && (
                      <p className="text-xs md:text-sm text-muted-foreground">
                        <strong>Ödeme Tarihi:</strong> {formatDate(earning.paidAt)}
                      </p>
                    )}
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <div className="text-xl md:text-2xl font-bold">{Number(earning.amount).toFixed(2)} ₺</div>
                    <p className="text-xs text-muted-foreground">Kazanç</p>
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
