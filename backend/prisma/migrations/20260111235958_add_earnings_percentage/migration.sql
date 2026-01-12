-- AlterTable
ALTER TABLE "couriers" ADD COLUMN "earningsPercentage" DECIMAL(5,2) NOT NULL DEFAULT 50.00;

-- Update existing couriers: Set default percentage to 50%
-- (If you need to preserve old earningsPerJob values, you can calculate percentage here)
UPDATE "couriers" SET "earningsPercentage" = 50.00 WHERE "earningsPercentage" IS NULL;

-- DropTable
ALTER TABLE "couriers" DROP COLUMN "earningsPerJob";
