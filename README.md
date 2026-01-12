# 🚚 Teslimat Yönetim Sistemi

Kurumsal, güvenli, ölçeklenebilir ve mobil uyumlu teslimat yönetim sistemi.

## 📋 Özellikler

### 👥 Kullanıcı Rolleri
- **ADMIN (Operasyon Merkezi)**: Sistem yönetimi, teslimat atama, kurye ve müşteri yönetimi
- **CUSTOMER (Müşteri)**: Teslimat talebi oluşturma, takip, adres yönetimi, fatura görüntüleme
- **COURIER (Kurye)**: Teslimat alma, durum güncelleme, kazanç takibi, banka hesabı yönetimi

### 🔧 Teknoloji Yığını

**Backend:**
- Node.js + NestJS
- PostgreSQL + Prisma ORM
- JWT Authentication
- Role-Based Access Control (RBAC)
- REST API

**Frontend:**
- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- Shadcn/UI
- React Hook Form + Zod
- @dnd-kit/core (Drag & Drop)

## 🚀 Kurulum

### Gereksinimler
- Node.js 18+
- PostgreSQL 14+
- npm veya yarn

### Backend Kurulumu

```bash
cd backend

# Bağımlılıkları yükle
npm install

# .env dosyası oluştur
cp .env.example .env

# .env dosyasını düzenle
# DATABASE_URL="postgresql://user:password@localhost:5432/delivery_system?schema=public"
# JWT_SECRET="your-super-secret-jwt-key"
# JWT_EXPIRES_IN="7d"
# PORT=3001

# Prisma migration çalıştır
npx prisma migrate dev

# Prisma client generate
npx prisma generate

# Development server başlat
npm run start:dev
```

Backend `http://localhost:3001` adresinde çalışacaktır.

### Frontend Kurulumu

```bash
cd frontend

# Bağımlılıkları yükle
npm install

# .env.local dosyası oluştur
echo "NEXT_PUBLIC_API_URL=http://localhost:3001" > .env.local

# Development server başlat
npm run dev
```

Frontend `http://localhost:3000` adresinde çalışacaktır.

## 📁 Proje Yapısı

```
delivery-system/
├── backend/
│   ├── src/
│   │   ├── auth/              # Authentication modülü
│   │   ├── users/             # Kullanıcı servisi
│   │   ├── districts/         # İlçe yönetimi
│   │   ├── deliveries/        # Teslimat yönetimi
│   │   ├── couriers/          # Kurye yönetimi
│   │   ├── customers/         # Müşteri yönetimi
│   │   ├── addresses/         # Adres yönetimi
│   │   ├── packages/          # Kredi paket yönetimi
│   │   ├── invoices/          # Fatura yönetimi
│   │   ├── earnings/          # Kurye kazanç yönetimi
│   │   └── bank-accounts/     # Banka hesabı yönetimi
│   └── prisma/
│       └── schema.prisma      # Database schema
│
└── frontend/
    ├── app/                   # Next.js App Router
    │   ├── auth/              # Auth sayfaları
    │   └── dashboard/         # Dashboard sayfaları
    ├── components/            # React bileşenleri
    │   ├── ui/                # Shadcn/UI bileşenleri
    │   └── layout/            # Layout bileşenleri
    └── lib/                   # Utility fonksiyonları
        ├── api.ts             # API client
        └── auth.ts            # Auth servisi
```

## 🔐 API Endpoints

### Authentication
- `POST /auth/register` - Kayıt
- `POST /auth/login` - Giriş

### Districts (Admin)
- `GET /districts` - İlçeleri listele
- `POST /districts` - İlçe ekle
- `PATCH /districts/:id` - İlçe güncelle
- `DELETE /districts/:id` - İlçe sil
- `PATCH /districts/:id/toggle-active` - Aktif/pasif yap

### Deliveries
- `GET /deliveries` - Teslimatları listele
- `GET /deliveries/pool` - Teslimat havuzu (boşta olanlar)
- `POST /deliveries` - Teslimat talebi oluştur (Customer)
- `GET /deliveries/:id` - Teslimat detayı
- `PATCH /deliveries/:id/assign` - Teslimat ata (Admin/Courier)
- `PATCH /deliveries/:id/status` - Durum güncelle (Courier)
- `PATCH /deliveries/:id/cancel` - İptal et

### Couriers (Admin)
- `GET /couriers` - Kuryeleri listele
- `POST /couriers` - Kurye ekle
- `GET /couriers/me` - Kendi bilgilerim (Courier)
- `PATCH /couriers/:id` - Kurye güncelle
- `DELETE /couriers/:id` - Kurye sil

