'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Package, Download, Calendar, TrendingUp, CheckCircle, XCircle, FileText, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import api from '@/lib/api'
import { useToast } from '@/hooks/use-toast'

export default function DeliveryReportsPage() {
  const [isLoading, setIsLoading] = useState(true)
  const [stats, setStats] = useState<any>({})
  const [deliveries, setDeliveries] = useState<any[]>([])
  const [allDeliveries, setAllDeliveries] = useState<any[]>([]) // Tüm teslimatlar (filtrelenmemiş)
  const { toast } = useToast()

  // Default: Son 1 ay
  const getDefaultDates = () => {
    const endDate = new Date()
    const startDate = new Date()
    startDate.setMonth(startDate.getMonth() - 1)
    
    return {
      start: startDate.toISOString().split('T')[0],
      end: endDate.toISOString().split('T')[0],
    }
  }

  const defaultDates = getDefaultDates()
  const [startDate, setStartDate] = useState<string>(defaultDates.start)
  const [endDate, setEndDate] = useState<string>(defaultDates.end)
  const [searchTerm, setSearchTerm] = useState('')
  const [searchInput, setSearchInput] = useState('')

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    if (allDeliveries.length > 0 && startDate && endDate) {
      filterDataByDateRange()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startDate, endDate, allDeliveries, searchTerm])

  const loadData = async () => {
    try {
      setIsLoading(true)
      const response = await api.get('/deliveries')
      const fetchedDeliveries = response.data
      setAllDeliveries(fetchedDeliveries)
      
      // Filter immediately after loading with default dates
      if (startDate && endDate) {
        const start = new Date(startDate)
        start.setHours(0, 0, 0, 0)
        const end = new Date(endDate)
        end.setHours(23, 59, 59, 999)

        const filtered = fetchedDeliveries.filter((d: any) => {
          const deliveryDate = new Date(d.createdAt)
          const isInDateRange = deliveryDate >= start && deliveryDate <= end
          
          if (!isInDateRange) return false
          
          // If search term is provided, filter by Sipariş No or Gönderici
          if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase().trim()
            const orderNo = d.id.slice(0, 8).toLowerCase()
            const senderName = (d.senderName || '').toLowerCase()
            
            return orderNo.includes(searchLower) || senderName.includes(searchLower)
          }
          
          return true
        })

        calculateStats(filtered)
        setDeliveries(filtered)
      } else {
        calculateStats(fetchedDeliveries)
        setDeliveries(fetchedDeliveries)
      }
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: 'Rapor verileri yüklenirken bir hata oluştu',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  const calculateStats = (filteredDeliveries: any[]) => {
    const total = filteredDeliveries.length
    const delivered = filteredDeliveries.filter((d: any) => d.status === 'DELIVERED').length
    const cancelled = filteredDeliveries.filter((d: any) => d.status === 'CANCELLED').length
    const pending = filteredDeliveries.filter((d: any) => 
      ['PLANNED', 'ASSIGNED_TO_COURIER', 'GOING_TO_SENDER', 'GOING_TO_RECEIVER'].includes(d.status)
    ).length
    
    // İptal edilen teslimatları gelir hesaplamasından çıkar
    const activeDeliveries = filteredDeliveries.filter((d: any) => d.status !== 'CANCELLED')
    
    const totalRevenue = activeDeliveries.reduce((sum: number, d: any) => {
      return sum + Number(d.deliveryFee || 0)
    }, 0)

    // Ödeme yöntemi istatistiklerinde de iptal edilenleri hariç tut
    const creditPayments = activeDeliveries.filter((d: any) => d.paymentMethod === 'CREDIT').length
    const bankPayments = activeDeliveries.filter((d: any) => d.paymentMethod === 'BANK_TRANSFER').length
    const currentAccountPayments = activeDeliveries.filter((d: any) => d.paymentMethod === 'CURRENT_ACCOUNT').length

    setStats({
      total,
      delivered,
      cancelled,
      pending,
      totalRevenue,
      creditPayments,
      bankPayments,
      currentAccountPayments,
      deliveryRate: total > 0 ? ((delivered / total) * 100).toFixed(2) : 0,
    })
  }

  const filterDataByDateRange = () => {
    if (!startDate || !endDate || allDeliveries.length === 0) return

    const start = new Date(startDate)
    start.setHours(0, 0, 0, 0)
    const end = new Date(endDate)
    end.setHours(23, 59, 59, 999)

    // Filter deliveries by date range (based on createdAt) and search term
    const filtered = allDeliveries.filter((d: any) => {
      const deliveryDate = new Date(d.createdAt)
      const isInDateRange = deliveryDate >= start && deliveryDate <= end
      
      if (!isInDateRange) return false
      
      // If search term is provided, filter by Sipariş No or Gönderici
      if (searchTerm.trim()) {
        const searchLower = searchTerm.toLowerCase().trim()
        const orderNo = d.id.slice(0, 8).toLowerCase()
        const senderName = (d.senderName || '').toLowerCase()
        
        return orderNo.includes(searchLower) || senderName.includes(searchLower)
      }
      
      return true
    })

    calculateStats(filtered)
    setDeliveries(filtered)
  }

  const handleSearchKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      setSearchTerm(searchInput)
    }
  }

  const handleExportToExcel = () => {
    try {
      // CSV header
      const headers = ['Sipariş No', 'Gönderici', 'İlçe', 'Durum', 'Ödeme Yöntemi', 'Ücret', 'Tarih']
      
      // CSV rows
      const rows = deliveries.map((delivery: any) => {
        const statusLabel =
          delivery.status === 'PLANNED' ? 'Planlandı' :
          delivery.status === 'ASSIGNED_TO_COURIER' ? 'Atandı' :
          delivery.status === 'GOING_TO_SENDER' ? 'Göndericiye Gidiyor' :
          delivery.status === 'GOING_TO_RECEIVER' ? 'Alıcıya Gidiyor' :
          delivery.status === 'DELIVERED' ? 'Teslim Edildi' :
          delivery.status === 'CANCELLED' ? 'İptal Edildi' : ''
        
        const paymentMethodLabel =
          delivery.paymentMethod === 'CREDIT' ? 'Kredi' :
          delivery.paymentMethod === 'BANK_TRANSFER' ? 'Havale/EFT' :
          delivery.paymentMethod === 'CURRENT_ACCOUNT' ? 'Cari' : ''
        
        const formattedDate = new Date(delivery.createdAt).toLocaleDateString('tr-TR', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        })
        
        return [
          `#${delivery.id.slice(0, 8)}`,
          delivery.senderName || '',
          delivery.receiverDistrict || '',
          statusLabel,
          paymentMethodLabel,
          Number(delivery.deliveryFee || 0).toFixed(2),
          formattedDate,
        ]
      })
      
      // Create CSV content
      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${cell.toString().replace(/"/g, '""')}"`).join(','))
      ].join('\n')
      
      // Add UTF-8 BOM for Excel compatibility
      const BOM = '\uFEFF'
      const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' })
      
      // Create download link
      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)
      link.setAttribute('href', url)
      
      // Generate filename with date range
      const startDateStr = startDate ? new Date(startDate).toLocaleDateString('tr-TR').replace(/\//g, '-') : ''
      const endDateStr = endDate ? new Date(endDate).toLocaleDateString('tr-TR').replace(/\//g, '-') : ''
      const filename = `teslimat-raporlari${startDateStr && endDateStr ? `_${startDateStr}_${endDateStr}` : ''}.csv`
      
      link.setAttribute('download', filename)
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      
      toast({
        title: 'Başarılı',
        description: 'Excel dosyası indirildi',
      })
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: 'Excel dosyası oluşturulurken bir hata oluştu',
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">📊 Teslimat Raporları</h1>
          <p className="text-sm md:text-base text-muted-foreground mt-1">
            Teslimat istatistikleri ve detaylı raporlar
          </p>
        </div>
        
        {/* Date Range Filter - Compact */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 text-xs sm:text-sm text-muted-foreground">
            <Calendar className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span className="font-medium">Tarih:</span>
          </div>
          <div className="flex items-center gap-2">
            <Input
              id="startDate"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-8 sm:h-9 w-auto text-xs sm:text-sm px-2 sm:px-3"
            />
            <span className="text-xs text-muted-foreground">-</span>
            <Input
              id="endDate"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-8 sm:h-9 w-auto text-xs sm:text-sm px-2 sm:px-3"
            />
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Toplam Teslimat</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total || 0}</div>
            <p className="text-xs text-muted-foreground">Seçili tarih aralığı</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Teslim Edilen</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.delivered || 0}</div>
            <p className="text-xs text-muted-foreground">
              Başarı oranı: %{stats.deliveryRate || 0}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Bekleyen</CardTitle>
            <TrendingUp className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats.pending || 0}</div>
            <p className="text-xs text-muted-foreground">Devam eden teslimatlar</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Toplam Gelir</CardTitle>
            <TrendingUp className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {Number(stats.totalRevenue || 0).toFixed(2)} ₺
            </div>
            <p className="text-xs text-muted-foreground">Seçili tarih aralığı</p>
          </CardContent>
        </Card>
      </div>

      {/* Payment Method Stats */}
      <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Ödeme Yöntemleri</CardTitle>
            <CardDescription>Kredi, Havale/EFT ve Cari dağılımı</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-green-600">💳</span>
                  <span className="text-sm">Kredi ile Ödeme</span>
                </div>
                <span className="font-semibold">{stats.creditPayments || 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-blue-600">🏦</span>
                  <span className="text-sm">Havale/EFT</span>
                </div>
                <span className="font-semibold">{stats.bankPayments || 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-purple-600" />
                  <span className="text-sm">Cari ile Ödeme</span>
                </div>
                <span className="font-semibold">{stats.currentAccountPayments || 0}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Durum Dağılımı</CardTitle>
            <CardDescription>Teslimat durumları</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span className="text-sm">Teslim Edildi</span>
                </div>
                <span className="font-semibold">{stats.delivered || 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-yellow-600" />
                  <span className="text-sm">Bekleyen</span>
                </div>
                <span className="font-semibold">{stats.pending || 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <XCircle className="h-4 w-4 text-red-600" />
                  <span className="text-sm">İptal Edildi</span>
                </div>
                <span className="font-semibold">{stats.cancelled || 0}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Deliveries */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
              <div>
                <CardTitle className="text-lg sm:text-xl">📦 Teslimatlar</CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  Seçili tarih aralığındaki teslimatlar
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportToExcel}
                className="h-9 px-3 sm:px-4"
                disabled={deliveries.length === 0}
              >
                <Download className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">Excel'e Aktar</span>
                <span className="sm:hidden">Excel</span>
              </Button>
            </div>
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Sipariş No veya Gönderici ara..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyPress={handleSearchKeyPress}
                className="pl-10 h-9 text-sm"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {deliveries.length === 0 ? (
            <div className="text-center py-8">
              <Package className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Henüz teslimat yok</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b bg-gradient-to-r from-blue-50/50 to-purple-50/50">
                    <th className="text-left p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-700">Sipariş No</th>
                    <th className="text-left p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-700">Gönderici</th>
                    <th className="text-left p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-700">Alıcı</th>
                    <th className="text-left p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-700">İlçe</th>
                    <th className="text-left p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-700">Durum</th>
                    <th className="text-left p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-700">Ödeme Yöntemi</th>
                    <th className="text-left p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-700">Ücret</th>
                    <th className="text-left p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-700">Tarih</th>
                  </tr>
                </thead>
                <tbody>
                  {deliveries.map((delivery: any, index: number) => (
                    <tr
                      key={delivery.id}
                      className={`border-b transition-colors hover:bg-gray-50/50 ${
                        index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'
                      } ${
                        delivery.status === 'DELIVERED'
                          ? 'bg-green-50/30 hover:bg-green-50/50'
                          : delivery.status === 'CANCELLED'
                          ? 'bg-red-50/30 hover:bg-red-50/50'
                          : ''
                      }`}
                    >
                      <td className="p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-900">
                        #{delivery.id.slice(0, 8)}
                      </td>
                      <td className="p-3 sm:p-4 text-xs sm:text-sm text-gray-700">
                        {delivery.senderName || '-'}
                      </td>
                      <td className="p-3 sm:p-4 text-xs sm:text-sm text-gray-700">
                        {delivery.receiverName || '-'}
                      </td>
                      <td className="p-3 sm:p-4 text-xs sm:text-sm text-gray-700">
                        {delivery.receiverDistrict || '-'}
                      </td>
                      <td className="p-3 sm:p-4">
                        <span
                          className={`inline-block px-2 py-1 rounded text-xs font-medium ${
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
                      </td>
                      <td className="p-3 sm:p-4 text-xs sm:text-sm">
                        {delivery.paymentMethod === 'CREDIT' && (
                          <span className="flex items-center gap-1 text-green-600">
                            <span>💳</span>
                            <span>Kredi</span>
                          </span>
                        )}
                        {delivery.paymentMethod === 'BANK_TRANSFER' && (
                          <span className="flex items-center gap-1 text-blue-600">
                            <span>🏦</span>
                            <span>Havale/EFT</span>
                          </span>
                        )}
                        {delivery.paymentMethod === 'CURRENT_ACCOUNT' && (
                          <span className="flex items-center gap-1 text-purple-600">
                            <FileText className="h-3 w-3" />
                            <span>Cari</span>
                          </span>
                        )}
                        {!delivery.paymentMethod && <span className="text-muted-foreground">-</span>}
                      </td>
                      <td className="p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-900">
                        {Number(delivery.deliveryFee || 0).toFixed(2)} ₺
                      </td>
                      <td className="p-3 sm:p-4 text-xs sm:text-sm text-gray-700">
                        {new Date(delivery.createdAt).toLocaleDateString('tr-TR', {
                          year: 'numeric',
                          month: '2-digit',
                          day: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
