ALTER TABLE "SellerStore"
ADD COLUMN "approvedTypes" "StoreType"[] NOT NULL DEFAULT ARRAY[]::"StoreType"[],
ADD COLUMN "pendingTypes" "StoreType"[] NOT NULL DEFAULT ARRAY[]::"StoreType"[];

UPDATE "SellerStore"
SET "approvedTypes" = ARRAY["storeType"]::"StoreType"[]
WHERE "status" = 'APPROVED';

UPDATE "SellerStore"
SET "pendingTypes" = ARRAY["storeType"]::"StoreType"[]
WHERE "status" = 'PENDING';

INSERT INTO "Category" ("id", "name", "slug", "description", "isActive", "createdAt", "updatedAt")
VALUES (gen_random_uuid(), 'Other', 'other', NULL, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("slug") DO NOTHING;
