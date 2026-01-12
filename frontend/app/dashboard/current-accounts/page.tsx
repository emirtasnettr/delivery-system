'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FileText, DollarSign, TrendingUp, CheckCircle, Plus, Users } from 'lucide-react'
import api from '@/lib/api'
import { useToast } from '@/hooks/use-toast'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'

interface CurrentAccount {
  customer: {
    id: string
    fullName?: string
    companyName?: string
    email: string
    phone?: string
    type: string
  }
  totalDebt: number
  totalPaid: number
  remainingDebt: number
  payments: Array<{
    id: string
    amount: number
    notes?: string
    createdAt: string
  }>
}

const paymentSchema = z.object({
  amount: z.number().min(0.01, 'Tutar 0.01 veya daha büyük olmalıdır'),
  notes: z.string().optional(),
})

export default function CurrentAccountsPage() {
  const [accounts, setAccounts] = useState<CurrentAccount[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [actionDialogOpen, setActionDialogOpen] = useState(false)
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false)
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null)
  const [selectedAccount, setSelectedAccount] = useState<CurrentAccount | null>(null)
  const [historyDialogOpen, setHistoryDialogOpen] = useState(false)
  const { toast } = useToast()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<z.infer<typeof paymentSchema>>({
    resolver: zodResolver(paymentSchema),
  })

  useEffect(() => {
    loadAccounts()
  }, [])

  const loadAccounts = async () => {
    try {
      setIsLoading(true)
      const response = await api.get('/current-accounts')
      setAccounts(response.data)
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: 'Cari alacaklar yüklenirken bir hata oluştu',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handlePaymentSubmit = async (data: z.infer<typeof paymentSchema>) => {
    if (!selectedCustomerId) return

    try {
      await api.post(`/current-accounts/${selectedCustomerId}/payment`, data)
      toast({
        title: 'Başarılı',
        description: 'Tahsilat kaydedildi',
      })
      setPaymentDialogOpen(false)
      reset()
      setSelectedCustomerId(null)
      loadAccounts()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Tahsilat kaydedilirken bir hata oluştu',
        variant: 'destructive',
      })
    }
  }

  const openActionDialog = (account: CurrentAccount) => {
    setSelectedAccount(account)
    setSelectedCustomerId(account.customer.id)
    setActionDialogOpen(true)
  }

  const openPaymentDialog = () => {
    setActionDialogOpen(false)
    setPaymentDialogOpen(true)
  }

  const openHistoryDialog = () => {
    setActionDialogOpen(false)
    setHistoryDialogOpen(true)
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

  const filteredAccounts = accounts.filter((account) => account.totalDebt > 0)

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
        <h1 className="text-2xl md:text-3xl font-bold">📋 Cari Alacaklar</h1>
        <p className="text-sm md:text-base text-muted-foreground mt-1">
          Cari hesap yönetimi ve alacak takibi
        </p>
      </div>

      {filteredAccounts.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <Users className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">
                Henüz cari hesabı aktif müşteri yok
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="text-left p-4 font-semibold text-sm">Müşteri</th>
                    <th className="text-left p-4 font-semibold text-sm">E-posta</th>
                    <th className="text-left p-4 font-semibold text-sm">Telefon</th>
                    <th className="text-left p-4 font-semibold text-sm">Tip</th>
                    <th className="text-right p-4 font-semibold text-sm">Toplam Borç</th>
                    <th className="text-right p-4 font-semibold text-sm">Tahsil Edilen</th>
                    <th className="text-right p-4 font-semibold text-sm">Kalan Borç</th>
                    <th className="text-center p-4 font-semibold text-sm">İşlemler</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAccounts.map((account) => {
                    return (
                      <tr
                        key={account.customer.id}
                        className={`border-b hover:bg-muted/30 transition-colors ${
                          account.remainingDebt > 0 ? 'bg-orange-50/30' : 'bg-green-50/30'
                        }`}
                      >
                        <td className="p-4">
                          <span className="font-medium">
                            {account.customer.fullName || account.customer.companyName}
                          </span>
                        </td>
                        <td className="p-4 text-sm text-muted-foreground">
                          {account.customer.email}
                        </td>
                        <td className="p-4 text-sm text-muted-foreground">
                          {account.customer.phone || '-'}
                        </td>
                        <td className="p-4">
                          <span className="text-xs px-2 py-1 rounded-full bg-muted">
                            {account.customer.type === 'INDIVIDUAL' ? 'Bireysel' : 'Kurumsal'}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <span className="font-semibold text-blue-600">
                            {Number(account.totalDebt).toFixed(2)} ₺
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <span className="font-semibold text-green-600">
                            {Number(account.totalPaid).toFixed(2)} ₺
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <span
                            className={`font-semibold ${
                              account.remainingDebt > 0 ? 'text-orange-600' : 'text-green-600'
                            }`}
                          >
                            {Number(account.remainingDebt).toFixed(2)} ₺
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center justify-center gap-2">
                            <Button
                              onClick={() => openActionDialog(account)}
                              size="sm"
                              variant="default"
                            >
                              İşlem Yap
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Action Dialog */}
      <Dialog open={actionDialogOpen} onOpenChange={setActionDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>İşlem Seçin</DialogTitle>
            <DialogDescription>
              {selectedAccount && (
                <span>
                  {selectedAccount.customer.fullName || selectedAccount.customer.companyName} için işlem seçin
                </span>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 mt-4">
            <Button
              onClick={openPaymentDialog}
              className="w-full justify-start"
              variant="outline"
              size="lg"
            >
              <Plus className="h-5 w-5 mr-3" />
              <div className="text-left">
                <div className="font-semibold">Tahsilat Ekle</div>
                <div className="text-xs text-muted-foreground">Yeni tahsilat kaydı oluştur</div>
              </div>
            </Button>
            <Button
              onClick={openHistoryDialog}
              className="w-full justify-start"
              variant="outline"
              size="lg"
            >
              <FileText className="h-5 w-5 mr-3" />
              <div className="text-left">
                <div className="font-semibold">Cari Geçmiş</div>
                <div className="text-xs text-muted-foreground">Tahsilat geçmişini görüntüle</div>
              </div>
            </Button>
          </div>
          <div className="flex justify-end pt-4 border-t">
            <Button
              variant="outline"
              onClick={() => {
                setActionDialogOpen(false)
                setSelectedAccount(null)
                setSelectedCustomerId(null)
              }}
            >
              İptal
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Payment Dialog */}
      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Tahsilat Ekle</DialogTitle>
            <DialogDescription>
              Müşteriden alınan tahsilat tutarını giriniz
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(handlePaymentSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="amount">Tutar (₺) *</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                {...register('amount', { valueAsNumber: true })}
              />
              {errors.amount && (
                <p className="text-sm text-destructive">{errors.amount.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Not (Opsiyonel)</Label>
              <textarea
                id="notes"
                className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                placeholder="Tahsilat hakkında notlar..."
                {...register('notes')}
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-4">
              <Button type="submit" className="w-full sm:w-auto">Kaydet</Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setPaymentDialogOpen(false)
                  reset()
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

      {/* History Dialog */}
      <Dialog open={historyDialogOpen} onOpenChange={setHistoryDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Cari Geçmiş</DialogTitle>
            <DialogDescription>
              {selectedAccount && (
                <span>
                  {selectedAccount.customer.fullName || selectedAccount.customer.companyName} - Tahsilat Geçmişi
                </span>
              )}
            </DialogDescription>
          </DialogHeader>
          {selectedAccount && (
            <div className="space-y-4 mt-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-muted/50 rounded-lg">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Toplam Borç</p>
                  <p className="text-lg font-bold text-blue-600">
                    {Number(selectedAccount.totalDebt).toFixed(2)} ₺
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Tahsil Edilen</p>
                  <p className="text-lg font-bold text-green-600">
                    {Number(selectedAccount.totalPaid).toFixed(2)} ₺
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Kalan Borç</p>
                  <p className={`text-lg font-bold ${
                    selectedAccount.remainingDebt > 0 ? 'text-orange-600' : 'text-green-600'
                  }`}>
                    {Number(selectedAccount.remainingDebt).toFixed(2)} ₺
                  </p>
                </div>
              </div>
              
              {selectedAccount.payments.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">
                    Henüz tahsilat kaydı bulunmuyor
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold mb-3">Tahsilat Geçmişi</h4>
                  <div className="space-y-2">
                    {selectedAccount.payments.map((payment) => (
                      <div
                        key={payment.id}
                        className="flex items-center justify-between p-3 bg-muted/30 rounded-lg border"
                      >
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center">
                            <DollarSign className="h-5 w-5 text-green-600" />
                          </div>
                          <div>
                            <p className="font-semibold text-green-600">
                              {Number(payment.amount).toFixed(2)} ₺
                            </p>
                            {payment.notes && (
                              <p className="text-xs text-muted-foreground mt-1">
                                {payment.notes}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-muted-foreground">
                            {formatDate(payment.createdAt)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="flex justify-end pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={() => {
                    setHistoryDialogOpen(false)
                    setSelectedAccount(null)
                  }}
                >
                  Kapat
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
