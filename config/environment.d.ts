declare module 'sherry-ember/config/environment' {
  type LocationType = 'history' | 'hash' | 'none';

  interface AppConfig {
    environment: string;
    modulePrefix: string;
    rootURL: string;
    locationType: LocationType;
    APP: Record<string, unknown>;

    TURNKEY_AUTH_PROXY_CONFIG_ID: string; // 👈 aquí
  }

  const config: AppConfig;
  export default config;
}
