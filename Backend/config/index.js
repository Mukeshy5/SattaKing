const path = require('node:path')
const { z } = require('zod')
require('dotenv').config({ path: path.join(__dirname, '../.env'), quiet: true })
const config = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  MONGO_URI: z.string().min(1),
  MONGO_DB: z.string().regex(/^[\w-]+$/).default('city_number_game'),
  CLIENT_ORIGINS: z.string().min(1).transform(v => v.split(',').map(x => new URL(x.trim()).origin)),
  JWT_SECRET: z.string().min(40),
  ADMIN_EMAIL: z.email().toLowerCase(),
  ADMIN_PASSWORD: z.preprocess(v => v || undefined, z.string().min(12).max(72).optional()),
  STARTING_CREDITS: z.coerce.number().int().min(1).max(1000000).default(1000),
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0)
}).safeParse(process.env)
if (!config.success) throw new Error('Check environment variables: ' + config.error.issues.map(i => i.path.join('.')).join(', '))
module.exports = config.data
