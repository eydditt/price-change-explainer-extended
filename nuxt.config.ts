export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  devtools: { enabled: false },
  css: ['~/assets/css/main.css'],
  nitro: { preset: 'node-server', esbuild: { options: { target: 'es2022' } }, externals: { inline: ['bcryptjs', 'zod', 'exceljs'] } },
  app: {
    head: {
      title: 'Price Change Explainer Extended',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: 'Supplier price submission and procurement cost intelligence.' }
      ]
    }
  },
  runtimeConfig: {
    appDbPath: process.env.APP_DB_PATH || './data/app.sqlite',
    cookieSecure: process.env.APP_COOKIE_SECURE === 'true'
  }
})
