-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CREDIT', 'BANK_TRANSFER');

-- AlterTable
ALTER TABLE "deliveries" ADD COLUMN     "paymentMethod" "PaymentMethod" NOT NULL DEFAULT 'BANK_TRANSFER';
