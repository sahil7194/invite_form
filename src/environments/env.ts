import type { Env } from './env.model';

/**
 * Local environment (default): `npm start` and `npm run build:local`.
 * Staging and production builds swap this file for env-stg.ts / env-prod.ts (see angular.json).
 */
export const env: Env = {
  name: 'local',
  production: false,
  apiUrl: 'http://localhost:8080/api',
};
