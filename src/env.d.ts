interface ImportMetaEnv {
  /** Base URL of the portal API. Defaults to "/api" (answered by MSW in the prototype). */
  readonly VITE_API_BASE_URL?: string
  /** Set to "false" to turn the MSW fake API off and call the real API. */
  readonly VITE_USE_MOCKS?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
