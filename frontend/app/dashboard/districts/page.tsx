'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Plus, Trash2, MapPin, DollarSign, Edit, TrendingUp, X, Settings } from 'lucide-react'
import api from '@/lib/api'
import { useToast } from '@/hooks/use-toast'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'

interface District {
  id: string
  name: string
  deliveryFee: number
  isActive: boolean
  createdAt: string
}

interface DistrictPrice {
  id: string
  fromDistrict: District
  toDistrict: District
  price: number
  createdAt: string
  updatedAt: string
}

const districtPriceSchema = z.object({
  fromDistrictName: z.string().min(1, 'Başlangıç ilçesi gereklidir'),
  toDistrictName: z.string().min(1, 'Varış ilçesi gereklidir'),
  price: z.number().min(0, 'Fiyat 0 veya daha büyük olmalıdır'),
})

const bulkUpdateSchema = z.object({
  percentage: z.number().min(-100, 'Yüzde -100 ile 1000 arasında olmalıdır').max(1000, 'Yüzde -100 ile 1000 arasında olmalıdır'),
})

export default function DistrictsPage() {
  const [districts, setDistricts] = useState<District[]>([])
  const [districtPrices, setDistrictPrices] = useState<DistrictPrice[]>([])
  const [isPricesLoading, setIsPricesLoading] = useState(false)
  const [isDistrictsLoading, setIsDistrictsLoading] = useState(false)
  const [isPriceFormOpen, setIsPriceFormOpen] = useState(false)
  const [isBulkUpdateOpen, setIsBulkUpdateOpen] = useState(false)
  const [isBulkUpdating, setIsBulkUpdating] = useState(false)
  const [editingPrice, setEditingPrice] = useState<DistrictPrice | null>(null)
  const { toast } = useToast()

  const {
    register: registerPrice,
    handleSubmit: handleSubmitPrice,
    reset: resetPrice,
    formState: { errors: priceErrors },
  } = useForm<z.infer<typeof districtPriceSchema>>({
    resolver: zodResolver(districtPriceSchema),
  })

  const {
    register: registerBulkUpdate,
    handleSubmit: handleSubmitBulkUpdate,
    reset: resetBulkUpdate,
    formState: { errors: bulkUpdateErrors },
  } = useForm<z.infer<typeof bulkUpdateSchema>>({
    resolver: zodResolver(bulkUpdateSchema),
  })

  useEffect(() => {
    loadDistricts()
    loadDistrictPrices()
  }, [])

  const loadDistricts = async () => {
    try {
      setIsDistrictsLoading(true)
      const response = await api.get('/districts')
      setDistricts(response.data)
    } catch (error: any) {
      console.error('Error loading districts:', error)
      toast({
        title: 'Hata',
        description: 'İlçeler yüklenirken bir hata oluştu',
        variant: 'destructive',
      })
    } finally {
      setIsDistrictsLoading(false)
    }
  }

  const handleToggleDistrict = async (districtId: string, currentStatus: boolean) => {
    try {
      await api.patch(`/districts/${districtId}/toggle-active`)
      toast({
        title: 'Başarılı',
        description: `İlçe ${currentStatus ? 'pasif' : 'aktif'} yapıldı`,
      })
      loadDistricts()
      // Fiyatları da yeniden yükle çünkü aktif olmayan ilçeler dropdown'dan kalkmalı
      loadDistrictPrices()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'İlçe durumu güncellenirken bir hata oluştu',
        variant: 'destructive',
      })
    }
  }

  const loadDistrictPrices = async () => {
    try {
      setIsPricesLoading(true)
      const response = await api.get('/districts/prices/all')
      setDistrictPrices(response.data)
    } catch (error: any) {
      console.error('Error loading district prices:', error)
    } finally {
      setIsPricesLoading(false)
    }
  }

  const onSubmitPrice = async (data: z.infer<typeof districtPriceSchema>) => {
    try {
      await api.post('/districts/prices', data)
      toast({
        title: 'Başarılı',
        description: editingPrice ? 'Fiyat güncellendi' : 'İlçeler arası fiyat eklendi',
      })
      resetPrice()
      setIsPriceFormOpen(false)
      setEditingPrice(null)
      loadDistrictPrices()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Bir hata oluştu',
        variant: 'destructive',
      })
    }
  }

  const handleEditPrice = (price: DistrictPrice) => {
    setEditingPrice(price)
    resetPrice({
      fromDistrictName: price.fromDistrict.name,
      toDistrictName: price.toDistrict.name,
      price: Number(price.price),
    })
    setIsPriceFormOpen(true)
  }

  const handleCancelEdit = () => {
    setIsPriceFormOpen(false)
    setEditingPrice(null)
    resetPrice()
  }

  const onSubmitBulkUpdate = async (data: z.infer<typeof bulkUpdateSchema>) => {
    try {
      setIsBulkUpdating(true)
      const response = await api.patch('/districts/prices/bulk-update', {
        percentage: data.percentage,
      })
      toast({
        title: 'Başarılı',
        description: `${response.data.updated} fiyat ${data.percentage > 0 ? 'artırıldı' : 'azaltıldı'} (%${data.percentage})`,
      })
      resetBulkUpdate()
      setIsBulkUpdateOpen(false)
      await loadDistrictPrices()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Toplu güncelleme sırasında bir hata oluştu',
        variant: 'destructive',
      })
    } finally {
      setIsBulkUpdating(false)
    }
  }

  const handleDeletePrice = async (fromDistrictName: string, toDistrictName: string) => {
    if (!confirm('Bu fiyatı silmek istediğinize emin misiniz?')) {
      return
    }

    try {
      await api.delete(`/districts/prices/${fromDistrictName}/${toDistrictName}`)
      toast({
        title: 'Başarılı',
        description: 'Fiyat silindi',
      })
      loadDistrictPrices()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Bir hata oluştu',
        variant: 'destructive',
      })
    }
  }

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Districts Management Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            İlçe Yönetimi
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isDistrictsLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                <p className="mt-2 text-sm text-muted-foreground">Yükleniyor...</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {districts.map((district) => (
                <div
                  key={district.id}
                  className={`flex items-center justify-between p-4 border rounded-lg transition-colors ${
                    district.isActive ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <MapPin className={`h-4 w-4 ${district.isActive ? 'text-green-600' : 'text-gray-400'}`} />
                    <span className={`font-medium ${district.isActive ? 'text-gray-900' : 'text-gray-500'}`}>
                      {district.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-1 rounded ${
                      district.isActive 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-gray-100 text-gray-600'
                    }`}>
                      {district.isActive ? 'Aktif' : 'Pasif'}
                    </span>
                    <Switch
                      checked={district.isActive}
                      onCheckedChange={() => handleToggleDistrict(district.id, district.isActive)}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* District Prices Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-2">
              <DollarSign className="h-6 w-6" />
              İlçeler Arası Fiyatlandırma
            </h1>
            <p className="text-sm md:text-base text-muted-foreground mt-1">
              İlçeler arası teslimat ücretlerini yönetin
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button 
              onClick={() => {
                if (isBulkUpdateOpen) {
                  setIsBulkUpdateOpen(false)
                  resetBulkUpdate()
                } else {
                  setIsBulkUpdateOpen(true)
                  setIsPriceFormOpen(false)
                  handleCancelEdit()
                }
              }}
              className="w-full sm:w-auto"
              variant="outline"
            >
              {isBulkUpdateOpen ? (
                <>
                  <X className="h-4 w-4 mr-2" />
                  İptal
                </>
              ) : (
                <>
                  <TrendingUp className="h-4 w-4 mr-2" />
                  Toplu Fiyat Güncelle
                </>
              )}
            </Button>
            <Button 
              onClick={() => {
                if (isPriceFormOpen) {
                  handleCancelEdit()
                } else {
                  setIsPriceFormOpen(true)
                  setIsBulkUpdateOpen(false)
                  resetBulkUpdate()
                }
              }}
              className="w-full sm:w-auto"
              variant="outline"
            >
              <Plus className="h-4 w-4 mr-2" />
              {isPriceFormOpen ? 'İptal' : 'Yeni Fiyat Ekle'}
            </Button>
          </div>
        </div>

        {/* Bulk Update Form */}
        {isBulkUpdateOpen && (
          <Card className="mb-4 border-blue-200 bg-blue-50/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-blue-600" />
                Toplu Fiyat Güncelleme
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitBulkUpdate(onSubmitBulkUpdate)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="percentage">Fiyat Değişim Yüzdesi (%) *</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="percentage"
                      type="number"
                      step="0.01"
                      placeholder="Örn: 10 (artırma) veya -5 (azaltma)"
                      {...registerBulkUpdate('percentage', { valueAsNumber: true })}
                      className="max-w-xs"
                    />
                    <div className="text-sm text-muted-foreground">
                      <p className="flex items-center gap-1">
                        <span className="text-green-600">+10</span> = %10 artırma
                      </p>
                      <p className="flex items-center gap-1">
                        <span className="text-red-600">-5</span> = %5 azaltma
                      </p>
                    </div>
                  </div>
                  {bulkUpdateErrors.percentage && (
                    <p className="text-sm text-destructive">{bulkUpdateErrors.percentage.message}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Tüm fiyatlar bu yüzdeye göre güncellenecektir. Örnek: 500 TL fiyat +%10 = 550 TL, -%5 = 475 TL
                  </p>
                </div>

                <div className="flex gap-4">
                  <Button 
                    type="submit" 
                    disabled={isBulkUpdating}
                  >
                    {isBulkUpdating ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Güncelleniyor...
                      </>
                    ) : (
                      'Tüm Fiyatları Güncelle'
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsBulkUpdateOpen(false)
                      resetBulkUpdate()
                    }}
                    disabled={isBulkUpdating}
                  >
                    İptal
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Add/Edit Price Form */}
        {isPriceFormOpen && (
          <Card className="mb-4">
            <CardHeader>
              <CardTitle>{editingPrice ? 'Fiyat Düzenle' : 'Yeni Fiyat Ekle'}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitPrice(onSubmitPrice)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="fromDistrictName">Başlangıç İlçesi *</Label>
                    <select
                      id="fromDistrictName"
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      {...registerPrice('fromDistrictName')}
                      disabled={!!editingPrice}
                    >
                      <option value="">Seçiniz</option>
                      {districts.filter(d => d.isActive).map((district) => (
                        <option key={district.id} value={district.name}>
                          {district.name}
                        </option>
                      ))}
                    </select>
                    {priceErrors.fromDistrictName && (
                      <p className="text-sm text-destructive">{priceErrors.fromDistrictName.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="toDistrictName">Varış İlçesi *</Label>
                    <select
                      id="toDistrictName"
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      {...registerPrice('toDistrictName')}
                      disabled={!!editingPrice}
                    >
                      <option value="">Seçiniz</option>
                      {districts.filter(d => d.isActive).map((district) => (
                        <option key={district.id} value={district.name}>
                          {district.name}
                        </option>
                      ))}
                    </select>
                    {priceErrors.toDistrictName && (
                      <p className="text-sm text-destructive">{priceErrors.toDistrictName.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="price">Fiyat (₺) *</Label>
                    <Input
                      id="price"
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      {...registerPrice('price', { valueAsNumber: true })}
                    />
                    {priceErrors.price && (
                      <p className="text-sm text-destructive">{priceErrors.price.message}</p>
                    )}
                  </div>
                </div>

                <div className="flex gap-4">
                  <Button type="submit">{editingPrice ? 'Güncelle' : 'Kaydet'}</Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCancelEdit}
                  >
                    İptal
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* District Prices Table */}
        {isPricesLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
              <p className="mt-4 text-muted-foreground">Yükleniyor...</p>
            </div>
          </div>
        ) : (
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b bg-gray-50">
                      <th className="text-left p-4 font-semibold text-sm text-gray-700">Başlangıç İlçesi</th>
                      <th className="text-left p-4 font-semibold text-sm text-gray-700">Varış İlçesi</th>
                      <th className="text-left p-4 font-semibold text-sm text-gray-700">Fiyat</th>
                      <th className="text-right p-4 font-semibold text-sm text-gray-700">İşlemler</th>
                    </tr>
                  </thead>
                  <tbody>
                    {districtPrices.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center p-8 text-muted-foreground">
                          Henüz fiyat eklenmemiş
                        </td>
                      </tr>
                    ) : (
                      districtPrices.map((price, index) => (
                        <tr 
                          key={price.id} 
                          className={`border-b hover:bg-gray-50 transition-colors ${
                            index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'
                          }`}
                        >
                          <td className="p-4">
                            <div className="flex items-center gap-2">
                              <MapPin className="h-4 w-4 text-muted-foreground" />
                              <span className="font-medium">{price.fromDistrict.name}</span>
                            </div>
                          </td>
                          <td className="p-4">
                            <div className="flex items-center gap-2">
                              <MapPin className="h-4 w-4 text-muted-foreground" />
                              <span className="font-medium">{price.toDistrict.name}</span>
                            </div>
                          </td>
                          <td className="p-4">
                            <span className="font-semibold text-lg">
                              {typeof price.price === 'number' 
                                ? Number(price.price).toFixed(2) 
                                : Number(price.price || 0).toFixed(2)} ₺
                            </span>
                          </td>
                          <td className="p-4">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleEditPrice(price)}
                                className="h-8"
                              >
                                <Edit className="h-3.5 w-3.5 mr-1" />
                                Düzenle
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleDeletePrice(price.fromDistrict.name, price.toDistrict.name)}
                                className="h-8 text-destructive hover:text-destructive"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
    </div>
  )
}
