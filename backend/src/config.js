export const config = {
  port: Number(process.env.PORT) || 3001,
  corsOrigin: process.env.CORS_ORIGIN || '*',
  adminInitialPassword: process.env.ADMIN_INITIAL_PASSWORD || '',
  requestInitialPassword: process.env.REQUEST_INITIAL_PASSWORD || '',
  cfAccountId: process.env.CLOUDFLARE_ACCOUNT_ID || '',
  cfD1DatabaseId: process.env.CLOUDFLARE_D1_DATABASE_ID || '',
  cfApiToken: process.env.CLOUDFLARE_API_TOKEN || '',
  cfStateId: process.env.CLOUDFLARE_STATE_ID || 'main',
}
