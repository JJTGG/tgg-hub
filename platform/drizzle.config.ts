import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/db/schema.ts",
  out: "./drizzle",
  schemaFilter: ["app", "auth"],
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "postgres://drizzle:drizzle@localhost:5432/tgg_hub",
  },
  strict: true,
  verbose: true,
});
