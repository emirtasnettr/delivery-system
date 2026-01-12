-- AlterEnum
ALTER TYPE "PaymentMethod" ADD VALUE 'CURRENT_ACCOUNT';

-- AlterTable
ALTER TABLE "customers" ADD COLUMN     "currentAccountEnabled" BOOLEAN NOT NULL DEFAULT false;
