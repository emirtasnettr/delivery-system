import { PrismaClient } from '@prisma/client'
import * as bcrypt from 'bcrypt'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // Create admin user
  const adminEmail = 'admin@teslimat.com'
  const adminPassword = 'admin123'
  
  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail },
  })

  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash(adminPassword, 10)
    
    const admin = await prisma.user.create({
      data: {
        email: adminEmail,
        password: hashedPassword,
        role: 'ADMIN',
      },
    })

    console.log('✅ Admin user created:')
    console.log('   Email:', adminEmail)
    console.log('   Password:', adminPassword)
    console.log('   Role: ADMIN')
  } else {
    console.log('ℹ️  Admin user already exists')
  }

  // Create test customer user
  const customerEmail = 'musteri@test.com'
  const customerPassword = 'musteri123'
  
  let testCustomer = await prisma.user.findUnique({
    where: { email: customerEmail },
  })

  if (!testCustomer) {
    const hashedPassword = await bcrypt.hash(customerPassword, 10)
    
    testCustomer = await prisma.user.create({
      data: {
        email: customerEmail,
        password: hashedPassword,
        role: 'CUSTOMER',
      },
    })

    // Create customer profile
    await prisma.customer.create({
      data: {
        userId: testCustomer.id,
        type: 'INDIVIDUAL',
        fullName: 'Test Müşteri',
        phone: '0555 123 45 67',
        creditEnabled: true,
        creditBalance: 5000.00,
        creditSpent: 0,
      },
    })

    console.log('✅ Test customer user created:')
    console.log('   Email:', customerEmail)
    console.log('   Password:', customerPassword)
    console.log('   Role: CUSTOMER')
    console.log('   Credit Balance: 5000.00 ₺')
  } else {
    console.log('ℹ️  Test customer user already exists')
  }

  // Create test courier user
  const courierEmail = 'kurye@test.com'
  const courierPassword = 'kurye123'
  
  let testCourier = await prisma.user.findUnique({
    where: { email: courierEmail },
  })

  if (!testCourier) {
    const hashedPassword = await bcrypt.hash(courierPassword, 10)
    
    testCourier = await prisma.user.create({
      data: {
        email: courierEmail,
        password: hashedPassword,
        role: 'COURIER',
      },
    })

    // Create courier profile
    await prisma.courier.create({
      data: {
        userId: testCourier.id,
        fullName: 'Test Kurye',
        phone: '0555 987 65 43',
        isActive: true,
        earningsPercentage: 50.00, // 50% of delivery fee
      },
    })

    console.log('✅ Test courier user created:')
    console.log('   Email:', courierEmail)
    console.log('   Password:', courierPassword)
    console.log('   Role: COURIER')
  } else {
    console.log('ℹ️  Test courier user already exists')
  }

  // Create some sample districts (Istanbul districts)
  const districts = [
    { name: 'Adalar', deliveryFee: 50 },
    { name: 'Arnavutköy', deliveryFee: 45 },
    { name: 'Ataşehir', deliveryFee: 40 },
    { name: 'Avcılar', deliveryFee: 45 },
    { name: 'Bağcılar', deliveryFee: 40 },
    { name: 'Bahçelievler', deliveryFee: 40 },
    { name: 'Bakırköy', deliveryFee: 40 },
    { name: 'Başakşehir', deliveryFee: 45 },
    { name: 'Bayrampaşa', deliveryFee: 40 },
    { name: 'Beşiktaş', deliveryFee: 35 },
    { name: 'Beykoz', deliveryFee: 45 },
    { name: 'Beylikdüzü', deliveryFee: 50 },
    { name: 'Beyoğlu', deliveryFee: 35 },
    { name: 'Büyükçekmece', deliveryFee: 50 },
    { name: 'Çatalca', deliveryFee: 55 },
    { name: 'Çekmeköy', deliveryFee: 45 },
    { name: 'Esenler', deliveryFee: 40 },
    { name: 'Esenyurt', deliveryFee: 50 },
    { name: 'Eyüpsultan', deliveryFee: 40 },
    { name: 'Fatih', deliveryFee: 35 },
    { name: 'Gaziosmanpaşa', deliveryFee: 40 },
    { name: 'Güngören', deliveryFee: 40 },
    { name: 'Kadıköy', deliveryFee: 35 },
    { name: 'Kağıthane', deliveryFee: 40 },
    { name: 'Kartal', deliveryFee: 45 },
    { name: 'Küçükçekmece', deliveryFee: 45 },
    { name: 'Maltepe', deliveryFee: 40 },
    { name: 'Pendik', deliveryFee: 45 },
    { name: 'Sancaktepe', deliveryFee: 45 },
    { name: 'Sarıyer', deliveryFee: 40 },
    { name: 'Silivri', deliveryFee: 55 },
    { name: 'Sultanbeyli', deliveryFee: 45 },
    { name: 'Sultangazi', deliveryFee: 40 },
    { name: 'Şile', deliveryFee: 60 },
    { name: 'Şişli', deliveryFee: 35 },
    { name: 'Tuzla', deliveryFee: 45 },
    { name: 'Ümraniye', deliveryFee: 40 },
    { name: 'Üsküdar', deliveryFee: 35 },
    { name: 'Zeytinburnu', deliveryFee: 40 },
  ]

  for (const district of districts) {
    const existing = await prisma.district.findUnique({
      where: { name: district.name },
    })

    if (!existing) {
      await prisma.district.create({
        data: {
          name: district.name,
          deliveryFee: district.deliveryFee,
          isActive: true,
        },
      })
      console.log(`✅ District created: ${district.name}`)
    }
  }

  console.log('✨ Seeding completed!')
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
