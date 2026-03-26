-- Usuários iniciais para o primeiro deploy (dev/staging/prod até trocarem senhas).
-- Login (todos com a mesma senha): SenhaInicial123!
-- Hash bcrypt cost 12, alinhado ao AuthService (bcrypt rounds 12).
-- Remover ou alterar esta seed em produção real após provisionar contas reais.

-- Loja (dono / STORE_ADMIN)
INSERT INTO "User" ("id", "email", "passwordHash", "phone", "fullName", "role", "createdAt", "updatedAt")
VALUES (
  'c0ffee00-0001-4000-8000-000000000001',
  'loja@seed.tocomfome.local',
  '$2b$12$iE23Kmb4Xjk8ViryjlY1u.NHkXUNy9JEFUN0B3mUhEt7oppU/fTIm',
  NULL,
  'Loja (seed)',
  'STORE_ADMIN',
  NOW(),
  NOW()
)
ON CONFLICT ("email") DO NOTHING;

-- Entregador (COURIER)
INSERT INTO "User" ("id", "email", "passwordHash", "phone", "fullName", "role", "createdAt", "updatedAt")
VALUES (
  'c0ffee00-0002-4000-8000-000000000002',
  'motoboy@seed.tocomfome.local',
  '$2b$12$iE23Kmb4Xjk8ViryjlY1u.NHkXUNy9JEFUN0B3mUhEt7oppU/fTIm',
  NULL,
  'Entregador (seed)',
  'COURIER',
  NOW(),
  NOW()
)
ON CONFLICT ("email") DO NOTHING;

-- Cliente final (CUSTOMER)
INSERT INTO "User" ("id", "email", "passwordHash", "phone", "fullName", "role", "createdAt", "updatedAt")
VALUES (
  'c0ffee00-0003-4000-8000-000000000003',
  'cliente@seed.tocomfome.local',
  '$2b$12$iE23Kmb4Xjk8ViryjlY1u.NHkXUNy9JEFUN0B3mUhEt7oppU/fTIm',
  NULL,
  'Cliente (seed)',
  'CUSTOMER',
  NOW(),
  NOW()
)
ON CONFLICT ("email") DO NOTHING;

-- Perfil de entregador (como no register com role COURIER)
INSERT INTO "CourierProfile" ("id", "userId", "document", "vehicle", "createdAt", "updatedAt")
VALUES (
  'c0ffee00-0004-4000-8000-000000000004',
  'c0ffee00-0002-4000-8000-000000000002',
  NULL,
  NULL,
  NOW(),
  NOW()
)
ON CONFLICT ("userId") DO NOTHING;
