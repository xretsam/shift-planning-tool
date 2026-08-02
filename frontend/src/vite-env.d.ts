interface ImportMetaEnv {
  readonly VITE_API_URL: string;

  readonly VITE_AUTH_MODE:
    | 'keycloak'
    | 'stub';

  readonly VITE_KEYCLOAK_URL?: string;
  readonly VITE_KEYCLOAK_REALM?: string;
  readonly VITE_KEYCLOAK_CLIENT_ID?: string;

  readonly VITE_STUB_SUBJECT?: string;
  readonly VITE_STUB_EMAIL?: string;
  readonly VITE_STUB_USERNAME?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
