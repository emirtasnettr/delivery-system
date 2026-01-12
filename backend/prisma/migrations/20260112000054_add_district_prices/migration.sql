-- CreateTable
CREATE TABLE "district_prices" (
    "id" TEXT NOT NULL,
    "fromDistrictId" TEXT NOT NULL,
    "toDistrictId" TEXT NOT NULL,
    "price" DECIMAL(10,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "district_prices_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "district_prices_fromDistrictId_toDistrictId_key" ON "district_prices"("fromDistrictId", "toDistrictId");

-- AddForeignKey
ALTER TABLE "district_prices" ADD CONSTRAINT "district_prices_fromDistrictId_fkey" FOREIGN KEY ("fromDistrictId") REFERENCES "districts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "district_prices" ADD CONSTRAINT "district_prices_toDistrictId_fkey" FOREIGN KEY ("toDistrictId") REFERENCES "districts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
