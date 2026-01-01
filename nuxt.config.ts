export default defineNuxtConfig({
  devtools: { enabled: true },
  
  // SSR Configuration
  ssr: true,
  
  // Modules
  modules: [
    '@nuxt/ui'
  ],
  
  // UI Configuration
  ui: {
    global: true,
    icons: 'heroicons'
  },
  
  // Tailwind CSS
  tailwindcss: {
    exposeConfig: true
  },
  
  // Runtime Config
  runtimeConfig: {
    public: {
      apiBaseUrl: process.env.API_BASE_URL || 'http://localhost:3000'
    }
  },
  
  // Build Configuration
  build: {
    transpile: ['@nuxt/ui', 'music-metadata']
  },
  
  // Compatibility
  compatibilityDate: '2024-12-01'
})
