import { Module } from '@nestjs/common';
import { CurrentAccountsService } from './current-accounts.service';
import { CurrentAccountsController } from './current-accounts.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [CurrentAccountsController],
  providers: [CurrentAccountsService],
})
export class CurrentAccountsModule {}
