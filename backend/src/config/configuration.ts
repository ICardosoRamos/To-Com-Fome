export default () => ({
  env: process.env.NODE_ENV ?? 'development',
  port: parseInt(process.env.PORT ?? '3000', 10),
  database: {
    url: process.env.DATABASE_URL,
  },
  cors: {
    origin: parseCorsOrigin(process.env.CORS_ORIGIN),
  },
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  },
  security: {
    paymentWebhookSecret: process.env.PAYMENT_WEBHOOK_SECRET ?? '',
  },
});

function parseCorsOrigin(raw: string | undefined): boolean | string[] {
  if (raw === undefined || raw === '' || raw === '*') {
    return true;
  }
  const list = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return list.length ? list : true;
}
