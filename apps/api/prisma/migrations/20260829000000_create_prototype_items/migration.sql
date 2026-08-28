CREATE TYPE "PrototypeStatus" AS ENUM ('AVAILABLE', 'INSPECTING', 'SOLD');

CREATE TABLE "prototype_items" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "grade" TEXT NOT NULL,
    "status" "PrototypeStatus" NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "prototype_items_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "prototype_items_code_key" ON "prototype_items"("code");
CREATE INDEX "prototype_items_status_idx" ON "prototype_items"("status");
