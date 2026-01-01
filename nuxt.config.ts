export default defineNuxtConfig({
  devtools: { enabled: true },

  // Directory configuration
  dir: {
    pages: 'app/pages',
  },

  // SSR Configuration
  ssr: true,

  // Modules
  modules: ['@nuxt/ui'],

  // Components from app directory
  components: [{ path: '~/app/components', pathPrefix: false }],

  // Composables from app directory
  imports: {
    dirs: ['app/composables'],
  },

  // UI Configuration
  ui: {
    global: true,
  },

  // Tailwind CSS
  tailwindcss: {
    exposeConfig: true,
  },

  // Runtime Config
  runtimeConfig: {
    public: {
      apiBaseUrl: process.env.API_BASE_URL || 'http://localhost:3000',
    },
  },

  // Build Configuration
  build: {
    transpile: ['@nuxt/ui', 'music-metadata'],
  },

  // Compatibility
  compatibilityDate: '2024-12-01',
});
