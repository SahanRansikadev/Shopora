ALTER TABLE "SellerStore"
ADD COLUMN "isRemoved" BOOLEAN NOT NULL DEFAULT false;

UPDATE "UserProfile"
SET "role" = 'CUSTOMER'
WHERE "role" = 'SELLER'
  AND "id" IN (
    SELECT "ownerId"
    FROM "SellerStore"
    WHERE "status" <> 'APPROVED'
  );
