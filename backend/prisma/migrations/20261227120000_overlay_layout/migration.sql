-- Custom OBS overlays from the overlay builder. Additive: a new table only.
CREATE TABLE "overlay_layout" (
    "id" TEXT NOT NULL,
    "tournamentId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "publicKey" TEXT NOT NULL,
    "width" INTEGER NOT NULL DEFAULT 1920,
    "height" INTEGER NOT NULL DEFAULT 1080,
    "theme" JSONB,
    "widgets" JSONB NOT NULL DEFAULT '[]',
    "createdById" TEXT,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "overlay_layout_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "overlay_layout_publicKey_key" ON "overlay_layout"("publicKey");

-- CreateIndex
CREATE INDEX "overlay_layout_tournamentId_idx" ON "overlay_layout"("tournamentId");

-- AddForeignKey
ALTER TABLE "overlay_layout" ADD CONSTRAINT "overlay_layout_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "tournament"("id") ON DELETE CASCADE ON UPDATE CASCADE;
