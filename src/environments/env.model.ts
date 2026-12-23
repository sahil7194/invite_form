/** Shape every src/environments/env*.ts file must export as `env`. */
export interface Env {
  name: 'local' | 'staging' | 'production';
  production: boolean;
  /** Base URL of the BGV API, without a trailing slash. */
  apiUrl: string;
}
