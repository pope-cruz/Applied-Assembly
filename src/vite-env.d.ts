/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string
  readonly VITE_SUPABASE_ANON_KEY: string
  /** Optional. Error reports go to this Sentry project when set. */
  readonly VITE_SENTRY_DSN?: string
  /** Set by Vercel at build time: production, preview, or development. */
  readonly VITE_VERCEL_ENV?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
