declare namespace Cloudflare {
  interface Env {
    HYPERDRIVE_APP: {
      readonly connectionString: string;
    };
    HYPERDRIVE_AUTH: {
      readonly connectionString: string;
    };
    HYPERDRIVE_BOOTSTRAP?: {
      readonly connectionString: string;
    };
    ADMIN_BOOTSTRAP_TOKEN?: string;
    NOTIFICATION_EMAIL_ACCOUNT?: string;
    NOTIFICATION_EMAIL_TOKEN?: string;
    NOTIFICATION_EMAIL_FROM?: string;
    NOTIFICATION_EMAIL_INTERNAL?: string;
    NOTIFICATION_EMAIL_ALLOWLIST?: string;
    NOTIFICATION_SCHEDULER_TOKEN?: string;
    BETTER_AUTH_SECRET: string;
    BETTER_AUTH_URL: string;
  }
}
