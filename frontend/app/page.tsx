'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import api from '@/lib/api'
import { useToast } from '@/hooks/use-toast'
import { MapPin, Package, Clock, Truck, ArrowRight, CheckCircle2, Shield, TrendingUp, Zap, Smartphone, Globe, Link as LinkIcon, Banknote, AlertCircle } from 'lucide-react'
import { useRouter } from 'next/navigation'

const deliverySchema = z.object({
  customerName: z.string().min(1, 'Ad Soyad gereklidir'),
  customerPhone: z.string().min(1, 'Telefon gereklidir'),
  customerEmail: z.string().email('Geçerli bir e-posta adresi giriniz'),
  senderAddressLine: z.string().min(1, 'Alış adresi gereklidir'),
  senderDistrict: z.string().min(1, 'Alış ilçe gereklidir'),
  senderCity: z.string().min(1, 'Alış şehir gereklidir'),
  receiverAddressLine: z.string().min(1, 'Varış adresi gereklidir'),
  receiverDistrict: z.string().min(1, 'Varış ilçe gereklidir'),
  receiverCity: z.string().min(1, 'Varış şehir gereklidir'),
  receiverName: z.string().min(1, 'Alıcı adı gereklidir'),
  receiverPhone: z.string().min(1, 'Alıcı telefon gereklidir'),
  weight: z.enum(['UP_TO_5KG', 'UP_TO_10KG', 'UP_TO_20KG', 'OVER_50KG']),
  vehicleType: z.enum(['MOTORCYCLE', 'CAR']),
  serviceType: z.enum(['STANDARD', 'FAST', 'VIP']),
  packageContent: z.string().min(10, 'Gönderi içeriği en az 10 karakter olmalıdır'),
  paymentMethod: z.enum(['BANK_TRANSFER']).optional(),
  description: z.string().optional(),
})

interface District {
  id: string
  name: string
  deliveryFee: number
  active: boolean
}

const weightOptions = [
  { value: 'UP_TO_5KG', label: '5 KG\'ye kadar', extraFee: 0 },
  { value: 'UP_TO_10KG', label: '10 KG\'ye kadar', extraFee: 100 },
  { value: 'UP_TO_20KG', label: '20 KG\'ye kadar', extraFee: 150 },
  { value: 'OVER_50KG', label: '50 KG ve Üzeri', extraFee: 250 },
]

const vehicleTypes = [
  { value: 'MOTORCYCLE', label: 'Motosiklet', emoji: '🏍️', description: 'Hızlı ve ekonomik' },
  { value: 'CAR', label: 'Araba', emoji: '🚗', description: 'Konforlu ve güvenli' },
]

const serviceTypes = [
  { value: 'STANDARD', label: 'Standart Teslimat', duration: 'Ort. 3 Saat', priceMultiplier: 1 },
  { value: 'FAST', label: 'Hızlı Teslimat', duration: 'Ort. 90 dk.', priceMultiplier: 1.5 },
  { value: 'VIP', label: 'V.İ.P Teslimat', duration: 'Ort. 60 dk.', priceMultiplier: 2 },
]

