'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Plus, Edit, Trash2, Truck, Check, X } from 'lucide-react'
import api from '@/lib/api'
import { useToast } from '@/hooks/use-toast'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'

interface Courier {
  id: string
  fullName: string
  phone: string
  isActive: boolean
  earningsPercentage: number
  user: {
    email: string
  }
  _count?: {
    deliveries: number
  }
}

const courierSchema = z.object({
  email: z.string().email('Geçerli bir e-posta adresi giriniz'),
  password: z.string().min(6, 'Şifre en az 6 karakter olmalıdır').optional(),
  fullName: z.string().min(1, 'Ad soyad gereklidir'),
  phone: z.string().min(1, 'Telefon gereklidir'),
  earningsPercentage: z.number().min(0, 'Yüzde 0 veya daha büyük olmalıdır').max(100, 'Yüzde 100\'den fazla olamaz'),
  isActive: z.boolean().optional(),
})

export default function CouriersPage() {
  const [couriers, setCouriers] = useState<Courier[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const { toast } = useToast()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<z.infer<typeof courierSchema>>({
    resolver: zodResolver(courierSchema),
    defaultValues: {
      isActive: true,
      earningsPercentage: 50,
    },
  })

  useEffect(() => {
    loadCouriers()
  }, [])

  const loadCouriers = async () => {
    try {
      setIsLoading(true)
      const response = await api.get('/couriers')
      setCouriers(response.data)
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: 'Kuryeler yüklenirken bir hata oluştu',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  const onSubmit = async (data: z.infer<typeof courierSchema>) => {
    try {
      if (editingId) {
        // Update - only send allowed fields
        const updateData: any = {
          fullName: data.fullName,
          phone: data.phone,
          earningsPercentage: data.earningsPercentage,
          isActive: data.isActive,
        }
        // Only include password if provided
        if (data.password) {
          updateData.password = data.password
        }
        await api.patch(`/couriers/${editingId}`, updateData)
        toast({
          title: 'Başarılı',
          description: 'Kurye güncellendi',
        })
      } else {
        // Create - password required
        if (!data.password) {
          toast({
            title: 'Hata',
            description: 'Şifre gereklidir',
            variant: 'destructive',
          })
          return
        }
        await api.post('/couriers', data)
        toast({
          title: 'Başarılı',
          description: 'Kurye eklendi',
        })
      }
      reset()
      setIsFormOpen(false)
      setEditingId(null)
      loadCouriers()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Bir hata oluştu',
        variant: 'destructive',
      })
    }
  }

  const handleEdit = (courier: Courier) => {
    setEditingId(courier.id)
    reset({
      email: courier.user.email,
      fullName: courier.fullName,
      phone: courier.phone,
      earningsPercentage: courier.earningsPercentage,
      isActive: courier.isActive,
    })
    setIsFormOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Bu kuryeyi silmek istediğinize emin misiniz?')) {
      return
    }

    try {
      await api.delete(`/couriers/${id}`)
      toast({
        title: 'Başarılı',
        description: 'Kurye silindi',
      })
      loadCouriers()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Bir hata oluştu',
        variant: 'destructive',
      })
    }
  }

  const handleToggleActive = async (id: string) => {
    try {
      await api.patch(`/couriers/${id}/toggle-active`)
      toast({
        title: 'Başarılı',
        description: 'Kurye durumu güncellendi',
      })
      loadCouriers()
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">🚚 Kuryeler</h1>
          <p className="text-sm md:text-base text-muted-foreground mt-1">
            Kurye yönetimi ve kazanç ayarları
          </p>
        </div>
        <Button onClick={() => setIsFormOpen(!isFormOpen)} className="w-full sm:w-auto" size="sm">
          <Plus className="h-4 w-4 mr-2" />
          {isFormOpen ? 'İptal' : 'Yeni Kurye Ekle'}
        </Button>
      </div>

      {/* Add/Edit Form */}
      {isFormOpen && (
        <Card>
          <CardHeader>
            <CardTitle>{editingId ? 'Kurye Düzenle' : 'Yeni Kurye'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {!editingId && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="email">E-posta *</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="ornek@email.com"
                      {...register('email')}
                    />
                    {errors.email && (
                      <p className="text-sm text-destructive">{errors.email.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">Şifre *</Label>
                    <Input
                      id="password"
                      type="password"
                      placeholder="••••••"
                      {...register('password')}
                    />
                    {errors.password && (
                      <p className="text-sm text-destructive">{errors.password.message}</p>
                    )}
                  </div>
                </>
              )}
              <div className="space-y-2">
                <Label htmlFor="fullName">Ad Soyad *</Label>
                <Input
                  id="fullName"
                  placeholder="Ad Soyad"
                  {...register('fullName')}
                />
                {errors.fullName && (
                  <p className="text-sm text-destructive">{errors.fullName.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Telefon *</Label>
                <Input
                  id="phone"
                  placeholder="0555 555 55 55"
                  {...register('phone')}
                />
                {errors.phone && (
                  <p className="text-sm text-destructive">{errors.phone.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="earningsPercentage">
                  Teslimat Gelirinden Kazanç Oranı (%) *
                  <span className="text-xs text-muted-foreground ml-2">
                    (Her teslimat ücretinden % kaçı kuryeye ait)
                  </span>
                </Label>
                <Input
                  id="earningsPercentage"
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  placeholder="50"
                  {...register('earningsPercentage', { valueAsNumber: true })}
                />
                {errors.earningsPercentage && (
                  <p className="text-sm text-destructive">{errors.earningsPercentage.message}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Örnek: 50% girildiğinde, 100 ₺ teslimat ücretinden kurye 50 ₺ kazanır
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="isActive"
                  {...register('isActive')}
                  className="rounded border-gray-300"
                />
                <Label htmlFor="isActive" className="cursor-pointer">
                  Aktif
                </Label>
              </div>
              <div className="flex gap-4">
                <Button type="submit">{editingId ? 'Güncelle' : 'Ekle'}</Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsFormOpen(false)
                    setEditingId(null)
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

      {/* Couriers List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Yükleniyor...</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {couriers.map((courier) => (
            <Card key={courier.id}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Truck className="h-5 w-5 text-muted-foreground" />
                    <h3 className="font-semibold text-lg">{courier.fullName}</h3>
                  </div>
                  <span
                    className={`px-2 py-1 rounded text-xs font-medium ${
                      courier.isActive
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {courier.isActive ? 'Aktif' : 'Pasif'}
                  </span>
                </div>
                <div className="space-y-2 mb-4">
                  <p className="text-sm text-muted-foreground">
                    <strong>E-posta:</strong> {courier.user.email}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    <strong>Telefon:</strong> {courier.phone}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    <strong>Kazanç Oranı:</strong> %{Number(courier.earningsPercentage).toFixed(2)}
                    <span className="text-xs text-muted-foreground ml-1">
                      (Teslimat gelirinin %{Number(courier.earningsPercentage).toFixed(2)}'si)
                    </span>
                  </p>
                  {courier._count && (
                    <p className="text-sm text-muted-foreground">
                      <strong>Teslimat Sayısı:</strong> {courier._count.deliveries}
                    </p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEdit(courier)}
                  >
                    <Edit className="h-4 w-4 mr-1" />
                    Düzenle
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleToggleActive(courier.id)}
                  >
                    {courier.isActive ? (
                      <>
                        <X className="h-4 w-4 mr-1" />
                        Pasif Yap
                      </>
                    ) : (
                      <>
                        <Check className="h-4 w-4 mr-1" />
                        Aktif Yap
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(courier.id)}
                  >
                    <Trash2 className="h-4 w-4" />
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
