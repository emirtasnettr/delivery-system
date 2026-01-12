'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Banknote, Plus, Trash2, Edit } from 'lucide-react'
import api from '@/lib/api'
import { useToast } from '@/hooks/use-toast'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'

interface BankAccount {
  id: string
  bankName: string
  iban: string
  accountHolderName: string
  isDefault: boolean
  createdAt: string
}

const bankAccountSchema = z.object({
  bankName: z.string().min(1, 'Banka adı gereklidir'),
  iban: z.string().min(1, 'IBAN gereklidir'),
  isDefault: z.boolean().optional(),
})

export default function BankAccountsPage() {
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const { toast } = useToast()

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<z.infer<typeof bankAccountSchema>>({
    resolver: zodResolver(bankAccountSchema),
    defaultValues: {
      isDefault: false,
    },
  })

  const isDefaultChecked = watch('isDefault')

  useEffect(() => {
    loadBankAccounts()
  }, [])

  const loadBankAccounts = async () => {
    try {
      setIsLoading(true)
      const response = await api.get('/bank-accounts')
      setBankAccounts(response.data)
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: 'Banka hesapları yüklenirken bir hata oluştu',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  const onSubmit = async (data: z.infer<typeof bankAccountSchema>) => {
    try {
      if (editingId) {
        await api.patch(`/bank-accounts/${editingId}`, data)
        toast({
          title: 'Başarılı',
          description: 'Banka hesabı güncellendi',
        })
      } else {
        await api.post('/bank-accounts', data)
        toast({
          title: 'Başarılı',
          description: 'Banka hesabı eklendi',
        })
      }
      reset()
      setIsFormOpen(false)
      setEditingId(null)
      loadBankAccounts()
    } catch (error: any) {
      toast({
        title: 'Hata',
        description: error.response?.data?.message || 'Bir hata oluştu',
        variant: 'destructive',
      })
    }
  }

  const handleEdit = (account: BankAccount) => {
    setEditingId(account.id)
    reset({
      bankName: account.bankName,
      iban: account.iban,
      isDefault: account.isDefault,
    })
    setIsFormOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Bu banka hesabını silmek istediğinize emin misiniz?')) {
      return
    }

    try {
      await api.delete(`/bank-accounts/${id}`)
      toast({
        title: 'Başarılı',
        description: 'Banka hesabı silindi',
      })
      loadBankAccounts()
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

  const formatIban = (iban: string) => {
    return iban.replace(/(.{4})/g, '$1 ').trim()
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">🏦 Banka Hesaplarım</h1>
          <p className="text-sm md:text-base text-muted-foreground mt-1">
            Ödeme almak için banka hesap bilgilerinizi ekleyin
          </p>
        </div>
        <Button 
          onClick={() => setIsFormOpen(!isFormOpen)}
          className="w-full sm:w-auto"
        >
          <Plus className="h-4 w-4 mr-2" />
          {isFormOpen ? 'İptal' : 'Yeni Hesap Ekle'}
        </Button>
      </div>

      {/* Add/Edit Form */}
      {isFormOpen && (
        <Card>
          <CardHeader>
            <CardTitle>{editingId ? 'Hesap Düzenle' : 'Yeni Banka Hesabı'}</CardTitle>
            <CardDescription>
              Hesap sahibi adı otomatik olarak doldurulacaktır
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="bankName">Banka Adı *</Label>
                <Input
                  id="bankName"
                  placeholder="Örn: Ziraat Bankası"
                  {...register('bankName')}
                />
                {errors.bankName && (
                  <p className="text-sm text-destructive">{errors.bankName.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="iban">IBAN *</Label>
                <Input
                  id="iban"
                  placeholder="TR00 0000 0000 0000 0000 0000 00"
                  {...register('iban')}
                />
                {errors.iban && (
                  <p className="text-sm text-destructive">{errors.iban.message}</p>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="isDefault"
                  {...register('isDefault')}
                  checked={isDefaultChecked}
                  className="rounded border-gray-300"
                />
                <Label htmlFor="isDefault" className="cursor-pointer">
                  Varsayılan hesap olarak ayarla
                </Label>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                <Button type="submit" className="w-full sm:w-auto">
                  {editingId ? 'Güncelle' : 'Ekle'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full sm:w-auto"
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

      {/* Bank Accounts List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Yükleniyor...</p>
          </div>
        </div>
      ) : bankAccounts.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Banknote className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Henüz banka hesabı yok</h3>
            <p className="text-muted-foreground text-center mb-4">
              Ödeme almak için banka hesabı ekleyin
            </p>
            <Button onClick={() => setIsFormOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              İlk Hesabı Ekle
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {bankAccounts.map((account) => (
            <Card key={account.id}>
              <CardContent className="pt-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <h3 className="font-semibold text-base md:text-lg truncate">{account.bankName}</h3>
                      {account.isDefault && (
                        <span className="px-2 py-1 bg-primary text-primary-foreground rounded text-xs font-medium shrink-0">
                          Varsayılan
                        </span>
                      )}
                    </div>
                    <p className="text-xs md:text-sm text-muted-foreground mb-1 break-words">
                      <strong>IBAN:</strong> {formatIban(account.iban)}
                    </p>
                    <p className="text-xs md:text-sm text-muted-foreground mb-1">
                      <strong>Hesap Sahibi:</strong> {account.accountHolderName}
                    </p>
                    <p className="text-xs md:text-sm text-muted-foreground">
                      <strong>Eklenme:</strong> {formatDate(account.createdAt)}
                    </p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleEdit(account)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleDelete(account.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
