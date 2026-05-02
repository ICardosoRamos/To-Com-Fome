-- User: um único `role` -> array `roles` (vários papéis por conta).

ALTER TABLE "User" ADD COLUMN "roles" "UserRole"[];

UPDATE "User" SET "roles" = ARRAY["role"]::"UserRole"[];

ALTER TABLE "User" ALTER COLUMN "roles" SET NOT NULL;

ALTER TABLE "User" DROP COLUMN "role";

ALTER TABLE "User" ALTER COLUMN "roles" SET DEFAULT ARRAY['CUSTOMER']::"UserRole"[];
