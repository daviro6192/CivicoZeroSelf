-- CreateTable
CREATE TABLE "_BuildingSuppliers" (
    "A" UUID NOT NULL,
    "B" UUID NOT NULL,

    CONSTRAINT "_BuildingSuppliers_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_BuildingSuppliers_B_index" ON "_BuildingSuppliers"("B");

-- AddForeignKey
ALTER TABLE "_BuildingSuppliers" ADD CONSTRAINT "_BuildingSuppliers_A_fkey" FOREIGN KEY ("A") REFERENCES "buildings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_BuildingSuppliers" ADD CONSTRAINT "_BuildingSuppliers_B_fkey" FOREIGN KEY ("B") REFERENCES "suppliers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
