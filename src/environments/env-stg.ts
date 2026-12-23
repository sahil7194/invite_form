import type { Env } from './env.model';

/** Staging environment: used by `npm run start:stg` and `npm run build:stg`. */
export const env: Env = {
  name: 'staging',
  production: true,
  // TODO: replace with the staging API URL.
  apiUrl: 'https://bgvbackend-production.up.railway.app/api',
};
