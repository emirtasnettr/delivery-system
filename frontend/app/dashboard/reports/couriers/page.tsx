'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Truck, TrendingUp, DollarSign, Package, CheckCircle, Calendar, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import api from '@/lib/api'
import { useToast } from '@/hooks/use-toast'

export default function CourierReportsPage() {
  const [isLoading, setIsLoading] = useState(true)
  const [couriers, setCouriers] = useState<any[]>([])
  const [stats, setStats] = useState<any>({})
  const [allDeliveries, setAllDeliveries] = useState<any[]>([])
  const [allCouriers, setAllCouriers] = useState<any[]>([])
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

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    if (allDeliveries.length > 0 && allCouriers.length > 0 && startDate && endDate) {
      filterDataByDateRange()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startDate, endDate, allDeliveries, allCouriers])

  const calculateCourierStats = (couriersData: any[], deliveriesData: any[]) => {
    // Calculate courier statistics
    const activeCouriers = couriersData.filter((c: any) => c.isActive).length
    
    // Calculate earnings for each courier
    const courierStats = couriersData.map((courier: any) => {
      const courierDeliveries = deliveriesData.filter((d: any) => d.courierId === courier.id)
      const delivered = courierDeliveries.filter((d: any) => d.status === 'DELIVERED').length
      const cancelled = courierDeliveries.filter((d: any) => d.status === 'CANCELLED').length
      
      // Get earnings for this courier
      const totalEarnings = courierDeliveries
        .filter((d: any) => d.status === 'DELIVERED')
        .reduce((sum: number, d: any) => {
          // Estimate earnings (deliveryFee * earningsPercentage / 100)
          const earningsPercentage = Number(courier.earningsPercentage || 50)
          return sum + (Number(d.deliveryFee || 0) * (earningsPercentage / 100))
        }, 0)

      return {
        ...courier,
        totalDeliveries: courierDeliveries.length,
        deliveredDeliveries: delivered,
        cancelledDeliveries: cancelled,
        estimatedEarnings: totalEarnings,
      }
    })

    setCouriers(courierStats)
    
    // Overall stats
    const totalEarnings = courierStats.reduce((sum: number, c: any) => sum + c.estimatedEarnings, 0)
    const totalDeliveries = courierStats.reduce((sum: number, c: any) => sum + c.deliveredDeliveries, 0)

    setStats({
      totalCouriers: couriersData.length,
      activeCouriers,
      totalEarnings,
      totalDeliveries,
      averageDeliveriesPerCourier: activeCouriers > 0 
        ? (totalDeliveries / activeCouriers).toFixed(1) 
        : 0,
    })
  }

  const loadData = async () => {
    try {
      setIsLoading(true)
      const [couriersRes, deliveriesRes] = await Promise.all([
        api.get('/couriers'),
        api.get('/deliveries'),
      ])

      const fetchedCouriers = couriersRes.data
      const fetchedDeliveries = deliveriesRes.data

      setAllCouriers(fetchedCouriers)
      setAllDeliveries(fetchedDeliveries)

      // Filter immediately after loading with default dates
      if (startDate && endDate) {
        const start = new Date(startDate)
        start.setHours(0, 0, 0, 0)
        const end = new Date(endDate)
        end.setHours(23, 59, 59, 999)

        const filteredDeliveries = fetchedDeliveries.filter((d: any) => {
          const deliveryDate = new Date(d.createdAt)
          return deliveryDate >= start && deliveryDate <= end
        })

        calculateCourierStats(fetchedCouriers, filteredDeliveries)
      } else {
        calculateCourierStats(fetchedCouriers, fetchedDeliveries)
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

  const filterDataByDateRange = () => {
    if (!startDate || !endDate || allDeliveries.length === 0 || allCouriers.length === 0) return

    const start = new Date(startDate)
    start.setHours(0, 0, 0, 0)
    const end = new Date(endDate)
    end.setHours(23, 59, 59, 999)

    // Filter deliveries by date range (based on createdAt)
    const filteredDeliveries = allDeliveries.filter((d: any) => {
      const deliveryDate = new Date(d.createdAt)
      return deliveryDate >= start && deliveryDate <= end
    })

    calculateCourierStats(allCouriers, filteredDeliveries)
  }

  const handleExportToExcel = () => {
    try {
      // CSV header
      const headers = ['Kurye Adı', 'E-posta', 'Telefon Numarası', 'Teslim Edilen', 'İptal Edilen', 'Tahmini Kazanç', 'Durum']
      
      // CSV rows
      const rows = couriers
        .sort((a, b) => b.deliveredDeliveries - a.deliveredDeliveries)
        .map((courier: any) => {
          const statusLabel = courier.isActive ? 'Aktif' : 'Pasif'
          
          return [
            courier.fullName || '',
            courier.user?.email || '',
            courier.phone || '',
            (courier.deliveredDeliveries || 0).toString(),
            (courier.cancelledDeliveries || 0).toString(),
            Number(courier.estimatedEarnings || 0).toFixed(2),
            statusLabel,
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
      const filename = `kurye-raporlari${startDateStr && endDateStr ? `_${startDateStr}_${endDateStr}` : ''}.csv`
      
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
          <h1 className="text-2xl md:text-3xl font-bold">📊 Kurye Raporları</h1>
          <p className="text-sm md:text-base text-muted-foreground mt-1">
            Kurye performans istatistikleri ve detaylı raporlar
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
            <CardTitle className="text-sm font-medium">Toplam Kurye</CardTitle>
            <Truck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalCouriers || 0}</div>
            <p className="text-xs text-muted-foreground">
              {stats.activeCouriers || 0} aktif
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Toplam Teslimat</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalDeliveries || 0}</div>
            <p className="text-xs text-muted-foreground">
              Ortalama: {stats.averageDeliveriesPerCourier || 0} / kurye
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Toplam Kazanç</CardTitle>
            <DollarSign className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {Number(stats.totalEarnings || 0).toFixed(2)} ₺
            </div>
            <p className="text-xs text-muted-foreground">Tahmini toplam kazanç</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ortalama Kazanç</CardTitle>
            <TrendingUp className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {stats.activeCouriers > 0 
                ? Number(stats.totalEarnings / stats.activeCouriers || 0).toFixed(2) 
                : '0.00'} ₺
            </div>
            <p className="text-xs text-muted-foreground">Kurye başına</p>
          </CardContent>
        </Card>
      </div>

      {/* Courier Performance List */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
            <div>
              <CardTitle className="text-lg sm:text-xl">🚚 Kurye Performansı</CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                Kuryelerin teslimat ve kazanç istatistikleri
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportToExcel}
              className="h-9 px-3 sm:px-4"
              disabled={couriers.length === 0}
            >
              <Download className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Excel'e Aktar</span>
              <span className="sm:hidden">Excel</span>
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {couriers.length === 0 ? (
            <div className="text-center py-8">
              <Truck className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Henüz kurye yok</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b bg-gradient-to-r from-blue-50/50 to-purple-50/50">
                    <th className="text-left p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-700">Kurye Adı</th>
                    <th className="text-left p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-700">E-posta</th>
                    <th className="text-left p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-700">Telefon Numarası</th>
                    <th className="text-left p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-700">Kazanç Oranı</th>
                    <th className="text-left p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-700">Teslim Edilen</th>
                    <th className="text-left p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-700">İptal Edilen Teslimat</th>
                    <th className="text-left p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-700">Tahmini Kazanç</th>
                    <th className="text-left p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-700">Durum</th>
                  </tr>
                </thead>
                <tbody>
                  {couriers
                    .sort((a, b) => b.deliveredDeliveries - a.deliveredDeliveries)
                    .map((courier: any, index: number) => (
                      <tr
                        key={courier.id}
                        className={`border-b transition-colors hover:bg-gray-50/50 ${
                          index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'
                        }`}
                      >
                        <td className="p-3 sm:p-4 text-xs sm:text-sm font-semibold text-gray-900">
                          {courier.fullName}
                        </td>
                        <td className="p-3 sm:p-4 text-xs sm:text-sm text-gray-700">
                          {courier.user?.email || '-'}
                        </td>
                        <td className="p-3 sm:p-4 text-xs sm:text-sm text-gray-700">
                          {courier.phone || '-'}
                        </td>
                        <td className="p-3 sm:p-4 text-xs sm:text-sm text-gray-700">
                          %{Number(courier.earningsPercentage || 50).toFixed(2)}
                        </td>
                        <td className="p-3 sm:p-4 text-xs sm:text-sm font-semibold text-green-600">
                          {courier.deliveredDeliveries || 0}
                        </td>
                        <td className="p-3 sm:p-4 text-xs sm:text-sm font-semibold text-red-600">
                          {courier.cancelledDeliveries || 0}
                        </td>
                        <td className="p-3 sm:p-4 text-xs sm:text-sm font-semibold text-blue-600">
                          {Number(courier.estimatedEarnings || 0).toFixed(2)} ₺
                        </td>
                        <td className="p-3 sm:p-4">
                          <span
                            className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                              courier.isActive
                                ? 'bg-green-100 text-green-800'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {courier.isActive ? 'Aktif' : 'Pasif'}
                          </span>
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
