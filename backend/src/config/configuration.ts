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
    loginCodeSecret: process.env.LOGIN_CODE_SECRET ?? '',
  },
  mail: {
    from: process.env.MAIL_FROM ?? 'no-reply@tocomfome.local',
    host: process.env.SMTP_HOST ?? '',
    port: parseInt(process.env.SMTP_PORT ?? '587', 10),
    secure: (process.env.SMTP_SECURE ?? 'false') === 'true',
    user: process.env.SMTP_USER ?? '',
    pass: process.env.SMTP_PASS ?? '',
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
