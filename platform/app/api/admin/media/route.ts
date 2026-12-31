import { sql } from "drizzle-orm";
import { adminJson, withOrganisationAdmin } from "@/src/server/auth/admin-api";
import { buildMediaInventory, listPortfolioMedia, type PublishedMediaReference } from "@/src/components/portfolio-media";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return withOrganisationAdmin(request, async ({ principal, database }) => {
    if (!principal.grants.some(g => g.moduleKey === "platform" && g.role === "owner")) {
      return adminJson({ error: "not_authorized" }, 403);
    }

    // Use the current published revision, never the draft or a historical slug alias.
    const slugs = sql.join(listPortfolioMedia().map(({slug}) => sql`${slug}`), sql`, `);
    const result = await database.execute(sql`
      SELECT r.slug, r.name
      FROM app.portfolio_items i
      JOIN app.portfolio_revisions r ON r.id = i.published_revision_id AND r.item_id = i.id
      WHERE i.publication_status = 'published' AND r.slug IN (${slugs})
    `);
    return adminJson({
      assets: buildMediaInventory(result.rows as PublishedMediaReference[]),
      storage: "bundled_public_assets",
    });
  });
}
