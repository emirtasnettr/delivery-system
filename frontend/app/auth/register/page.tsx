'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { authService } from '@/lib/auth'
import { useToast } from '@/hooks/use-toast'
import Link from 'next/link'

const registerSchema = z.object({
  email: z.string().email('Geçerli bir e-posta adresi giriniz'),
  password: z.string().min(6, 'Şifre en az 6 karakter olmalıdır'),
  role: z.enum(['CUSTOMER', 'COURIER']),
  customerType: z.enum(['INDIVIDUAL', 'CORPORATE']).optional(),
  // Individual fields
  fullName: z.string().optional(),
  phone: z.string().optional(),
  // Corporate fields
  companyType: z.enum(['SOLE_PROPRIETORSHIP', 'LIMITED_COMPANY', 'JOINT_STOCK_COMPANY']).optional(),
  companyName: z.string().optional(),
  taxOffice: z.string().optional(),
  taxNumber: z.string().optional(),
  authorizedPersonName: z.string().optional(),
  authorizedPersonPhone: z.string().optional(),
  authorizedPersonEmail: z.string().email().optional().or(z.literal('')).or(z.undefined()),
}).refine((data) => {
  if (data.role === 'CUSTOMER') {
    if (!data.customerType) return false
    if (data.customerType === 'INDIVIDUAL') {
      return !!data.fullName && !!data.phone
    } else {
      return !!data.companyName && !!data.taxNumber && !!data.authorizedPersonName
    }
  } else {
    return !!data.fullName && !!data.phone
  }
}, {
  message: 'Lütfen tüm gerekli alanları doldurun',
})

export default function RegisterPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: 'CUSTOMER',
      customerType: 'INDIVIDUAL',
    },
  })

  const role = watch('role')
  const customerType = watch('customerType')

  const onSubmit = async (data: z.infer<typeof registerSchema>) => {
    setIsLoading(true)
    try {
      // Clean up empty strings and convert to undefined
      const cleanedData = {
        ...data,
        authorizedPersonEmail: data.authorizedPersonEmail === '' ? undefined : data.authorizedPersonEmail,
      }
      await authService.register(cleanedData)
      toast({
        title: 'Kayıt başarılı',
        description: 'Yönlendiriliyorsunuz...',
      })
      router.push('/dashboard')
    } catch (error: any) {
      console.error('Register error:', error)
      
      let errorMessage = 'Bir hata oluştu'
      
      if (error.code === 'ECONNREFUSED' || error.message?.includes('Network Error')) {
        errorMessage = 'Backend sunucusuna bağlanılamıyor. Lütfen backend\'in çalıştığından emin olun (http://localhost:4000)'
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message
      } else if (error.message) {
        errorMessage = error.message
      }
      
      toast({
        title: 'Kayıt başarısız',
        description: errorMessage,
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-8">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="text-2xl font-bold text-center">
            🚚 Teslimat Sistemi
          </CardTitle>
          <CardDescription className="text-center">
            Yeni hesap oluşturun
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">E-posta</Label>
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
              <Label htmlFor="password">Şifre</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••"
                {...register('password')}
              />
              {errors.password && (
                <p className="text-sm text-destructive">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="role">Rol</Label>
              <select
                id="role"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                {...register('role')}
              >
                <option value="CUSTOMER">Müşteri</option>
                <option value="COURIER">Kurye</option>
              </select>
            </div>

            {role === 'CUSTOMER' && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="customerType">Müşteri Türü</Label>
                  <select
                    id="customerType"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    {...register('customerType')}
                  >
                    <option value="INDIVIDUAL">Bireysel</option>
                    <option value="CORPORATE">Kurumsal</option>
                  </select>
                </div>

                {customerType === 'INDIVIDUAL' ? (
                  <>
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
                  </>
                ) : (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="companyType">Firma Türü</Label>
                      <select
                        id="companyType"
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        {...register('companyType')}
                      >
                        <option value="SOLE_PROPRIETORSHIP">Şahıs İşletmesi</option>
                        <option value="LIMITED_COMPANY">Limited Şirket</option>
                        <option value="JOINT_STOCK_COMPANY">Anonim Şirket</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="companyName">Firma Ünvanı *</Label>
                      <Input
                        id="companyName"
                        placeholder="Firma Ünvanı"
                        {...register('companyName')}
                      />
                      {errors.companyName && (
                        <p className="text-sm text-destructive">{errors.companyName.message}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="taxOffice">Vergi Dairesi</Label>
                      <Input
                        id="taxOffice"
                        placeholder="Vergi Dairesi"
                        {...register('taxOffice')}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="taxNumber">Vergi Numarası *</Label>
                      <Input
                        id="taxNumber"
                        placeholder="Vergi Numarası"
                        {...register('taxNumber')}
                      />
                      {errors.taxNumber && (
                        <p className="text-sm text-destructive">{errors.taxNumber.message}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="authorizedPersonName">Yetkili Kişi Adı *</Label>
                      <Input
                        id="authorizedPersonName"
                        placeholder="Yetkili Kişi Adı"
                        {...register('authorizedPersonName')}
                      />
                      {errors.authorizedPersonName && (
                        <p className="text-sm text-destructive">{errors.authorizedPersonName.message}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="authorizedPersonPhone">Yetkili Kişi Telefon</Label>
                      <Input
                        id="authorizedPersonPhone"
                        placeholder="0555 555 55 55"
                        {...register('authorizedPersonPhone')}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="authorizedPersonEmail">Yetkili Kişi E-posta</Label>
                      <Input
                        id="authorizedPersonEmail"
                        type="email"
                        placeholder="ornek@email.com"
                        {...register('authorizedPersonEmail')}
                      />
                    </div>
                  </>
                )}
              </>
            )}

            {role === 'COURIER' && (
              <>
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
              </>
            )}

            {errors.root && (
              <div className="text-sm text-destructive text-center">
                {errors.root.message}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? 'Kayıt yapılıyor...' : 'Kayıt Ol'}
            </Button>

            <div className="text-center text-sm">
              Zaten hesabınız var mı?{' '}
              <Link href="/auth/login" className="text-primary hover:underline">
                Giriş yapın
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
