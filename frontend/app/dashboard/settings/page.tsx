'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Settings, Plus, Trash2, User, Shield, Edit, X, Save } from 'lucide-react'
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
} from '@/components/ui/dialog'
import { Checkbox } from '@/components/ui/checkbox'

interface Admin {
  id: string
  email: string
  menuPermissions?: Record<string, boolean> | null
  createdAt: string
}

const adminSchema = z.object({
  email: z.string().email('Geçerli bir e-posta adresi giriniz'),
  password: z.string().min(6, 'Şifre en az 6 karakter olmalıdır'),
})

// Admin menü öğeleri (sadece ADMIN rolü için görünenler)
const adminMenuItems = [
  { key: 'dashboard', title: 'Dashboard' },
  { key: 'operasyon', title: 'Operasyon' },
  { key: 'ilceler', title: 'İlçeler' },
  { key: 'kuryeler', title: 'Kuryeler' },
  { key: 'musteriler', title: 'Müşteriler' },
  { key: 'faturalar', title: 'Faturalar' },
  { key: 'kredi-paketler', title: 'Kredi & Paketler' },
  { key: 'raporlar', title: 'Raporlar' },
  { key: 'cari-alacaklar', title: 'Cari Alacaklar' },
  { key: 'kurye-odemeleri', title: 'Kurye Ödemeleri' },
  { key: 'ayarlar', title: 'Ayarlar' },
]

export default function SettingsPage() {
  const [admins, setAdmins] = useState<Admin[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [permissionsDialogOpen, setPermissionsDialogOpen] = useState(false)
  const [selectedAdmin, setSelectedAdmin] = useState<Admin | null>(null)
  const [menuPermissions, setMenuPermissions] = useState<Record<string, boolean>>({})
  const { toast } = useToast()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<z.infer<typeof adminSchema>>({
    resolver: zodResolver(adminSchema),
  })

  useEffect(() => {
    loadAdmins()
  }, [])

  const loadAdmins = async () => {
    try {
      setIsLoading(true)
      const response = await api.get('/users?role=ADMIN')
      setAdmins(response.data)
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: 'Admin listesi yüklenirken bir hata oluştu',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  const onSubmit = async (data: z.infer<typeof adminSchema>) => {
    try {
      await api.post('/auth/register/admin', {
        ...data,
        role: 'ADMIN',
      })
      toast({
        title: 'Başarılı',
        description: 'Admin kullanıcısı eklendi',
      })
      reset()
      setIsFormOpen(false)
      loadAdmins()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Bir hata oluştu',
        variant: 'destructive',
      })
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Bu admin kullanıcısını silmek istediğinize emin misiniz?')) {
      return
    }

    try {
      await api.delete(`/users/${id}`)
      toast({
        title: 'Başarılı',
        description: 'Admin kullanıcısı silindi',
      })
      loadAdmins()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Bir hata oluştu',
        variant: 'destructive',
      })
    }
  }

  const handleOpenPermissions = (admin: Admin) => {
    setSelectedAdmin(admin)
    // Eğer menuPermissions yoksa, tüm menüleri varsayılan olarak true yap
    const permissions: Record<string, boolean> = {}
    adminMenuItems.forEach(item => {
      permissions[item.key] = admin.menuPermissions?.[item.key] ?? true
    })
    setMenuPermissions(permissions)
    setPermissionsDialogOpen(true)
  }

  const handleSavePermissions = async () => {
    if (!selectedAdmin) return

    try {
      await api.patch(`/users/${selectedAdmin.id}/menu-permissions`, {
        menuPermissions,
      })
      toast({
        title: 'Başarılı',
        description: 'Menü izinleri güncellendi',
      })
      setPermissionsDialogOpen(false)
      setSelectedAdmin(null)
      loadAdmins()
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
      <div>
        <h1 className="text-2xl md:text-3xl font-bold">⚙️ Ayarlar</h1>
        <p className="text-sm md:text-base text-muted-foreground mt-1">
          Sistem ayarları ve admin yönetimi
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
            <div>
              <CardTitle className="flex items-center gap-2 text-base md:text-lg">
                <Shield className="h-5 w-5" />
                Admin Yönetimi
              </CardTitle>
              <CardDescription className="text-xs md:text-sm mt-1">
                Admin kullanıcılarını ekleyin ve menü izinlerini yönetin
              </CardDescription>
            </div>
            <Button 
              onClick={() => setIsFormOpen(!isFormOpen)}
              className="w-full sm:w-auto"
            >
              <Plus className="h-4 w-4 mr-2" />
              {isFormOpen ? 'İptal' : 'Yeni Admin Ekle'}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Add Form */}
          {isFormOpen && (
            <div className="mb-6 p-4 border rounded-lg">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">E-posta *</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="admin@example.com"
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
                <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                  <Button type="submit" className="w-full sm:w-auto">Ekle</Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full sm:w-auto"
                    onClick={() => {
                      setIsFormOpen(false)
                      reset()
                    }}
                  >
                    İptal
                  </Button>
                </div>
              </form>
            </div>
          )}

          {/* Admins List */}
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
                <p className="mt-4 text-muted-foreground">Yükleniyor...</p>
              </div>
            </div>
          ) : admins.length === 0 ? (
            <div className="text-center py-12">
              <User className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Henüz admin yok</h3>
              <p className="text-muted-foreground">
                İlk admin kullanıcısını ekleyin
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {admins.map((admin) => (
                <div
                  key={admin.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border rounded-lg"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <User className="h-5 w-5 text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold break-words">{admin.email}</p>
                      <p className="text-xs sm:text-sm text-muted-foreground">
                        Oluşturulma: {formatDate(admin.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenPermissions(admin)}
                      className="flex-shrink-0"
                    >
                      <Edit className="h-4 w-4 mr-1" />
                      Menü İzinleri
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(admin.id)}
                      className="flex-shrink-0"
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      Sil
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Menu Permissions Dialog */}
      <Dialog open={permissionsDialogOpen} onOpenChange={setPermissionsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Menü İzinleri</DialogTitle>
            <DialogDescription>
              {selectedAdmin?.email} kullanıcısının hangi menüleri görebileceğini belirleyin
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {adminMenuItems.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <Checkbox
                    id={item.key}
                    checked={menuPermissions[item.key] ?? true}
                    onCheckedChange={(checked) => {
                      setMenuPermissions(prev => ({
                        ...prev,
                        [item.key]: checked === true,
                      }))
                    }}
                  />
                  <Label
                    htmlFor={item.key}
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer flex-1"
                  >
                    {item.title}
                  </Label>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button
                variant="outline"
                onClick={() => {
                  setPermissionsDialogOpen(false)
                  setSelectedAdmin(null)
                }}
              >
                <X className="h-4 w-4 mr-2" />
                İptal
              </Button>
              <Button onClick={handleSavePermissions}>
                <Save className="h-4 w-4 mr-2" />
                Kaydet
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
