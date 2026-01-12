'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ArrowLeft, CreditCard, Banknote, AlertCircle, FileText, Package, Truck, CheckCircle2 } from 'lucide-react'
import api from '@/lib/api'
import { useToast } from '@/hooks/use-toast'
import Link from 'next/link'

const weightOptions = [
  { value: 'UP_TO_5KG', label: '5 KG\'ye kadar', extraFee: 0 },
  { value: 'UP_TO_10KG', label: '10 KG\'ye kadar', extraFee: 100 },
  { value: 'UP_TO_20KG', label: '20 KG\'ye kadar', extraFee: 150 },
  { value: 'OVER_50KG', label: '50 KG ve Üzeri', extraFee: 250 },
]

const vehicleTypes = [
  { value: 'MOTORCYCLE', label: 'Motosiklet', emoji: '🏍️' },
  { value: 'CAR', label: 'Araba', emoji: '🚗' },
]

const deliverySchema = z.object({
  senderAddressId: z.string().optional(),
  senderAddressLine: z.string().optional(),
  senderDistrict: z.string().optional(),
  senderPhone: z.string().optional(),
  senderName: z.string().optional(),
  senderCity: z.string().optional(),
  receiverAddressLine: z.string().min(1, 'Alıcı adresi gereklidir'),
  receiverDistrict: z.string().min(1, 'Alıcı ilçe gereklidir'),
  receiverPhone: z.string().min(1, 'Alıcı telefon gereklidir'),
  receiverName: z.string().min(1, 'Alıcı adı gereklidir'),
  receiverCity: z.string().optional(),
  weight: z.enum(['UP_TO_5KG', 'UP_TO_10KG', 'UP_TO_20KG', 'OVER_50KG']),
  vehicleType: z.enum(['MOTORCYCLE', 'CAR']),
  packageContent: z.string().min(10, 'Gönderi içeriği en az 10 karakter olmalıdır'),
  description: z.string().optional(),
  paymentMethod: z.enum(['CREDIT', 'BANK_TRANSFER', 'CURRENT_ACCOUNT']).optional(),
}).refine((data) => {
  // If senderAddressId is not provided, manual fields are required
  if (!data.senderAddressId) {
    return data.senderAddressLine && data.senderDistrict && data.senderPhone && data.senderName;
  }
  return true;
}, {
  message: 'Gönderici bilgileri gereklidir',
  path: ['senderName'],
})

