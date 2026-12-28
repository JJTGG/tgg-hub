import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig(({ isPreview }) => ({
  worker: defineWorker({
    name: "tgg-hub-platform",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-17",
    compatibilityFlags: ["nodejs_compat"],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      // The database resources below are development-only. Never inherit them into production.
      ...(isPreview
        ? {
            HYPERDRIVE_APP: bindings.hyperdrive({ id: "86ac84878bd04b3c8fdc3c402614323e" }),
            HYPERDRIVE_AUTH: bindings.hyperdrive({ id: "cdda0a29478b42b0ad4413d82f626580" }),
            HYPERDRIVE_BOOTSTRAP: bindings.hyperdrive({ id: "fbca01c81100444c8223a3aaaf5c4255" }),
            BETTER_AUTH_URL: bindings.text("https://development-platform-tgg-hub-platform.abdjabbarbakre.workers.dev"),
            BETTER_AUTH_SECRET: bindings.secret(),
            ADMIN_BOOTSTRAP_TOKEN: bindings.secret(),
          }
        : {}),
    },
  }),
}));