### Customers (Admin)
- `GET /customers` - Müşterileri listele
- `POST /customers` - Müşteri ekle
- `GET /customers/me` - Kendi bilgilerim (Customer)
- `PATCH /customers/:id/balance` - Bakiye güncelle
- `PATCH /customers/:id/toggle-credit` - Kredi sistemini aç/kapat

### Addresses (Customer)
- `GET /addresses` - Adresleri listele
- `POST /addresses` - Adres ekle
- `PATCH /addresses/:id` - Adres güncelle
- `DELETE /addresses/:id` - Adres sil

### Packages
- `GET /packages` - Paket taleplerini listele (Admin)
- `GET /packages/me` - Kendi paket taleplerim (Customer)
- `POST /packages` - Paket talebi oluştur (Customer)
- `PATCH /packages/:id/approve` - Paket onayla (Admin)
- `PATCH /packages/:id/reject` - Paket reddet (Admin)

### Invoices
- `GET /invoices` - Faturaları listele
- `POST /invoices` - Fatura yükle (Admin)
- `GET /invoices/:id/download` - Fatura indir

### Earnings (Courier)
- `GET /earnings` - Kazançları listele
- `GET /earnings/summary` - Kazanç özeti
- `PATCH /earnings/:id/payment-status` - Ödeme durumu güncelle (Admin)

### Bank Accounts (Courier)
- `GET /bank-accounts` - Banka hesaplarını listele
- `POST /bank-accounts` - Banka hesabı ekle
- `PATCH /bank-accounts/:id` - Banka hesabı güncelle
- `DELETE /bank-accounts/:id` - Banka hesabı sil

## 🎯 Kullanım Senaryoları

### Admin Paneli
1. İlçe ekleme ve teslimat ücreti belirleme
2. Teslimatları kuryelere drag & drop ile atama
3. Kurye ve müşteri yönetimi
4. Paket taleplerini onaylama
5. Fatura yükleme

### Müşteri Paneli
1. Adres ekleme/düzenleme
2. Teslimat talebi oluşturma
3. Teslimat takibi
4. Kredi paketi satın alma talebi
5. Fatura görüntüleme/indirme

### Kurye Paneli
1. Atanan teslimatları görüntüleme
2. Teslimat durumunu güncelleme
3. Teslimat havuzundan iş alma
4. Kazanç takibi
5. Banka hesabı yönetimi

## 🔒 Güvenlik

- Tüm API endpoint'leri JWT ile korunmaktadır
- Role-Based Access Control (RBAC) ile yetkilendirme
- Şifreler bcrypt ile hash'lenmektedir
- CORS yapılandırması
- Input validation (class-validator + Zod)

## 📝 Database Schema

Ana modeller:
- `User` - Kullanıcılar
- `Customer` - Müşteri profilleri
- `Courier` - Kurye profilleri
- `District` - İlçeler ve teslimat ücretleri
- `Delivery` - Teslimatlar
- `Address` - Müşteri adresleri
- `PackageRequest` - Kredi paket talepleri
- `Invoice` - Faturalar
- `Earnings` - Kurye kazançları
- `BankAccount` - Kurye banka hesapları

## 🛠️ Geliştirme

### Prisma Studio
```bash
cd backend
npm run prisma:studio
```

### Database Migration
```bash
cd backend
npm run prisma:migrate
```

### Backend Build
```bash
cd backend
npm run build
npm run start:prod
```

### Frontend Build
```bash
cd frontend
npm run build
npm run start
```

## 📦 Kredi Paketleri

- **10.000 TL Kredi + 300 TL Hediye**
- **25.000 TL Kredi + 650 TL Hediye**
- **50.000 TL Kredi + 1.500 TL Hediye**

## 🎨 Tasarım

- Modern ve minimal arayüz
- Responsive tasarım (mobil uyumlu)
- Sidebar + Topbar layout
- Shadcn/UI bileşen kütüphanesi
- Tailwind CSS

## 📄 Lisans

Bu proje özel bir ticari ürün olarak geliştirilmiştir.

## 🤝 Katkıda Bulunma

Bu proje kurumsal bir ürün olduğu için katkı kabul edilmemektedir.

## 📞 Destek

Sorularınız için lütfen sistem yöneticisi ile iletişime geçin.

---

**Not:** Bu sistem production ortamında kullanılmadan önce güvenlik testlerinden geçirilmelidir.
