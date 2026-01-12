'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { MapPin, Plus, Edit, Trash2, Check } from 'lucide-react'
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

interface Address {
  id: string
  title: string
  addressLine: string
  district: string
  city: string
  postalCode?: string
  isDefault: boolean
  createdAt: string
}

const addressSchema = z.object({
  title: z.string().min(1, 'Başlık gereklidir'),
  addressLine: z.string().min(1, 'Adres gereklidir'),
  district: z.string().min(1, 'İlçe gereklidir'),
  city: z.string().min(1, 'Şehir gereklidir'),
  postalCode: z.string().optional(),
  isDefault: z.boolean().optional(),
})

export default function AddressesPage() {
  const [addresses, setAddresses] = useState<Address[]>([])
  const [districts, setDistricts] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingAddress, setEditingAddress] = useState<Address | null>(null)
  const { toast } = useToast()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<z.infer<typeof addressSchema>>({
    resolver: zodResolver(addressSchema),
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setIsLoading(true)
      const [addressesRes, districtsRes] = await Promise.all([
        api.get('/addresses'),
        api.get('/districts?activeOnly=true'),
      ])
      setAddresses(addressesRes.data)
      setDistricts(districtsRes.data)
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

  const onSubmit = async (data: z.infer<typeof addressSchema>) => {
    try {
      if (editingAddress) {
        await api.patch(`/addresses/${editingAddress.id}`, data)
        toast({
          title: 'Başarılı',
          description: 'Adres güncellendi',
        })
      } else {
        await api.post('/addresses', data)
        toast({
          title: 'Başarılı',
          description: 'Adres eklendi',
        })
      }
      setIsFormOpen(false)
      setEditingAddress(null)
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

  const handleEdit = (address: Address) => {
    setEditingAddress(address)
    reset({
      title: address.title,
      addressLine: address.addressLine,
      district: address.district,
      city: address.city,
      postalCode: address.postalCode || '',
      isDefault: address.isDefault,
    })
    setIsFormOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Bu adresi silmek istediğinize emin misiniz?')) {
      return
    }

    try {
      await api.delete(`/addresses/${id}`)
      toast({
        title: 'Başarılı',
        description: 'Adres silindi',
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

  const handleSetDefault = async (id: string) => {
    try {
      const address = addresses.find((a) => a.id === id)
      if (address) {
        await api.patch(`/addresses/${id}`, {
          ...address,
          isDefault: true,
        })
        toast({
          title: 'Başarılı',
          description: 'Varsayılan adres güncellendi',
        })
        loadData()
      }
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
    })
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">📍 Adreslerim</h1>
          <p className="text-sm md:text-base text-muted-foreground mt-1">
            Kayıtlı adreslerinizi yönetin
          </p>
        </div>
        <Dialog open={isFormOpen} onOpenChange={(open) => {
          setIsFormOpen(open)
          if (!open) {
            setEditingAddress(null)
            reset()
          }
        }}>
          <DialogTrigger asChild>
            <Button 
              onClick={() => {
                setEditingAddress(null)
                reset()
              }}
              className="w-full sm:w-auto"
            >
              <Plus className="h-4 w-4 mr-2" />
              Yeni Adres Ekle
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto mx-4 md:mx-auto">
            <DialogHeader>
              <DialogTitle>
                {editingAddress ? 'Adres Düzenle' : 'Yeni Adres Ekle'}
              </DialogTitle>
              <DialogDescription>
                {editingAddress
                  ? 'Adres bilgilerinizi güncelleyin'
                  : 'Yeni bir adres ekleyin'}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Başlık *</Label>
                <Input
                  id="title"
                  placeholder="Örn: Ev, İş, Depo"
                  {...register('title')}
                />
                {errors.title && (
                  <p className="text-sm text-destructive">{errors.title.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="addressLine">Adres *</Label>
                <textarea
                  id="addressLine"
                  className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  placeholder="Açık adres..."
                  {...register('addressLine')}
                />
                {errors.addressLine && (
                  <p className="text-sm text-destructive">{errors.addressLine.message}</p>
                )}
              </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="district" className="text-sm md:text-base">İlçe *</Label>
                  <select
                    id="district"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm md:text-base"
                    {...register('district')}
                  >
                    <option value="">İlçe seçin</option>
                    {districts.map((district) => (
                      <option key={district.id} value={district.name}>
                        {district.name}
                      </option>
                    ))}
                  </select>
                  {errors.district && (
                    <p className="text-sm text-destructive">{errors.district.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="city">Şehir *</Label>
                  <Input
                    id="city"
                    placeholder="İstanbul"
                    defaultValue="İstanbul"
                    {...register('city')}
                  />
                  {errors.city && (
                    <p className="text-sm text-destructive">{errors.city.message}</p>
                  )}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="postalCode">Posta Kodu</Label>
                <Input
                  id="postalCode"
                  placeholder="34000"
                  {...register('postalCode')}
                />
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="isDefault"
                  className="h-4 w-4"
                  {...register('isDefault')}
                />
                <Label htmlFor="isDefault" className="cursor-pointer">
                  Varsayılan adres olarak ayarla
                </Label>
              </div>
              <div className="flex gap-4 pt-4">
                <Button type="submit">
                  {editingAddress ? 'Güncelle' : 'Ekle'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsFormOpen(false)
                    setEditingAddress(null)
                    reset()
                  }}
                >
                  İptal
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Yükleniyor...</p>
          </div>
        </div>
      ) : addresses.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <MapPin className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Henüz adres yok</h3>
            <p className="text-muted-foreground text-center mb-4">
              İlk adresinizi ekleyerek başlayın
            </p>
            <Button onClick={() => setIsFormOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Adres Ekle
            </Button>
          </CardContent>
        </Card>
        ) : (
        <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
          {addresses.map((address) => (
            <Card key={address.id}>
              <CardHeader>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <CardTitle className="flex items-center gap-2 text-base md:text-lg">
                    <MapPin className="h-5 w-5 text-muted-foreground shrink-0" />
                    <span className="truncate">{address.title}</span>
                  </CardTitle>
                  {address.isDefault && (
                    <span className="px-2 py-1 text-xs font-medium bg-primary/10 text-primary rounded shrink-0">
                      <Check className="h-3 w-3 inline mr-1" />
                      Varsayılan
                    </span>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 mb-4">
                  <p className="text-sm md:text-base break-words">{address.addressLine}</p>
                  <p className="text-xs md:text-sm text-muted-foreground">
                    {address.district}, {address.city}
                    {address.postalCode && ` ${address.postalCode}`}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Eklenme: {formatDate(address.createdAt)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEdit(address)}
                    className="flex-1 sm:flex-none"
                  >
                    <Edit className="h-4 w-4 mr-1" />
                    Düzenle
                  </Button>
                  {!address.isDefault && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleSetDefault(address.id)}
                      className="flex-1 sm:flex-none"
                    >
                      <Check className="h-4 w-4 mr-1" />
                      Varsayılan Yap
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(address.id)}
                    className="flex-1 sm:flex-none"
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    Sil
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
