'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Calendar, MapPin } from 'lucide-react'
import { Input } from '@/components/ui/input'
import api from '@/lib/api'
import { useToast } from '@/hooks/use-toast'

// İstanbul ilçeleri
const istanbulDistricts = [
  'Adalar',
  'Arnavutköy',
  'Ataşehir',
  'Avcılar',
  'Bağcılar',
  'Bahçelievler',
  'Bakırköy',
  'Başakşehir',
  'Bayrampaşa',
  'Beşiktaş',
  'Beykoz',
  'Beylikdüzü',
  'Beyoğlu',
  'Büyükçekmece',
  'Çatalca',
  'Çekmeköy',
  'Esenler',
  'Esenyurt',
  'Eyüpsultan',
  'Fatih',
  'Gaziosmanpaşa',
  'Güngören',
  'Kadıköy',
  'Kağıthane',
  'Kartal',
  'Küçükçekmece',
  'Maltepe',
  'Pendik',
  'Sancaktepe',
  'Sarıyer',
  'Silivri',
  'Sultanbeyli',
  'Sultangazi',
  'Şile',
  'Şişli',
  'Tuzla',
  'Ümraniye',
  'Üsküdar',
  'Zeytinburnu',
]

export default function DistrictReportsPage() {
  const [isLoading, setIsLoading] = useState(true)
  const [districtStats, setDistrictStats] = useState<Record<string, number>>({})
  const [allDeliveries, setAllDeliveries] = useState<any[]>([])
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
    if (allDeliveries.length > 0 && startDate && endDate) {
      filterDataByDateRange()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startDate, endDate, allDeliveries])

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
          return deliveryDate >= start && deliveryDate <= end
        })

        calculateDistrictStats(filtered)
      } else {
        calculateDistrictStats(fetchedDeliveries)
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

  const calculateDistrictStats = (deliveries: any[]) => {
    const stats: Record<string, number> = {}
    
    // Initialize all districts with 0
    istanbulDistricts.forEach(district => {
      stats[district] = 0
    })

    // İptal edilen teslimatları sayımdan çıkar
    const activeDeliveries = deliveries.filter((d: any) => d.status !== 'CANCELLED')

    // Count deliveries by receiver district
    activeDeliveries.forEach((delivery: any) => {
      const district = delivery.receiverDistrict
      if (district && stats.hasOwnProperty(district)) {
        stats[district] = (stats[district] || 0) + 1
      }
    })

    setDistrictStats(stats)
  }

  const filterDataByDateRange = () => {
    if (!startDate || !endDate || allDeliveries.length === 0) return

    const start = new Date(startDate)
    start.setHours(0, 0, 0, 0)
    const end = new Date(endDate)
    end.setHours(23, 59, 59, 999)

    const filtered = allDeliveries.filter((d: any) => {
      const deliveryDate = new Date(d.createdAt)
      return deliveryDate >= start && deliveryDate <= end
    })

    calculateDistrictStats(filtered)
  }

  // Sort districts by delivery count for table
  const sortedDistricts = istanbulDistricts
    .map(district => ({
      name: district,
      count: districtStats[district] || 0,
    }))
    .sort((a, b) => b.count - a.count)

  const totalDeliveries = Object.values(districtStats).reduce((sum, count) => sum + count, 0)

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
          <h1 className="text-2xl md:text-3xl font-bold">📊 İlçe Raporları</h1>
          <p className="text-sm md:text-base text-muted-foreground mt-1">
            İlçe bazlı teslimat dağılımı ve istatistikler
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

      {/* District Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg sm:text-xl">📋 İlçe Bazlı Teslimat Listesi</CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Seçili tarih aralığındaki ilçe bazlı teslimat sayıları
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left p-3 text-xs sm:text-sm font-semibold text-gray-700">Sıra</th>
                  <th className="text-left p-3 text-xs sm:text-sm font-semibold text-gray-700">İlçe Adı</th>
                  <th className="text-right p-3 text-xs sm:text-sm font-semibold text-gray-700">Teslimat Sayısı</th>
                  <th className="text-right p-3 text-xs sm:text-sm font-semibold text-gray-700">Oran (%)</th>
                </tr>
              </thead>
              <tbody>
                {sortedDistricts.map((district, index) => {
                  const percentage = totalDeliveries > 0 
                    ? ((district.count / totalDeliveries) * 100).toFixed(2) 
                    : '0.00'
                  
                  return (
                    <tr
                      key={district.name}
                      className="border-b hover:bg-gray-50 transition-colors"
                    >
                      <td className="p-3 text-xs sm:text-sm text-muted-foreground">
                        {index + 1}
                      </td>
                      <td className="p-3 text-xs sm:text-sm font-medium">
                        <div className="flex items-center gap-2">
                          <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-blue-600" />
                          {district.name}
                        </div>
                      </td>
                      <td className="p-3 text-xs sm:text-sm text-right font-semibold">
                        {district.count}
                      </td>
                      <td className="p-3 text-xs sm:text-sm text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-24 sm:w-32 bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-blue-600 h-2 rounded-full transition-all"
                              style={{ width: `${percentage}%` }}
                            ></div>
                          </div>
                          <span className="text-muted-foreground min-w-[3rem] text-right">
                            {percentage}%
                          </span>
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
    </div>
  )
}
