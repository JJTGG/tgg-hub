import { env } from "cloudflare:workers";
import { connectAppDatabase } from "../../../db/connection";
import { getPublicOrganisationSite, type PublicOrganisationSite } from "../application/get-public-organisation-experience";
import { createOrganisationPersistence } from "./organisation-persistence";

export interface PublicSiteReadResult {
  readonly site: PublicOrganisationSite;
  readonly available: boolean;
}

const emptySite: PublicOrganisationSite = { organisation: null, configuration: null };

/** No cookies, auth connection, draft access, or caller-controlled revision IDs. */
export async function loadPublicOrganisationSite(): Promise<PublicSiteReadResult> {
  const connectionString = env.HYPERDRIVE_APP?.connectionString;
  if (!connectionString) return { site: emptySite, available: false };

  let connection: Awaited<ReturnType<typeof connectAppDatabase>> | undefined;
  try {
    connection = await connectAppDatabase({ connectionString });
    const { publicReadRepository } = createOrganisationPersistence(connection.db);
    return { site: await getPublicOrganisationSite(publicReadRepository), available: true };
  } catch {
    // No connection strings, SQL, or database error details in public responses or logs.
    console.warn("Published Organisation data could not be loaded.");
    return { site: emptySite, available: false };
  } finally {
    // Cleanup failures must not override the safe public result.
    await connection?.close().catch(() => undefined);
  }
}
