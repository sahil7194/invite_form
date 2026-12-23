import type { Env } from './env.model';

/** Production environment: used by `npm run build:prod`. */
export const env: Env = {
  name: 'production',
  production: true,
  // TODO: replace with the production API URL.
  apiUrl: 'https://api.example.com/api',
};
