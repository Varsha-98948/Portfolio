/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Optional. A server endpoint for Aion; without it, Aion Lite answers locally. */
  readonly VITE_AION_ENDPOINT?: string;
}