export default function LandingPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [districts, setDistricts] = useState<District[]>([])
  const [districtPrice, setDistrictPrice] = useState<number | null>(null)
  const [totalPrice, setTotalPrice] = useState<number>(0)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<z.infer<typeof deliverySchema>>({
    resolver: zodResolver(deliverySchema),
    defaultValues: {
      senderCity: 'İstanbul',
      receiverCity: 'İstanbul',
      weight: 'UP_TO_5KG',
      vehicleType: 'MOTORCYCLE',
      serviceType: 'STANDARD',
    },
  })

  const senderDistrict = watch('senderDistrict')
  const receiverDistrict = watch('receiverDistrict')
  const weight = watch('weight')
  const vehicleType = watch('vehicleType')
  const serviceType = watch('serviceType')

  useEffect(() => {
    loadDistricts()
    loadSystemSettings()
  }, [])

  const loadSystemSettings = async () => {
    try {
      const response = await api.get('/system-settings')
      setSystemSettings(response.data)
    } catch (error) {
      console.error('Error loading system settings:', error)
    }
  }

  useEffect(() => {
    const loadDistrictPrice = async () => {
      if (senderDistrict && receiverDistrict && senderDistrict !== receiverDistrict) {
        try {
          const response = await api.get(`/districts/prices/${senderDistrict}/${receiverDistrict}`)
          if (response.data && response.data.price) {
            setDistrictPrice(Number(response.data.price))
          } else {
            setDistrictPrice(null)
          }
        } catch (error: any) {
          // Fiyat bulunamadıysa null set et
          if (error.response?.status === 404) {
            setDistrictPrice(null)
          } else {
            console.error('Error loading district price:', error)
            setDistrictPrice(null)
          }
        }
      } else {
        setDistrictPrice(null)
      }
    }
    loadDistrictPrice()
  }, [senderDistrict, receiverDistrict])

  // Auto-select CAR if weight is over 10KG
  useEffect(() => {
    if (weight === 'UP_TO_20KG' || weight === 'OVER_50KG') {
      setValue('vehicleType', 'CAR')
    }
  }, [weight, setValue])

  useEffect(() => {
    if (districtPrice !== null && districtPrice > 0) {
      const vehicleMultiplier = vehicleType === 'CAR' ? 1.2 : 1
      const serviceMultiplier = serviceTypes.find((s) => s.value === serviceType)?.priceMultiplier || 1
      const weightExtraFee = weightOptions.find((w) => w.value === weight)?.extraFee || 0
      const calculated = (districtPrice * vehicleMultiplier * serviceMultiplier) + weightExtraFee
      setTotalPrice(Math.round(calculated * 100) / 100)
    } else {
      setTotalPrice(0)
    }
  }, [districtPrice, vehicleType, serviceType, weight])

  const loadDistricts = async () => {
    try {
      const response = await api.get('/districts?activeOnly=true')
      setDistricts(response.data)
    } catch (error) {
      console.error('Error loading districts:', error)
      toast({
        title: 'Uyarı',
        description: 'İlçe bilgileri yüklenemedi. Lütfen daha sonra tekrar deneyin.',
        variant: 'destructive',
      })
    }
  }

  const onSubmit = async (data: z.infer<typeof deliverySchema>) => {
    try {
      setIsSubmitting(true)

      // Create delivery request
      const deliveryData = {
        senderAddressLine: data.senderAddressLine,
        senderDistrict: data.senderDistrict,
        senderCity: data.senderCity,
        senderPhone: data.customerPhone,
        senderName: data.customerName,
        receiverAddressLine: data.receiverAddressLine,
        receiverDistrict: data.receiverDistrict,
        receiverCity: data.receiverCity,
        receiverPhone: data.receiverPhone,
        receiverName: data.receiverName,
        packageContent: data.packageContent,
        weight: data.weight,
        vehicleType: data.vehicleType,
        description: data.description,
        paymentMethod: 'BANK_TRANSFER',
      }

      // Normal flow for bank transfer
      await api.post('/deliveries/public', deliveryData)
      toast({
        title: 'Başarılı!',
        description: 'Teslimat talebiniz alındı. En kısa sürede size dönüş yapacağız.',
        variant: 'default',
      })
      // Redirect to login or dashboard
      setTimeout(() => {
        router.push('/auth/login')
      }, 2000)
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Teslimat talebi oluşturulurken bir hata oluştu',
        variant: 'destructive',
      })
    } finally {
      setIsSubmitting(false)
    }
  }


  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-50 shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex flex-col">
                <div className="flex items-baseline gap-0">
                  <span className="text-2xl font-bold text-[#1e40af] lowercase">point</span>
                  <span className="text-2xl font-bold text-[#3b82f6] lowercase">kurye</span>
                </div>
                <p className="text-xs text-gray-500 uppercase tracking-wide">
                  ZAMANINIZ BİZİM İÇİN DEĞERLİDİR
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Button variant="ghost" onClick={() => window.location.href = '/auth/login'}>Müşteri ol</Button>
              <Button variant="ghost" onClick={() => window.location.href = '/auth/login'}>Kurye Çağır</Button>
              <Button onClick={() => window.location.href = '/auth/login'}>Giriş / Kayıt</Button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-50 via-white to-purple-50 py-16 md:py-24">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
              İşini büyüt,<br />bizimle teslim et
            </h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto mb-8">
              Hızlı ve güvenilir kurye hizmeti Türkiye'de
            </p>
            <div className="flex flex-wrap justify-center gap-8 md:gap-12 mb-8">
              <div>
                <div className="text-3xl md:text-4xl font-bold text-blue-600">15.000+</div>
                <div className="text-sm text-gray-600 mt-1">işletme bize güveniyor</div>
              </div>
              <div>
                <div className="text-3xl md:text-4xl font-bold text-blue-600">3.000+</div>
                <div className="text-sm text-gray-600 mt-1">kurye bölgenizde</div>
              </div>
              <div>
                <div className="text-3xl md:text-4xl font-bold text-blue-600">&lt;2 saat</div>
                <div className="text-sm text-gray-600 mt-1">teslimat süresi</div>
              </div>
            </div>
            <div className="flex gap-4 justify-center">
              <Button size="lg" className="text-lg px-8">Şimdi deneyin</Button>
              <Button size="lg" variant="outline" className="text-lg px-8">Uygulamayı indir</Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <h2 className="text-2xl md:text-3xl font-bold text-center mb-12">Küçük ve orta ölçekli işletmeler için ideal</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Shield className="h-8 w-8 text-blue-600" />
              </div>
              <div className="text-2xl font-bold mb-2">%99,8 güvenlik</div>
              <p className="text-gray-600">Paketler hasarsız teslim edilir</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Package className="h-8 w-8 text-green-600" />
              </div>
              <div className="text-2xl font-bold mb-2">Para garantisi</div>
              <p className="text-gray-600">20.000 ₺ değerine kadar paket sigortası</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Zap className="h-8 w-8 text-purple-600" />
              </div>
              <div className="text-2xl font-bold mb-2">2 dakikada atama</div>
              <p className="text-gray-600">Siparişiniz için anında kurye bulun</p>
            </div>
          </div>
        </div>
      </section>

      {/* Delivery Options Section */}
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-4">
          <h2 className="text-2xl md:text-3xl font-bold text-center mb-12">İhtiyaçlarınıza uygun teslimat hizmeti</h2>
          
          {/* Form Card */}
          <Card className="max-w-5xl mx-auto shadow-xl">
            <CardHeader className="bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-t-lg">
              <CardTitle className="text-2xl md:text-3xl text-center">Teslimat Talebi Oluştur</CardTitle>
              <CardDescription className="text-center text-blue-100">
                Hızlı, güvenli ve uygun fiyatlı teslimat hizmeti
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 md:p-8">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                {/* Müşteri Bilgileri */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <Package className="h-5 w-5 text-blue-600" />
                    Müşteri Bilgileri
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="customerName">Ad Soyad *</Label>
                      <Input
                        id="customerName"
                        placeholder="Adınız Soyadınız"
                        {...register('customerName')}
                      />
                      {errors.customerName && (
                        <p className="text-sm text-red-500">{errors.customerName.message}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="customerPhone">Telefon *</Label>
                      <Input
                        id="customerPhone"
                        placeholder="05XX XXX XX XX"
                        {...register('customerPhone')}
                      />
                      {errors.customerPhone && (
                        <p className="text-sm text-red-500">{errors.customerPhone.message}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="customerEmail">E-posta *</Label>
                      <Input
                        id="customerEmail"
                        type="email"
                        placeholder="ornek@email.com"
                        {...register('customerEmail')}
                      />
                      {errors.customerEmail && (
                        <p className="text-sm text-red-500">{errors.customerEmail.message}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Alış Noktası */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-blue-600" />
                    Alış Noktası
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2 md:col-span-3">
                      <Label htmlFor="senderAddressLine">Adres *</Label>
                      <Input
                        id="senderAddressLine"
                        placeholder="Mahalle, Sokak, Bina No, Daire No"
                        {...register('senderAddressLine')}
                      />
                      {errors.senderAddressLine && (
                        <p className="text-sm text-red-500">{errors.senderAddressLine.message}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="senderCity">Şehir *</Label>
                      <Input
                        id="senderCity"
                        value="İstanbul"
                        readOnly
                        className="bg-gray-100"
                        {...register('senderCity')}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="senderDistrict">İlçe *</Label>
                      <select
                        id="senderDistrict"
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        {...register('senderDistrict')}
                      >
                        <option value="">İlçe Seçiniz</option>
                        {districts.map((district) => (
                          <option key={district.id} value={district.name}>
                            {district.name}
                          </option>
                        ))}
                      </select>
                      {errors.senderDistrict && (
                        <p className="text-sm text-red-500">{errors.senderDistrict.message}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Varış Noktası */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-green-600" />
                    Varış Noktası
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2 md:col-span-3">
                      <Label htmlFor="receiverAddressLine">Adres *</Label>
                      <Input
                        id="receiverAddressLine"
                        placeholder="Mahalle, Sokak, Bina No, Daire No"
                        {...register('receiverAddressLine')}
                      />
                      {errors.receiverAddressLine && (
                        <p className="text-sm text-red-500">{errors.receiverAddressLine.message}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="receiverName">Alıcı Adı *</Label>
                      <Input
                        id="receiverName"
                        placeholder="Alıcı Adı Soyadı"
                        {...register('receiverName')}
                      />
                      {errors.receiverName && (
                        <p className="text-sm text-red-500">{errors.receiverName.message}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="receiverPhone">Alıcı Telefon *</Label>
                      <Input
                        id="receiverPhone"
                        placeholder="05XX XXX XX XX"
                        {...register('receiverPhone')}
                      />
                      {errors.receiverPhone && (
                        <p className="text-sm text-red-500">{errors.receiverPhone.message}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="receiverCity">Şehir *</Label>
                      <Input
                        id="receiverCity"
                        value="İstanbul"
                        readOnly
                        className="bg-gray-100"
                        {...register('receiverCity')}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="receiverDistrict">İlçe *</Label>
                      <select
                        id="receiverDistrict"
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        {...register('receiverDistrict')}
                      >
                        <option value="">İlçe Seçiniz</option>
                        {districts.map((district) => (
                          <option key={district.id} value={district.name}>
                            {district.name}
                          </option>
                        ))}
                      </select>
                      {errors.receiverDistrict && (
                        <p className="text-sm text-red-500">{errors.receiverDistrict.message}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Ağırlık */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <Package className="h-5 w-5" />
                    Paket Ağırlığı
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {weightOptions.map((weightOption) => (
                      <button
                        key={weightOption.value}
                        type="button"
                        onClick={() => setValue('weight', weightOption.value as any)}
                        className={`p-4 border-2 rounded-lg transition-all text-left ${
                          weight === weightOption.value
                            ? 'border-blue-600 bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="font-semibold text-lg mb-1">{weightOption.label}</div>
                        {weightOption.extraFee > 0 && (
                          <div className="text-sm text-green-600 font-medium">
                            +{weightOption.extraFee} ₺
                          </div>
                        )}
                        {weight === weightOption.value && (
                          <CheckCircle2 className="h-5 w-5 text-blue-600 mt-2" />
                        )}
                      </button>
                    ))}
                  </div>
                  {errors.weight && (
                    <p className="text-sm text-red-500">{errors.weight.message}</p>
                  )}
                </div>

                {/* Araç Tipi */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <Truck className="h-5 w-5" />
                    Araç Tipi
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {vehicleTypes.map((vehicle) => {
                      const isDisabled = (weight === 'UP_TO_20KG' || weight === 'OVER_50KG') && vehicle.value === 'MOTORCYCLE'
                      return (
                        <button
                          key={vehicle.value}
                          type="button"
                          onClick={() => !isDisabled && setValue('vehicleType', vehicle.value as 'MOTORCYCLE' | 'CAR')}
                          disabled={isDisabled}
                          className={`p-4 border-2 rounded-lg transition-all text-left ${
                            isDisabled
                              ? 'border-gray-200 bg-gray-100 opacity-50 cursor-not-allowed'
                              : vehicleType === vehicle.value
                              ? 'border-blue-600 bg-blue-50'
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-4xl">{vehicle.emoji}</span>
                            <div>
                              <div className="font-semibold text-lg">{vehicle.label}</div>
                              <div className="text-sm text-gray-600">{vehicle.description}</div>
                              {isDisabled && (
                                <div className="text-sm text-red-600 mt-1">10 KG üzeri için uygun değil</div>
                              )}
                            </div>
                            {vehicleType === vehicle.value && !isDisabled && (
                              <CheckCircle2 className="h-5 w-5 text-blue-600 ml-auto" />
                            )}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                  {errors.vehicleType && (
                    <p className="text-sm text-red-500">{errors.vehicleType.message}</p>
                  )}
                </div>

                {/* Hizmet Türü */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <Clock className="h-5 w-5" />
                    Hizmet Türü
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {serviceTypes.map((service) => (
                      <button
                        key={service.value}
                        type="button"
                        onClick={() => setValue('serviceType', service.value as 'STANDARD' | 'FAST' | 'VIP')}
                        className={`p-4 border-2 rounded-lg transition-all text-left ${
                          serviceType === service.value
                            ? 'border-blue-600 bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="font-semibold text-lg mb-1">{service.label}</div>
                        <div className="text-sm text-gray-600 flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {service.duration}
                        </div>
                        {serviceType === service.value && (
                          <CheckCircle2 className="h-5 w-5 text-blue-600 mt-2" />
                        )}
                      </button>
                    ))}
                  </div>
                  {errors.serviceType && (
                    <p className="text-sm text-red-500">{errors.serviceType.message}</p>
                  )}
                </div>

                {/* Gönderi İçeriği */}
                <div className="space-y-2">
                  <Label htmlFor="packageContent">Gönderi İçeriği *</Label>
                  <textarea
                    id="packageContent"
                    className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    placeholder="Gönderi içeriğini detaylı olarak açıklayın (en az 10 karakter)..."
                    {...register('packageContent')}
                  />
                  {errors.packageContent && (
                    <p className="text-sm text-red-500">{errors.packageContent.message}</p>
                  )}
                </div>

                {/* Açıklama */}
                <div className="space-y-2">
                  <Label htmlFor="description">Açıklama (Opsiyonel)</Label>
                  <textarea
                    id="description"
                    className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    placeholder="Teslimat hakkında ek bilgiler..."
                    {...register('description')}
                  />
                </div>

                {/* Fiyat Özeti */}
                {totalPrice > 0 && (
                  <>
                    <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200">
                      <CardContent className="pt-6">
                        <div className="space-y-3 mb-4">
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-600">Temel Ücret:</span>
                            <span className="font-medium">{districtPrice} ₺</span>
                          </div>
                          {weightOptions.find((w) => w.value === weight)?.extraFee > 0 && (
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600">Ağırlık Ek Ücreti:</span>
                              <span className="font-medium text-green-600">
                                +{weightOptions.find((w) => w.value === weight)?.extraFee} ₺
                              </span>
                            </div>
                          )}
                          {vehicleType === 'CAR' && (
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600">Araç Ek Ücreti (%20):</span>
                              <span className="font-medium">
                                +{Math.round((districtPrice * 0.2) * 100) / 100} ₺
                              </span>
                            </div>
                          )}
                          {serviceTypes.find((s) => s.value === serviceType)?.priceMultiplier !== 1 && (
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600">Hizmet Çarpanı:</span>
                              <span className="font-medium">
                                x{serviceTypes.find((s) => s.value === serviceType)?.priceMultiplier}
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col md:flex-row items-center justify-between gap-4 pt-4 border-t">
                          <div>
                            <div className="text-sm text-gray-600">Tahmini Teslimat Süresi</div>
                            <div className="text-lg font-semibold">
                              {serviceTypes.find((s) => s.value === serviceType)?.duration}
                            </div>
                          </div>
                          <div className="text-center md:text-right">
                            <div className="text-sm text-gray-600">Toplam Fiyat</div>
                            <div className="text-3xl font-bold text-blue-600">{totalPrice.toFixed(2)} ₺</div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </>
                )}

                {/* Submit Button */}
                <Button
                  type="submit"
                  size="lg"
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Gönderiliyor...' : 'Teslimat Talebi Oluştur'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-baseline gap-0 mb-4">
                <span className="text-xl font-bold text-blue-400 lowercase">point</span>
                <span className="text-xl font-bold text-blue-300 lowercase">kurye</span>
              </div>
              <p className="text-gray-400 text-sm">
                Hızlı ve güvenilir kurye hizmeti
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Hizmetlerimiz</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li>İstanbul teslimat hizmeti</li>
                <li>Ankara teslimat hizmeti</li>
                <li>İzmir teslimat hizmeti</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Kurumsal</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li>Hakkımızda</li>
                <li>Bize Ulaşın</li>
                <li>Kurye Ol</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Yardım</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li>Sık Sorulan Sorular</li>
                <li>Kullanım Şartları</li>
                <li>Gizlilik Politikası</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-8 text-center text-sm text-gray-400">
            <p>© 2025 Point Kurye. Tüm hakları saklıdır.</p>
          </div>
        </div>
      </footer>

    </div>
  )
}
