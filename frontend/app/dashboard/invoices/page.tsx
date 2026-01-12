'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { FileText, Download, Upload, Plus, Package, X } from 'lucide-react'
import api from '@/lib/api'
import { useToast } from '@/hooks/use-toast'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'

interface Invoice {
  id: string
  invoiceNumber: string
  amount: number
  createdAt: string
  customer?: {
    fullName?: string
    companyName?: string
    user: {
      email: string
    }
  }
  deliveries?: Array<{
    id: string
    receiverName: string
    deliveryFee: number
  }>
}

interface Delivery {
  id: string
  receiverName: string
  receiverDistrict: string
  deliveryFee: number
  status: string
  createdAt: string
}

const invoiceSchema = z.object({
  customerId: z.string().min(1, 'Müşteri seçilmelidir'),
  amount: z.number().min(0.01, 'Tutar 0.01 veya daha büyük olmalıdır'),
  file: z.any().refine((files) => {
    if (typeof FileList !== 'undefined') {
      return files instanceof FileList && files.length > 0
    }
    return files && files.length > 0
  }, 'PDF dosyası gereklidir'),
  deliveryIds: z.array(z.string()).optional(),
})

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [customers, setCustomers] = useState<any[]>([])
  const [uninvoicedDeliveries, setUninvoicedDeliveries] = useState<Delivery[]>([])
  const [selectedDeliveryIds, setSelectedDeliveryIds] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [userRole, setUserRole] = useState<string>('')
  const { toast } = useToast()

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<z.infer<typeof invoiceSchema>>({
    resolver: zodResolver(invoiceSchema),
  })

  const watchedCustomerId = watch('customerId')

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    if (watchedCustomerId) {
      loadUninvoicedDeliveries(watchedCustomerId)
    } else {
      setUninvoicedDeliveries([])
      setSelectedDeliveryIds([])
    }
  }, [watchedCustomerId])

  const loadData = async () => {
    try {
      setIsLoading(true)
      
      // Get user role
      const userRes = await api.get('/auth/me')
      const role = userRes.data.user?.role || userRes.data.role || ''
      setUserRole(role)

      // Load invoices
      const invoicesRes = await api.get('/invoices')
      setInvoices(invoicesRes.data)

      // Load customers if admin
      if (role === 'ADMIN') {
        const customersRes = await api.get('/customers?page=1&limit=200')
        // Handle paginated response
        const customersData = customersRes.data?.data || customersRes.data || []
        setCustomers(Array.isArray(customersData) ? customersData : [])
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

  const loadUninvoicedDeliveries = async (customerId: string) => {
    try {
      const response = await api.get(`/deliveries/uninvoiced/${customerId}`)
      setUninvoicedDeliveries(response.data)
    } catch (error: any) {
      console.error('Error loading uninvoiced deliveries:', error)
      setUninvoicedDeliveries([])
    }
  }

  const toggleDeliverySelection = (deliveryId: string) => {
    setSelectedDeliveryIds(prev => {
      if (prev.includes(deliveryId)) {
        const updated = prev.filter(id => id !== deliveryId)
        setValue('deliveryIds', updated)
        return updated
      } else {
        const updated = [...prev, deliveryId]
        setValue('deliveryIds', updated)
        return updated
      }
    })
  }

  const onSubmit = async (data: z.infer<typeof invoiceSchema>) => {
    try {
      const formData = new FormData()
      formData.append('customerId', data.customerId)
      formData.append('amount', data.amount.toString())
      
      if (data.deliveryIds && data.deliveryIds.length > 0) {
        formData.append('deliveryIds', JSON.stringify(data.deliveryIds))
      }
      
      if (data.file && data.file.length > 0) {
        formData.append('file', data.file[0])
      }

      await api.post('/invoices', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })
      
      toast({
        title: 'Başarılı',
        description: 'Fatura başarıyla yüklendi',
      })
      
      reset()
      setSelectedDeliveryIds([])
      setIsFormOpen(false)
      loadData()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Fatura yüklenirken bir hata oluştu',
        variant: 'destructive',
      })
    }
  }

  const handleDownload = async (invoiceId: string) => {
    try {
      const response = await api.get(`/invoices/${invoiceId}/download`, {
        responseType: 'blob',
      })
      
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `invoice-${invoiceId}.pdf`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      
      toast({
        title: 'Başarılı',
        description: 'Fatura indirildi',
      })
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: 'Fatura indirilirken bir hata oluştu',
        variant: 'destructive',
      })
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">📄 Faturalar</h1>
          <p className="text-sm md:text-base text-muted-foreground mt-1">
            {userRole === 'ADMIN' && 'Fatura yönetimi ve görüntüleme'}
            {userRole === 'CUSTOMER' && 'Faturalarınızı görüntüleyin ve indirin'}
          </p>
        </div>
        {userRole === 'ADMIN' && (
          <Button 
            onClick={() => setIsFormOpen(!isFormOpen)}
            className="w-full sm:w-auto"
          >
            <Plus className="h-4 w-4 mr-2" />
            {isFormOpen ? 'İptal' : 'Fatura Yükle'}
          </Button>
        )}
      </div>

      {/* Add Form (Admin only) */}
      {isFormOpen && userRole === 'ADMIN' && (
        <Card>
          <CardHeader>
            <CardTitle>Yeni Fatura Yükle</CardTitle>
            <CardDescription>
              PDF formatında fatura yükleyin ve ilgili siparişleri seçin
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="customerId">Müşteri *</Label>
                <select
                  id="customerId"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  {...register('customerId')}
                >
                  <option value="">Müşteri seçin</option>
                  {Array.isArray(customers) && customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.fullName || customer.companyName} - {customer.user?.email || ''}
                    </option>
                  ))}
                </select>
                {errors.customerId && (
                  <p className="text-sm text-destructive">{errors.customerId.message}</p>
                )}
              </div>

              {/* Uninvoiced Deliveries */}
              {watchedCustomerId && uninvoicedDeliveries.length > 0 && (
                <div className="space-y-2">
                  <Label>Fatura Kesilmemiş Siparişler</Label>
                  <div className="border rounded-md p-3 max-h-60 overflow-y-auto space-y-2">
                    {uninvoicedDeliveries.map((delivery) => (
                      <div
                        key={delivery.id}
                        className={`flex items-center justify-between p-2 rounded border cursor-pointer transition-colors ${
                          selectedDeliveryIds.includes(delivery.id)
                            ? 'bg-blue-50 border-blue-300'
                            : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                        }`}
                        onClick={() => toggleDeliverySelection(delivery.id)}
                      >
                        <div className="flex items-center gap-2 flex-1">
                          <input
                            type="checkbox"
                            checked={selectedDeliveryIds.includes(delivery.id)}
                            onChange={() => toggleDeliverySelection(delivery.id)}
                            className="rounded border-gray-300"
                          />
                          <Package className="h-4 w-4 text-muted-foreground" />
                          <div className="flex-1">
                            <p className="text-sm font-medium">
                              {delivery.receiverName} - {delivery.receiverDistrict}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Ücret: {Number(delivery.deliveryFee).toFixed(2)} ₺
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Bu siparişler için fatura kesilmemiş. İstediğiniz siparişleri seçebilirsiniz.
                  </p>
                </div>
              )}

              {watchedCustomerId && uninvoicedDeliveries.length === 0 && (
                <div className="p-3 bg-gray-50 border rounded-md">
                  <p className="text-sm text-muted-foreground">
                    Bu müşteri için fatura kesilmemiş sipariş bulunmuyor.
                  </p>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="amount">Tutar (₺) *</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  {...register('amount', { valueAsNumber: true })}
                />
                {errors.amount && (
                  <p className="text-sm text-destructive">{errors.amount.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="file">Fatura Dosyası (PDF) *</Label>
                <Input
                  id="file"
                  type="file"
                  accept=".pdf"
                  {...register('file')}
                />
                {errors.file && (
                  <p className="text-sm text-destructive">{errors.file.message as string}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Sadece PDF formatında dosya yükleyebilirsiniz
                </p>
              </div>

              <div className="flex gap-4">
                <Button type="submit">
                  <Upload className="h-4 w-4 mr-2" />
                  Yükle
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsFormOpen(false)
                    setSelectedDeliveryIds([])
                    reset()
                  }}
                >
                  İptal
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Invoices List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Yükleniyor...</p>
          </div>
        </div>
      ) : invoices.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Henüz fatura yok</h3>
            <p className="text-muted-foreground text-center">
              {userRole === 'ADMIN' && 'Henüz fatura yüklenmemiş'}
              {userRole === 'CUSTOMER' && 'Size ait fatura bulunmuyor'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {invoices.map((invoice) => (
            <Card key={invoice.id}>
              <CardContent className="pt-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <FileText className="h-5 w-5 text-muted-foreground" />
                      <h3 className="font-semibold text-lg">{invoice.invoiceNumber}</h3>
                    </div>
                    <p className="text-sm text-muted-foreground mb-1">
                      <strong>Tutar:</strong> {Number(invoice.amount).toFixed(2)} ₺
                    </p>
                    <p className="text-sm text-muted-foreground mb-1">
                      <strong>Tarih:</strong> {formatDate(invoice.createdAt)}
                    </p>
                    {userRole === 'ADMIN' && invoice.customer && (
                      <p className="text-sm text-muted-foreground mb-1">
                        <strong>Müşteri:</strong>{' '}
                        {invoice.customer.fullName || invoice.customer.companyName} -{' '}
                        {invoice.customer.user.email}
                      </p>
                    )}
                    {invoice.deliveries && invoice.deliveries.length > 0 && (
                      <p className="text-sm text-muted-foreground">
                        <strong>İlgili Siparişler:</strong> {invoice.deliveries.length} adet
                      </p>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => handleDownload(invoice.id)}
                    className="w-full sm:w-auto"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    İndir
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
