import * as Joi from 'joi';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  PORT: Joi.number().port().default(3000),
  DATABASE_URL: Joi.string().required(),
  CORS_ORIGIN: Joi.string().optional().allow('', '*'),
  /** Em produção é obrigatório definir no ambiente; em dev/test há default só para UX local. */
  JWT_SECRET: Joi.string()
    .min(16)
    .when('NODE_ENV', {
      is: 'production',
      then: Joi.string().min(16).required(),
      otherwise: Joi.string()
        .min(16)
        .default('dev-only-jwt-secret-min-16-chars-ok'),
    }),
  JWT_EXPIRES_IN: Joi.string().default('7d'),
  /** Webhook MOCK: em dev recebe default; em produção configure no secrets manager. */
  PAYMENT_WEBHOOK_SECRET: Joi.string().when('NODE_ENV', {
    is: 'production',
    then: Joi.string().optional().allow(''),
    otherwise: Joi.string().default('dev-webhook-secret-local-only'),
  }),
  LOGIN_CODE_SECRET: Joi.string().when('NODE_ENV', {
    is: 'production',
    then: Joi.string().min(16).required(),
    otherwise: Joi.string().min(16).default('dev-login-code-secret-12345'),
  }),
  MAIL_FROM: Joi.string().email().default('no-reply@tocomfome.local'),
  SMTP_HOST: Joi.string().optional().allow(''),
  SMTP_PORT: Joi.number().port().default(587),
  SMTP_SECURE: Joi.string().valid('true', 'false').default('false'),
  SMTP_USER: Joi.string().optional().allow(''),
  SMTP_PASS: Joi.string().optional().allow(''),
});
