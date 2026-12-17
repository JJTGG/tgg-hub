declare namespace Cloudflare {
  interface Env {
    HYPERDRIVE_APP: {
      readonly connectionString: string;
    };
    HYPERDRIVE_AUTH: {
      readonly connectionString: string;
    };
    BETTER_AUTH_SECRET: string;
    BETTER_AUTH_URL: string;
  }
}
