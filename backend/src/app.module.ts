import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { DistrictsModule } from './districts/districts.module';
import { DeliveriesModule } from './deliveries/deliveries.module';
import { CouriersModule } from './couriers/couriers.module';
import { CustomersModule } from './customers/customers.module';
import { AddressesModule } from './addresses/addresses.module';
import { PackagesModule } from './packages/packages.module';
import { InvoicesModule } from './invoices/invoices.module';
import { EarningsModule } from './earnings/earnings.module';
import { BankAccountsModule } from './bank-accounts/bank-accounts.module';
import { NotificationsModule } from './notifications/notifications.module';
import { CurrentAccountsModule } from './current-accounts/current-accounts.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    DistrictsModule,
    DeliveriesModule,
    CouriersModule,
    CustomersModule,
    AddressesModule,
    PackagesModule,
    InvoicesModule,
    EarningsModule,
    BankAccountsModule,
    NotificationsModule,
    CurrentAccountsModule,
  ],
})
export class AppModule {}
