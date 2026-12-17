import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Client } from "pg";
import { authSchema, organisationSchema } from "./schema";

export type AppDatabase = NodePgDatabase<typeof organisationSchema>;
export type AuthDatabase = NodePgDatabase<typeof authSchema>;

export interface HyperdriveBinding {
  readonly connectionString: string;
}

async function connect(connectionString: string) {
  if (connectionString.trim().length === 0) {
    throw new Error("A database connection string is required.");
  }
  const client = new Client({ connectionString });
  await client.connect();
  return {
    client,
    close: async () => {
      await client.end();
    },
  };
}

/**
 * Hyperdrive owns the shared connection pool. A Worker invocation creates
 * one short-lived driver client and closes it after the request completes.
 */
export async function connectAppDatabase(binding: HyperdriveBinding) {
  const connection = await connect(binding.connectionString);
  return {
    db: drizzle(connection.client, { schema: organisationSchema }),
    close: connection.close,
  };
}

export async function connectAuthDatabase(binding: HyperdriveBinding) {
  const connection = await connect(binding.connectionString);
  return {
    db: drizzle(connection.client, { schema: authSchema }),
    close: connection.close,
  };
}

/**
 * Separate credential path for the one-time Owner bootstrap function.
 * The database role can execute that function but cannot query or mutate
 * administrator tables directly.
 */
export async function connectBootstrapDatabase(binding: HyperdriveBinding) {
  return connectAppDatabase(binding);
}
