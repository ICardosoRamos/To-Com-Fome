-- New enum values must be committed before use as DEFAULT (separate migration).
ALTER TABLE "Order" ALTER COLUMN "status" SET DEFAULT 'PENDING_ACCEPTANCE';
