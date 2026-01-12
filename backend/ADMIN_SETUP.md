# 🔐 Admin (Operasyon Merkezi) Giriş Bilgileri

## Admin Kullanıcısı Oluşturma

Admin kullanıcısını oluşturmak için iki yöntem var:

### Yöntem 1: Seed Script ile (Önerilen)

Backend klasöründe şu komutu çalıştırın:

```bash
cd backend
npm run prisma:seed
```

Bu komut:
- Admin kullanıcısı oluşturur
- İstanbul'un tüm ilçelerini ekler

**Admin Giriş Bilgileri:**
- **Email:** `admin@teslimat.com`
- **Şifre:** `admin123`
- **Rol:** ADMIN

### Yöntem 2: Prisma Studio ile Manuel

1. Prisma Studio'yu açın:
```bash
cd backend
npm run prisma:studio
```

2. `User` tablosuna gidin
3. "Add record" butonuna tıklayın
4. Şu bilgileri girin:
   - `email`: `admin@teslimat.com`
   - `password`: (bcrypt hash - aşağıdaki komutu kullanın)
   - `role`: `ADMIN`

**Şifre Hash Oluşturma:**

Node.js REPL'de:
```javascript
const bcrypt = require('bcrypt');
bcrypt.hash('admin123', 10).then(hash => console.log(hash));
```

Veya seed script'i çalıştırdıktan sonra admin zaten oluşturulmuş olacak.

## Giriş Yapma

1. Frontend'i açın: `http://localhost:3000`
2. Login sayfasına gidin
3. Şu bilgileri girin:
   - Email: `admin@teslimat.com`
   - Şifre: `admin123`

## Güvenlik Notu

⚠️ **ÖNEMLİ:** Production ortamında mutlaka şifreyi değiştirin!

Şifreyi değiştirmek için:
1. Prisma Studio'yu açın
2. Admin kullanıcısını bulun
3. Password alanını yeni hash ile güncelleyin

Veya backend'de bir şifre değiştirme endpoint'i ekleyebilirsiniz.
