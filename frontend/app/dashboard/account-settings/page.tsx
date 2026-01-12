'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ArrowLeft, Lock, CheckCircle, XCircle } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import api from '@/lib/api'

const changePasswordSchema = z.object({
  currentPassword: z.string().min(6, 'Mevcut şifre en az 6 karakter olmalıdır'),
  newPassword: z.string().min(6, 'Yeni şifre en az 6 karakter olmalıdır'),
  confirmPassword: z.string().min(6, 'Şifre tekrarı en az 6 karakter olmalıdır'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'Yeni şifreler eşleşmiyor',
  path: ['confirmPassword'],
})

export default function AccountSettingsPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [passwordChanged, setPasswordChanged] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
    watch,
  } = useForm<z.infer<typeof changePasswordSchema>>({
    resolver: zodResolver(changePasswordSchema),
  })

  const newPassword = watch('newPassword')
  const confirmPassword = watch('confirmPassword')

  const getPasswordStrength = (password: string) => {
    if (!password) return { strength: 0, label: '', color: '' }
    
    let strength = 0
    if (password.length >= 6) strength++
    if (password.length >= 8) strength++
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++
    if (/\d/.test(password)) strength++
    if (/[^a-zA-Z\d]/.test(password)) strength++

    if (strength <= 2) return { strength, label: 'Zayıf', color: 'text-red-600' }
    if (strength <= 3) return { strength, label: 'Orta', color: 'text-yellow-600' }
    if (strength <= 4) return { strength, label: 'İyi', color: 'text-blue-600' }
    return { strength, label: 'Güçlü', color: 'text-green-600' }
  }

  const passwordStrength = getPasswordStrength(newPassword || '')

  const onSubmit = async (data: z.infer<typeof changePasswordSchema>) => {
    try {
      setIsLoading(true)
      await api.patch('/auth/change-password', {
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      })
      
      toast({
        title: 'Başarılı',
        description: 'Şifreniz başarıyla değiştirildi',
      })
      
      setPasswordChanged(true)
      reset()
      
      setTimeout(() => {
        setPasswordChanged(false)
      }, 3000)
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Şifre değiştirilirken bir hata oluştu',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center gap-2 sm:gap-4">
        <Link href="/dashboard">
          <Button variant="outline" size="icon" className="shrink-0">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold break-words">Hesap Ayarları</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Şifrenizi değiştirin ve hesap bilgilerinizi yönetin
          </p>
        </div>
      </div>

      {passwordChanged && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-green-600">
              <CheckCircle className="h-5 w-5" />
              <p className="font-medium">Şifreniz başarıyla değiştirildi!</p>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-muted-foreground" />
            <CardTitle>Şifre Değiştir</CardTitle>
          </div>
          <CardDescription>
            Güvenliğiniz için güçlü bir şifre seçin
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="currentPassword">Mevcut Şifre *</Label>
              <Input
                id="currentPassword"
                type="password"
                placeholder="••••••"
                {...register('currentPassword')}
                className={errors.currentPassword ? 'border-red-500' : ''}
              />
              {errors.currentPassword && (
                <p className="text-sm text-destructive">{errors.currentPassword.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="newPassword">Yeni Şifre *</Label>
              <Input
                id="newPassword"
                type="password"
                placeholder="••••••"
                {...register('newPassword')}
                className={errors.newPassword ? 'border-red-500' : ''}
              />
              {errors.newPassword && (
                <p className="text-sm text-destructive">{errors.newPassword.message}</p>
              )}
              {newPassword && (
                <div className="mt-2">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-muted-foreground">Şifre gücü:</span>
                    <span className={`text-xs font-medium ${passwordStrength.color}`}>
                      {passwordStrength.label}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-1.5">
                    <div
                      className={`h-1.5 rounded-full transition-all ${
                        passwordStrength.strength <= 2
                          ? 'bg-red-500'
                          : passwordStrength.strength <= 3
                          ? 'bg-yellow-500'
                          : passwordStrength.strength <= 4
                          ? 'bg-blue-500'
                          : 'bg-green-500'
                      }`}
                      style={{ width: `${(passwordStrength.strength / 5) * 100}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Şifre en az 6 karakter, büyük-küçük harf, rakam ve özel karakter içermelidir
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Yeni Şifre Tekrar *</Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="••••••"
                {...register('confirmPassword')}
                className={errors.confirmPassword ? 'border-red-500' : ''}
              />
              {errors.confirmPassword && (
                <p className="text-sm text-destructive">{errors.confirmPassword.message}</p>
              )}
              {confirmPassword && newPassword && confirmPassword !== newPassword && (
                <div className="flex items-center gap-1 text-sm text-red-600 mt-1">
                  <XCircle className="h-4 w-4" />
                  <span>Şifreler eşleşmiyor</span>
                </div>
              )}
              {confirmPassword && newPassword && confirmPassword === newPassword && (
                <div className="flex items-center gap-1 text-sm text-green-600 mt-1">
                  <CheckCircle className="h-4 w-4" />
                  <span>Şifreler eşleşiyor</span>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 pt-4">
              <Button 
                type="submit" 
                disabled={isLoading}
                className="w-full sm:w-auto"
              >
                {isLoading ? 'Değiştiriliyor...' : 'Şifreyi Değiştir'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  reset()
                  setPasswordChanged(false)
                }}
                className="w-full sm:w-auto"
              >
                İptal
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
