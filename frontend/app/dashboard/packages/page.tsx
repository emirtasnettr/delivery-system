'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CreditCard, Check, X, Package } from 'lucide-react'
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
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface PackageRequest {
  id: string
  packageType: string
  status: string
  creditAmount: number
  bonusAmount: number
  createdAt: string
  customer?: {
    fullName?: string
    companyName?: string
    user: {
      email: string
    }
  }
}

const packageRequestSchema = z.object({
  packageType: z.enum(['CREDIT_10000', 'CREDIT_25000', 'CREDIT_50000']),
  notes: z.string().optional(),
})

const packages = {
  CREDIT_10000: {
    name: '10.000 TL Kredi Paketi',
    credit: 10000,
    bonus: 300,
    description: '10.000 TL kredi + 300 TL hediye',
  },
  CREDIT_25000: {
    name: '25.000 TL Kredi Paketi',
    credit: 25000,
    bonus: 650,
    description: '25.000 TL kredi + 650 TL hediye',
  },
  CREDIT_50000: {
    name: '50.000 TL Kredi Paketi',
    credit: 50000,
    bonus: 1500,
    description: '50.000 TL kredi + 1.500 TL hediye',
  },
}

export default function PackagesPage() {
  const [packageRequests, setPackageRequests] = useState<PackageRequest[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [userRole, setUserRole] = useState<string>('')
  const [requestDialogOpen, setRequestDialogOpen] = useState(false)
  const { toast } = useToast()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<z.infer<typeof packageRequestSchema>>({
    resolver: zodResolver(packageRequestSchema),
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setIsLoading(true)
      
      // Get user role
      const userRes = await api.get('/auth/me')
      const role = userRes.data.user?.role || userRes.data.role || ''
      setUserRole(role)

      // Load package requests
      if (role === 'ADMIN') {
        const response = await api.get('/packages')
        setPackageRequests(response.data)
      } else {
        const response = await api.get('/packages/me')
        setPackageRequests(response.data)
      }
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: 'Veriler yüklenirken bir hata oluştu',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  const onSubmitRequest = async (data: z.infer<typeof packageRequestSchema>) => {
    try {
      await api.post('/packages', data)
      toast({
        title: 'Başarılı',
        description: 'Paket satın alma talebi oluşturuldu. Admin onayı bekleniyor.',
      })
      setRequestDialogOpen(false)
      reset()
      loadData()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Bir hata oluştu',
        variant: 'destructive',
      })
    }
  }

  const handleApprove = async (id: string) => {
    try {
      await api.patch(`/packages/${id}/approve`)
      toast({
        title: 'Başarılı',
        description: 'Paket talebi onaylandı ve kredi eklendi',
      })
      loadData()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Bir hata oluştu',
        variant: 'destructive',
      })
    }
  }

  const handleReject = async (id: string) => {
    if (!confirm('Bu paket talebini reddetmek istediğinize emin misiniz?')) {
      return
    }

    try {
      await api.patch(`/packages/${id}/reject`)
      toast({
        title: 'Başarılı',
        description: 'Paket talebi reddedildi',
      })
      loadData()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Bir hata oluştu',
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

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'Beklemede'
      case 'APPROVED':
        return 'Onaylandı'
      case 'REJECTED':
        return 'Reddedildi'
      default:
        return status
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800'
      case 'APPROVED':
        return 'bg-green-100 text-green-800'
      case 'REJECTED':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">💳 Kredi & Paketler</h1>
          <p className="text-sm md:text-base text-muted-foreground mt-1">
            {userRole === 'ADMIN' && 'Paket taleplerini yönetin ve onaylayın'}
            {userRole === 'CUSTOMER' && 'Kredi paketleri satın alın'}
          </p>
        </div>
        {userRole === 'CUSTOMER' && (
          <Dialog open={requestDialogOpen} onOpenChange={setRequestDialogOpen}>
            <DialogTrigger asChild>
              <Button className="w-full sm:w-auto">
                <CreditCard className="h-4 w-4 mr-2" />
                Paket Satın Al
              </Button>
            </DialogTrigger>
            <DialogContent className="mx-4 md:mx-auto">
              <DialogHeader>
                <DialogTitle>Paket Satın Alma Talebi</DialogTitle>
                <DialogDescription>
                  İstediğiniz paketi seçin. Admin onayından sonra krediniz hesabınıza eklenecek.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit(onSubmitRequest)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="packageType">Paket Seçin *</Label>
                  <select
                    id="packageType"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    {...register('packageType')}
                  >
                    <option value="">Paket seçin</option>
                    {Object.entries(packages).map(([key, pkg]) => (
                      <option key={key} value={key}>
                        {pkg.name} - {pkg.description}
                      </option>
                    ))}
                  </select>
                  {errors.packageType && (
                    <p className="text-sm text-destructive">{errors.packageType.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notes">Notlar (Opsiyonel)</Label>
                  <textarea
                    id="notes"
                    className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    placeholder="Ek notlarınız..."
                    {...register('notes')}
                  />
                </div>
                <div className="flex gap-4">
                  <Button type="submit">Talep Oluştur</Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setRequestDialogOpen(false)
                      reset()
                    }}
                  >
                    İptal
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Available Packages (Customer only) */}
      {userRole === 'CUSTOMER' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {Object.entries(packages).map(([key, pkg]) => (
            <Card key={key}>
              <CardHeader>
                <CardTitle className="text-xl">{pkg.name}</CardTitle>
                <CardDescription>{pkg.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 mb-4">
                  <p className="text-2xl font-bold">{pkg.credit.toLocaleString('tr-TR')} ₺</p>
                  <p className="text-sm text-muted-foreground">
                    + {pkg.bonus.toLocaleString('tr-TR')} ₺ hediye
                  </p>
                </div>
                <Button
                  className="w-full"
                  size="sm"
                  onClick={() => {
                    reset({ packageType: key as any })
                    setRequestDialogOpen(true)
                  }}
                >
                  <Package className="h-4 w-4 mr-2" />
                  Satın Al
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Package Requests List */}
      <div>
        <h2 className="text-xl sm:text-2xl font-semibold mb-3 sm:mb-4">
          {userRole === 'ADMIN' ? 'Paket Talepleri' : 'Taleplerim'}
        </h2>
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
              <p className="mt-4 text-muted-foreground">Yükleniyor...</p>
            </div>
          </div>
        ) : packageRequests.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <CreditCard className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Henüz talep yok</h3>
              <p className="text-muted-foreground text-center">
                {userRole === 'ADMIN' && 'Henüz paket talebi oluşturulmamış'}
                {userRole === 'CUSTOMER' && 'Henüz paket satın alma talebi oluşturmadınız'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {packageRequests.map((request) => {
              const pkg = packages[request.packageType as keyof typeof packages]
              return (
                <Card key={request.id}>
                  <CardContent className="pt-4 sm:pt-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-0">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-semibold text-lg">
                            {pkg?.name || request.packageType}
                          </h3>
                          <span
                            className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(
                              request.status
                            )}`}
                          >
                            {getStatusLabel(request.status)}
                          </span>
                        </div>
                        <div className="space-y-1 mb-2">
                          <p className="text-sm text-muted-foreground">
                            <strong>Kredi:</strong> {Number(request.creditAmount).toLocaleString('tr-TR')} ₺
                          </p>
                          <p className="text-sm text-muted-foreground">
                            <strong>Hediye:</strong> {Number(request.bonusAmount).toLocaleString('tr-TR')} ₺
                          </p>
                          <p className="text-sm text-muted-foreground">
                            <strong>Tarih:</strong> {formatDate(request.createdAt)}
                          </p>
                          {userRole === 'ADMIN' && request.customer && (
                            <p className="text-sm text-muted-foreground">
                              <strong>Müşteri:</strong>{' '}
                              {request.customer.fullName || request.customer.companyName} -{' '}
                              {request.customer.user.email}
                            </p>
                          )}
                        </div>
                      </div>
                      {userRole === 'ADMIN' && request.status === 'PENDING' && (
                        <div className="flex flex-col sm:flex-row gap-2 mt-3 sm:mt-0">
                          <Button
                            variant="outline"
                            onClick={() => handleApprove(request.id)}
                            size="sm"
                            className="w-full sm:w-auto"
                          >
                            <Check className="h-4 w-4 mr-1" />
                            Onayla
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => handleReject(request.id)}
                            size="sm"
                            className="w-full sm:w-auto"
                          >
                            <X className="h-4 w-4 mr-1" />
                            Reddet
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
