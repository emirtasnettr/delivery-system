-- AlterEnum
-- First, update any existing CREDIT_CARD payments to BANK_TRANSFER
UPDATE "deliveries" SET "paymentMethod" = 'BANK_TRANSFER' WHERE "paymentMethod" = 'CREDIT_CARD';

-- Remove CREDIT_CARD from PaymentMethod enum
-- First drop the default constraint
ALTER TABLE "deliveries" ALTER COLUMN "paymentMethod" DROP DEFAULT;

-- Rename old enum
ALTER TYPE "PaymentMethod" RENAME TO "PaymentMethod_old";

-- Create new enum without CREDIT_CARD
CREATE TYPE "PaymentMethod" AS ENUM ('CREDIT', 'BANK_TRANSFER', 'CURRENT_ACCOUNT');

-- Update column type
ALTER TABLE "deliveries" ALTER COLUMN "paymentMethod" TYPE "PaymentMethod" USING "paymentMethod"::text::"PaymentMethod";

-- Drop old enum
DROP TYPE "PaymentMethod_old";

-- Restore default if needed
ALTER TABLE "deliveries" ALTER COLUMN "paymentMethod" SET DEFAULT 'BANK_TRANSFER'::"PaymentMethod";
