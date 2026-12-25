-- AlterTable
ALTER TABLE "Doctor" ADD COLUMN     "code" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "seq" SERIAL NOT NULL;

-- AlterTable
ALTER TABLE "PatientProfile" ADD COLUMN     "code" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "seq" SERIAL NOT NULL;

-- Backfill unique human-readable codes before the unique index is created below,
-- since every existing row currently shares the '' default.
UPDATE "Doctor" SET "code" =
  lpad("seq"::text, 4, '0') || '-' || to_char("createdAt", 'MM') || '-' || to_char("createdAt", 'YY');
UPDATE "PatientProfile" SET "code" =
  lpad("seq"::text, 4, '0') || '-' || to_char("createdAt", 'MM') || '-' || to_char("createdAt", 'YY');

-- CreateIndex
CREATE UNIQUE INDEX "Doctor_code_key" ON "Doctor"("code");

-- CreateIndex
CREATE UNIQUE INDEX "PatientProfile_code_key" ON "PatientProfile"("code");