export default function NewDeliveryPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [districts, setDistricts] = useState<any[]>([])
  const [addresses, setAddresses] = useState<any[]>([])
  const [customer, setCustomer] = useState<any>(null)
  const [selectedDistrictFee, setSelectedDistrictFee] = useState<number | null>(null)
  const [useSavedSenderAddress, setUseSavedSenderAddress] = useState(false)
  const [selectedSenderAddressId, setSelectedSenderAddressId] = useState<string>('')

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<z.infer<typeof deliverySchema>>({
    resolver: zodResolver(deliverySchema),
    defaultValues: {
      weight: 'UP_TO_5KG',
      vehicleType: 'MOTORCYCLE',
    },
  })

  const senderDistrict = watch('senderDistrict')
  const receiverDistrict = watch('receiverDistrict')
  const weight = watch('weight')
  const vehicleType = watch('vehicleType')
  const paymentMethod = watch('paymentMethod')
  const senderAddressId = watch('senderAddressId')

  useEffect(() => {
    loadDistricts()
    loadCustomer()
    loadAddresses()
  }, [])

  useEffect(() => {
    // Set default payment method to CREDIT if customer has enough credit
    if (customer?.creditEnabled && customer?.creditBalance && selectedDistrictFee) {
      if (Number(customer.creditBalance) >= selectedDistrictFee) {
        // Set default to CREDIT
        const form = document.getElementById('paymentCredit') as HTMLInputElement
        if (form) {
          form.checked = true
        }
      }
    }
  }, [customer, selectedDistrictFee])

  useEffect(() => {
    // When sender address is selected, fill in the form
    if (senderAddressId && addresses.length > 0) {
      const selectedAddress = addresses.find(a => a.id === senderAddressId)
      if (selectedAddress) {
        // Fill form with address data
        // Note: This requires using setValue from react-hook-form
      }
    }
  }, [senderAddressId, addresses])

  // Auto-select CAR if weight is over 10KG
  useEffect(() => {
    if (weight === 'UP_TO_20KG' || weight === 'OVER_50KG') {
      setValue('vehicleType', 'CAR')
    }
  }, [weight, setValue])

  useEffect(() => {
    const loadDistrictPrice = async () => {
      if (senderDistrict && receiverDistrict && senderDistrict !== receiverDistrict) {
        try {
          const response = await api.get(`/districts/prices/${senderDistrict}/${receiverDistrict}`)
          if (response.data && response.data.price) {
            setSelectedDistrictFee(Number(response.data.price))
          } else {
            setSelectedDistrictFee(null)
          }
        } catch (error: any) {
          if (error.response?.status === 404) {
            setSelectedDistrictFee(null)
          } else {
            console.error('Error loading district price:', error)
            setSelectedDistrictFee(null)
          }
        }
      } else {
        setSelectedDistrictFee(null)
      }
    }
    loadDistrictPrice()
  }, [senderDistrict, receiverDistrict])

  const loadDistricts = async () => {
    try {
      const response = await api.get('/districts?activeOnly=true')
      setDistricts(response.data)
    } catch (error) {
      console.error('Error loading districts:', error)
    }
  }

  const loadCustomer = async () => {
    try {
      const response = await api.get('/customers/me')
      setCustomer(response.data)
      
      // Set default payment method based on credit availability
      if (response.data.creditEnabled && response.data.creditBalance && selectedDistrictFee) {
        if (Number(response.data.creditBalance) >= selectedDistrictFee) {
          setValue('paymentMethod', 'CREDIT')
        } else {
          setValue('paymentMethod', 'BANK_TRANSFER')
        }
      } else {
        setValue('paymentMethod', 'BANK_TRANSFER')
      }
    } catch (error) {
      console.error('Error loading customer:', error)
    }
  }

  const loadAddresses = async () => {
    try {
      const response = await api.get('/addresses')
      setAddresses(response.data)
    } catch (error) {
      console.error('Error loading addresses:', error)
    }
  }

  const handleSenderAddressChange = (addressId: string) => {
    if (addressId) {
      const address = addresses.find(a => a.id === addressId)
      if (address) {
        setValue('senderAddressId', addressId)
        setValue('senderAddressLine', address.addressLine)
        setValue('senderDistrict', address.district)
        setValue('senderCity', address.city)
        setUseSavedSenderAddress(true)
      }
    } else {
      setValue('senderAddressId', '')
      setUseSavedSenderAddress(false)
    }
  }

  const onSubmit = async (data: z.infer<typeof deliverySchema>) => {
    setIsLoading(true)
    try {
      // If senderAddressId is provided, we don't need manual fields
      const submitData: any = {
        ...data,
        senderAddressId: data.senderAddressId || undefined,
      };

      // If using saved address, remove manual fields
      if (data.senderAddressId) {
        delete submitData.senderAddressLine
        delete submitData.senderDistrict
        delete submitData.senderCity
        delete submitData.senderPhone
        delete submitData.senderName
      }

      // Calculate total price with weight and vehicle extras
      const totalPrice = selectedDistrictFee + 
        (weightOptions.find((w) => w.value === data.weight)?.extraFee || 0) +
        (data.vehicleType === 'CAR' ? Math.round((selectedDistrictFee * 0.2) * 100) / 100 : 0)

      // Set default payment method if not provided
      if (!submitData.paymentMethod) {
        if (customer?.creditEnabled && customer?.creditBalance && totalPrice) {
          if (Number(customer.creditBalance) >= totalPrice) {
            submitData.paymentMethod = 'CREDIT'
          } else {
            submitData.paymentMethod = 'BANK_TRANSFER'
          }
        } else {
          submitData.paymentMethod = 'BANK_TRANSFER'
        }
      }

      // Normal flow for payment methods
      await api.post('/deliveries', submitData)
      toast({
        title: 'Başarılı',
        description: 'Teslimat talebi oluşturuldu',
      })
      router.push('/dashboard/deliveries')
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Teslimat talebi oluşturulurken bir hata oluştu',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }


  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex items-center gap-3 md:gap-4">
        <Link href="/dashboard/deliveries">
          <Button variant="outline" size="icon" className="shrink-0">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold truncate">Yeni Teslimat Talebi</h1>
          <p className="text-xs sm:text-sm md:text-base text-muted-foreground mt-1">Yeni bir teslimat talebi oluşturun</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Gönderici Bilgileri</CardTitle>
          <CardDescription>Paketi gönderen kişinin bilgileri</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Gönderici Adresi</Label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Button
                    type="button"
                    variant={!useSavedSenderAddress ? "default" : "outline"}
                    onClick={() => {
                      setUseSavedSenderAddress(false)
                      setValue('senderAddressId', '')
                    }}
                    className="w-full sm:w-auto"
                    size="sm"
                  >
                    Yeni Adres
                  </Button>
                  {addresses.length > 0 && (
                    <Button
                      type="button"
                      variant={useSavedSenderAddress ? "default" : "outline"}
                      onClick={() => setUseSavedSenderAddress(true)}
                      className="w-full sm:w-auto"
                      size="sm"
                    >
                      Kayıtlı Adreslerden Seç
                    </Button>
                  )}
                </div>
              </div>

              {useSavedSenderAddress && addresses.length > 0 ? (
                <div className="space-y-2">
                  <Label htmlFor="senderAddressId">Kayıtlı Adresler *</Label>
                  <select
                    id="senderAddressId"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    {...register('senderAddressId')}
                    onChange={(e) => handleSenderAddressChange(e.target.value)}
                  >
                    <option value="">Adres seçin</option>
                    {addresses.map((address) => (
                      <option key={address.id} value={address.id}>
                        {address.title} - {address.addressLine}, {address.district}
                      </option>
                    ))}
                  </select>
                  <Link href="/dashboard/addresses" className="text-sm text-primary hover:underline">
                    + Yeni adres ekle
                  </Link>
                </div>
              ) : (
                <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="senderName" className="text-sm md:text-base">Ad Soyad *</Label>
                <Input
                  id="senderName"
                  placeholder="Ad Soyad"
                  className="text-sm md:text-base"
                  {...register('senderName')}
                />
                {errors.senderName && (
                  <p className="text-xs md:text-sm text-destructive">{errors.senderName.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="senderPhone" className="text-sm md:text-base">Telefon *</Label>
                <Input
                  id="senderPhone"
                  placeholder="0555 555 55 55"
                  className="text-sm md:text-base"
                  {...register('senderPhone')}
                />
                {errors.senderPhone && (
                  <p className="text-xs md:text-sm text-destructive">{errors.senderPhone.message}</p>
                )}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="senderAddressLine" className="text-sm md:text-base">Adres *</Label>
              <Input
                id="senderAddressLine"
                placeholder="Adres satırı"
                className="text-sm md:text-base"
                {...register('senderAddressLine')}
              />
              {errors.senderAddressLine && (
                <p className="text-xs md:text-sm text-destructive">{errors.senderAddressLine.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="senderDistrict" className="text-sm md:text-base">İlçe *</Label>
              <select
                id="senderDistrict"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm md:text-base"
                {...register('senderDistrict')}
              >
                      <option value="">İlçe seçin</option>
                      {districts.map((district) => (
                        <option key={district.id} value={district.name}>
                          {district.name}
                        </option>
                      ))}
                    </select>
                    {errors.senderDistrict && (
                      <p className="text-sm text-destructive">{errors.senderDistrict.message}</p>
                    )}
                  </div>
                </>
              )}
            </div>

            <div className="pt-4 border-t">
              <CardTitle className="mb-4 text-base md:text-lg">Alıcı Bilgileri</CardTitle>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="receiverName">Ad Soyad *</Label>
                  <Input
                    id="receiverName"
                    placeholder="Ad Soyad"
                    {...register('receiverName')}
                  />
                  {errors.receiverName && (
                    <p className="text-sm text-destructive">{errors.receiverName.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="receiverPhone">Telefon *</Label>
                  <Input
                    id="receiverPhone"
                    placeholder="0555 555 55 55"
                    {...register('receiverPhone')}
                  />
                  {errors.receiverPhone && (
                    <p className="text-sm text-destructive">{errors.receiverPhone.message}</p>
                  )}
                </div>
              </div>
              <div className="space-y-2 mt-4">
                <Label htmlFor="receiverAddressLine">Adres *</Label>
                <Input
                  id="receiverAddressLine"
                  placeholder="Adres satırı"
                  {...register('receiverAddressLine')}
                />
                {errors.receiverAddressLine && (
                  <p className="text-sm text-destructive">{errors.receiverAddressLine.message}</p>
                )}
              </div>
              <div className="space-y-2 mt-4">
                <Label htmlFor="receiverDistrict">İlçe *</Label>
                <select
                  id="receiverDistrict"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  {...register('receiverDistrict')}
                >
                  <option value="">İlçe seçin</option>
                  {districts.map((district) => (
                    <option key={district.id} value={district.name}>
                      {district.name}
                    </option>
                  ))}
                </select>
                {errors.receiverDistrict && (
                  <p className="text-sm text-destructive">{errors.receiverDistrict.message}</p>
                )}
              </div>
            </div>

            {/* Weight Selection */}
            <div className="pt-4 border-t">
              <CardTitle className="mb-3 sm:mb-4 text-lg sm:text-xl">📦 Paket Ağırlığı</CardTitle>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                {weightOptions.map((weightOption) => (
                  <button
                    key={weightOption.value}
                    type="button"
                    onClick={() => setValue('weight', weightOption.value as any)}
                    className={`p-3 sm:p-4 border-2 rounded-lg transition-all text-left ${
                      weight === weightOption.value
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="font-semibold text-sm sm:text-base mb-1">{weightOption.label}</div>
                    {weightOption.extraFee > 0 && (
                      <div className="text-xs sm:text-sm text-green-600 font-medium">
                        +{weightOption.extraFee} ₺
                      </div>
                    )}
                    {weight === weightOption.value && (
                      <div className="mt-2 text-blue-600">✓</div>
                    )}
                  </button>
                ))}
              </div>
              {errors.weight && (
                <p className="text-sm text-destructive mt-2">{errors.weight.message}</p>
              )}
            </div>

            {/* Vehicle Type */}
            <div className="pt-4 border-t">
              <CardTitle className="mb-3 sm:mb-4 text-lg sm:text-xl">🚚 Araç Tipi</CardTitle>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                {vehicleTypes.map((vehicle) => {
                  const isDisabled = (weight === 'UP_TO_20KG' || weight === 'OVER_50KG') && vehicle.value === 'MOTORCYCLE'
                  return (
                    <button
                      key={vehicle.value}
                      type="button"
                      onClick={() => !isDisabled && setValue('vehicleType', vehicle.value as any)}
                      disabled={isDisabled}
                      className={`p-3 sm:p-4 border-2 rounded-lg transition-all text-left ${
                        isDisabled
                          ? 'border-gray-200 bg-gray-100 opacity-50 cursor-not-allowed'
                          : vehicleType === vehicle.value
                          ? 'border-blue-600 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl sm:text-3xl">{vehicle.emoji}</span>
                        <div>
                          <div className="font-semibold text-sm sm:text-base">{vehicle.label}</div>
                          {isDisabled && (
                            <div className="text-xs sm:text-sm text-red-600 mt-1">10 KG üzeri için uygun değil</div>
                          )}
                        </div>
                        {vehicleType === vehicle.value && !isDisabled && (
                          <div className="ml-auto text-blue-600">✓</div>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
              {errors.vehicleType && (
                <p className="text-sm text-destructive mt-2">{errors.vehicleType.message}</p>
              )}
            </div>

            {/* Payment Method Section */}
            {selectedDistrictFee && (
              <div className="pt-4 border-t">
                <CardTitle className="mb-3 sm:mb-4 text-lg sm:text-xl">💰 Ödeme Yöntemi</CardTitle>
                
                <div className="mb-4 p-3 sm:p-4 bg-blue-50 rounded-lg">
                  <div className="space-y-2">
                    <p className="text-xs sm:text-sm font-semibold break-words">
                      Temel Ücret: <span className="text-base sm:text-lg text-primary">{selectedDistrictFee} ₺</span>
                    </p>
                    {weightOptions.find((w) => w.value === weight)?.extraFee > 0 && (
                      <p className="text-xs sm:text-sm break-words">
                        Ağırlık Ek Ücreti: <span className="text-green-600 font-semibold">
                          +{weightOptions.find((w) => w.value === weight)?.extraFee} ₺
                        </span>
                      </p>
                    )}
                    {vehicleType === 'CAR' && (
                      <p className="text-xs sm:text-sm break-words">
                        Araç Ek Ücreti (%20): <span className="font-semibold">
                          +{Math.round((selectedDistrictFee * 0.2) * 100) / 100} ₺
                        </span>
                      </p>
                    )}
                    <p className="text-xs sm:text-sm font-semibold break-words pt-2 border-t">
                      Toplam Ücret: <span className="text-base sm:text-lg text-primary">
                        {(
                          selectedDistrictFee + 
                          (weightOptions.find((w) => w.value === weight)?.extraFee || 0) +
                          (vehicleType === 'CAR' ? Math.round((selectedDistrictFee * 0.2) * 100) / 100 : 0)
                        ).toFixed(2)} ₺
                      </span>
                    </p>
                  </div>
                  {customer?.creditEnabled && customer?.creditBalance && (
                    <p className="text-xs sm:text-sm text-muted-foreground break-words">
                      Mevcut Kredi: <span className="font-semibold">{Number(customer.creditBalance).toFixed(2)} ₺</span>
                    </p>
                  )}
                  {customer?.creditEnabled && customer?.creditBalance && Number(customer.creditBalance) < selectedDistrictFee && (
                    <div className="mt-2 flex items-start gap-2 text-orange-600 text-xs sm:text-sm">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span className="break-words">Yetersiz kredi bakiyesi. Havale/EFT ile ödeme yapabilirsiniz.</span>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  {customer?.creditEnabled && customer?.creditBalance && Number(customer.creditBalance) >= selectedDistrictFee && (
                    <div className="flex items-center space-x-2">
                      <input
                        type="radio"
                        id="paymentCredit"
                        value="CREDIT"
                        {...register('paymentMethod')}
                        className="h-4 w-4"
                        defaultChecked
                      />
                      <Label htmlFor="paymentCredit" className="cursor-pointer flex items-center gap-2">
                        <CreditCard className="h-4 w-4 text-green-600" />
                        <span>Kredi ile Öde ({selectedDistrictFee} ₺)</span>
                        <span className="text-sm text-muted-foreground">
                          (Kalan: {Number(customer.creditBalance - selectedDistrictFee).toFixed(2)} ₺)
                        </span>
                      </Label>
                    </div>
                  )}
                  <div className="flex items-center space-x-2">
                    <input
                      type="radio"
                      id="paymentBank"
                      value="BANK_TRANSFER"
                      {...register('paymentMethod')}
                      className="h-4 w-4"
                      defaultChecked={!customer?.creditEnabled || !customer?.creditBalance || Number(customer.creditBalance) < selectedDistrictFee}
                    />
                    <Label htmlFor="paymentBank" className="cursor-pointer flex items-center gap-2">
                      <Banknote className="h-4 w-4 text-blue-600" />
                      <span>Havale/EFT ile Öde ({(
                        selectedDistrictFee + 
                        (weightOptions.find((w) => w.value === weight)?.extraFee || 0) +
                        (vehicleType === 'CAR' ? Math.round((selectedDistrictFee * 0.2) * 100) / 100 : 0)
                      ).toFixed(2)} ₺)</span>
                    </Label>
                  </div>
                  {customer?.currentAccountEnabled && (
                    <div className="flex items-center space-x-2">
                      <input
                        type="radio"
                        id="paymentCurrentAccount"
                        value="CURRENT_ACCOUNT"
                        {...register('paymentMethod')}
                        className="h-4 w-4"
                      />
                      <Label htmlFor="paymentCurrentAccount" className="cursor-pointer flex items-center gap-2">
                        <FileText className="h-4 w-4 text-purple-600" />
                        <span>Cari ile Öde ({(
                          selectedDistrictFee + 
                          (weightOptions.find((w) => w.value === weight)?.extraFee || 0) +
                          (vehicleType === 'CAR' ? Math.round((selectedDistrictFee * 0.2) * 100) / 100 : 0)
                        ).toFixed(2)} ₺)</span>
                      </Label>
                    </div>
                  )}
                  {customer?.creditEnabled && customer?.creditBalance && Number(customer.creditBalance) < selectedDistrictFee && (
                    <p className="text-sm text-muted-foreground ml-6">
                      Kredi bakiyeniz yetersiz. Havale/EFT ile ödeme yapmalısınız.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Package Content */}
            <div className="pt-4 border-t">
              <div className="space-y-2">
                <Label htmlFor="packageContent">Gönderi İçeriği *</Label>
                <textarea
                  id="packageContent"
                  className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  placeholder="Gönderi içeriğini detaylı olarak açıklayın (en az 10 karakter)..."
                  {...register('packageContent')}
                />
                {errors.packageContent && (
                  <p className="text-sm text-destructive">{errors.packageContent.message}</p>
                )}
              </div>
            </div>

            {/* Description */}
            <div className="pt-4 border-t">
              <div className="space-y-2">
                <Label htmlFor="description">Açıklama / Not</Label>
                <textarea
                  id="description"
                  className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  placeholder="Teslimat hakkında notlar..."
                  {...register('description')}
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 pt-4">
              <Button 
                type="submit" 
                disabled={isLoading || !selectedDistrictFee}
                className="w-full sm:w-auto"
              >
                {isLoading ? 'Oluşturuluyor...' : 'Teslimat Talebi Oluştur'}
              </Button>
              <Link href="/dashboard/deliveries" className="w-full sm:w-auto">
                <Button type="button" variant="outline" className="w-full sm:w-auto">İptal</Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
