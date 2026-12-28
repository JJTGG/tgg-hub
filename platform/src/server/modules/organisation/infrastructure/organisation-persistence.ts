import { sql } from "drizzle-orm";
import type { AppDatabase } from "../../../db/connection";
import type {
  OrganisationConfigurationAggregate,
  OrganisationConfigurationRevision,
  OrganisationProfile,
  OrganisationProfileAggregate,
  OrganisationProfileRevision,
  OrganisationPublicConfiguration,
} from "../domain/organisation";

type QueryRows<T> = { readonly rows: T[] };
type DbExecutor = Pick<AppDatabase, "execute">;

function rows<T>(result: unknown): T[] {
  return (result as QueryRows<T>).rows;
}

function first<T>(result: unknown): T | null {
  return rows<T>(result)[0] ?? null;
}

interface AggregateRow {
  organisationId: string;
  version: number;
  draftRevisionId: string | null;
  publishedRevisionId: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

interface RevisionRow<T> {
  id: string;
  organisationId: string;
  version: number;
  snapshot: T;
  createdAt: Date | string;
  createdByAdminId: string;
}

const PROFILE_ORGANISATION_KEY = "tgg-hub";

function asDate(value: Date | string): Date {
  const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error("A persisted timestamp could not be parsed.");
  }
  return date;
}

function toProfileAggregate(row: AggregateRow): OrganisationProfileAggregate {
  return {
    ...row,
    createdAt: asDate(row.createdAt),
    updatedAt: asDate(row.updatedAt),
  };
}

function toConfigurationAggregate(row: AggregateRow): OrganisationConfigurationAggregate {
  return {
    ...row,
    createdAt: asDate(row.createdAt),
    updatedAt: asDate(row.updatedAt),
  };
}

async function loadConfigurationSnapshot(
  tx: DbExecutor,
  revisionId: string,
  organisationId: string,
  createdAt: Date,
): Promise<OrganisationPublicConfiguration | null> {
  const sections = rows<{
    id: string; key: string; title: string; visible: boolean; position: number;
  }>(await tx.execute(sql`
    SELECT id, section_key AS "key", title, visible, position
    FROM app.organisation_homepage_sections
    WHERE revision_id = ${revisionId}::uuid
    ORDER BY position ASC
  `));
  const sectionIds = sections.map((section) => section.id);
  const contentRows = sectionIds.length === 0
    ? []
    : rows<{ sectionId: string; contentRecordId: string; position: number }>(
        await tx.execute(sql`
          SELECT section_id AS "sectionId", content_record_id AS "contentRecordId", position
          FROM app.organisation_homepage_section_content_records
          WHERE section_id IN (${sql.join(
            sectionIds.map((sectionId) => sql`${sectionId}::uuid`),
            sql`, `,
          )})
          ORDER BY position ASC
        `),
      );
  const contentBySection = new Map<string, string[]>();
  for (const item of contentRows) {
    const values = contentBySection.get(item.sectionId) ?? [];
    values.push(item.contentRecordId);
    contentBySection.set(item.sectionId, values);
  }

  const navigationItems = rows<{
    id: string; label: string; href: string; visible: boolean; position: number;
  }>(await tx.execute(sql`
    SELECT item_key AS "id", label, href, visible, position
    FROM app.organisation_navigation_items
    WHERE revision_id = ${revisionId}::uuid
    ORDER BY position ASC
  `));

  const footerLinks = rows<{
    id: string; group: string; label: string; href: string; visible: boolean; position: number;
  }>(await tx.execute(sql`
    SELECT item_key AS "id", group_key AS "group", label, href, visible, position
    FROM app.organisation_footer_links
    WHERE revision_id = ${revisionId}::uuid
    ORDER BY group_key ASC, position ASC
  `));

  const officialChannels = rows<{ id: string; label: string; href: string }>(
    await tx.execute(sql`
      SELECT channel_key AS "id", label, href
      FROM app.organisation_official_channels
      WHERE revision_id = ${revisionId}::uuid
      ORDER BY channel_key ASC
    `),
  );

  const brandAssets = rows<{ id: string; role: string; mediaAssetId: string }>(
    await tx.execute(sql`
      SELECT asset_key AS "id", role, media_asset_id AS "mediaAssetId"
      FROM app.organisation_brand_assets
      WHERE revision_id = ${revisionId}::uuid
      ORDER BY asset_key ASC
    `),
  );

  return {
    organisationId,
    homepageSections: sections.map((section) => ({
      key: section.key,
      title: section.title,
      visible: section.visible,
      position: section.position,
      contentRecordIds: contentBySection.get(section.id) ?? [],
    })),
    navigationItems,
    footerLinks,
    officialChannels,
    brandAssets,
    updatedAt: createdAt,
  };
}

export function createOrganisationPersistence(database: AppDatabase) {
  const profileRepository = {
    async getAggregate(): Promise<unknown> {
      const aggregate = first<AggregateRow>(await database.execute(sql`
        SELECT p.organisation_id AS "organisationId",
          p.version,
          p.draft_revision_id AS "draftRevisionId",
          p.published_revision_id AS "publishedRevisionId",
          p.created_at AS "createdAt",
          p.updated_at AS "updatedAt"
        FROM app.organisation_profiles p
        INNER JOIN app.organisations o ON o.id = p.organisation_id
        WHERE o.organisation_key = ${PROFILE_ORGANISATION_KEY}
        LIMIT 1
      `));
      return aggregate ? toProfileAggregate(aggregate) : null;
    },

    async recordPreview(input: { readonly actorId: string; readonly organisationId: string; readonly revisionId: string; readonly previewedAt: Date }): Promise<void> {
      await database.execute(sql`
        INSERT INTO app.audit_events
          (actor_admin_id, action_key, target_type, target_id, revision_id, changed_fields, summary, occurred_at)
        VALUES (
          ${input.actorId}::uuid, 'organisation.profile.previewed',
          'organisation_profile', ${input.organisationId}::uuid, ${input.revisionId}::uuid,
          ARRAY['revisionId']::text[], 'Organisation profile revision previewed', ${input.previewedAt}
        )
      `);
    },

    async getRevision(revisionId: string): Promise<unknown> {
      const revision = first<RevisionRow<OrganisationProfileRevision["snapshot"]>>(
        await database.execute(sql`
          SELECT id, organisation_id AS "organisationId", version, snapshot,
            created_at AS "createdAt", created_by_admin_id AS "createdByAdminId"
          FROM app.organisation_profile_revisions
          WHERE id = ${revisionId}::uuid
          LIMIT 1
        `),
      );
      return revision ? { ...revision, createdAt: asDate(revision.createdAt) } : null;
    },

    async getPublishedProfile(): Promise<OrganisationProfile | null> {
      return database.transaction(async (tx) => {
        const row = first<{
          organisationId: string;
          organisationCreatedAt: Date | string;
          id: string;
          version: number;
          snapshot: OrganisationProfileRevision["snapshot"];
          createdAt: Date | string;
          createdByAdminId: string;
        }>(await tx.execute(sql`
          SELECT o.id AS "organisationId",
            o.created_at AS "organisationCreatedAt",
            r.id,
            r.version,
            r.snapshot,
            r.created_at AS "createdAt",
            r.created_by_admin_id AS "createdByAdminId"
          FROM app.organisations o
          INNER JOIN app.organisation_profiles p ON p.organisation_id = o.id
          INNER JOIN app.organisation_profile_revisions r
            ON r.id = p.published_revision_id AND r.organisation_id = o.id
          WHERE o.organisation_key = ${PROFILE_ORGANISATION_KEY}
          LIMIT 1
        `));
        if (!row) return null;
        return {
          ...row.snapshot,
          id: row.organisationId,
          createdAt: asDate(row.organisationCreatedAt),
          updatedAt: asDate(row.createdAt),
        };
      });
    },

    async saveDraft(input: {
      readonly organisationId: string;
      readonly expectedVersion: number;
      readonly snapshot: OrganisationProfileRevision["snapshot"];
      readonly actorId: string;
      readonly createdAt: Date;
      readonly source?: "edit" | "restore";
    }) {
      return database.transaction(async (tx) => {
        const aggregate = first<AggregateRow>(await tx.execute(sql`
          SELECT p.organisation_id AS "organisationId",
            p.version,
            p.draft_revision_id AS "draftRevisionId",
            p.published_revision_id AS "publishedRevisionId",
            p.created_at AS "createdAt",
            p.updated_at AS "updatedAt"
          FROM app.organisation_profiles p
          INNER JOIN app.organisations o ON o.id = p.organisation_id
          WHERE o.organisation_key = ${PROFILE_ORGANISATION_KEY}
          FOR UPDATE
        `));
        if (!aggregate || aggregate.organisationId !== input.organisationId) return { status: "not_found" as const };
        if (aggregate.version !== input.expectedVersion) return { status: "conflict" as const };

        const current = aggregate.publishedRevisionId
          ? first<{ slug: string }>(await tx.execute(sql`
              SELECT snapshot->>'slug' AS slug
              FROM app.organisation_profile_revisions
              WHERE id = ${aggregate.publishedRevisionId}::uuid
            `))
          : null;
        const slugUsed = first<{ exists: boolean }>(await tx.execute(sql`
          SELECT EXISTS(
            SELECT 1 FROM app.organisation_slug_history
            WHERE previous_slug = ${input.snapshot.slug}
          ) AS exists
        `));
        if (slugUsed?.exists && current?.slug !== input.snapshot.slug) {
          return { status: "conflict" as const };
        }

        const revisionId = crypto.randomUUID();
        const nextVersion = aggregate.version + 1;
        await tx.execute(sql`
          INSERT INTO app.organisation_profile_revisions
            (id, organisation_id, version, snapshot, created_at, created_by_admin_id)
          VALUES (
            ${revisionId}::uuid,
            ${aggregate.organisationId}::uuid,
            ${nextVersion},
            ${JSON.stringify(input.snapshot)}::jsonb,
            ${input.createdAt},
            ${input.actorId}::uuid
          )
        `);
        const updated = first<AggregateRow>(await tx.execute(sql`
          UPDATE app.organisation_profiles
          SET draft_revision_id = ${revisionId}::uuid,
            version = ${nextVersion},
            updated_at = ${input.createdAt}
          WHERE organisation_id = ${aggregate.organisationId}::uuid
            AND version = ${input.expectedVersion}
          RETURNING organisation_id AS "organisationId", version,
            draft_revision_id AS "draftRevisionId",
            published_revision_id AS "publishedRevisionId",
            created_at AS "createdAt", updated_at AS "updatedAt"
        `));
        if (!updated) return { status: "conflict" as const };

        const actionKey = input.source === "restore" ? "organisation.profile.restored_as_draft" : "organisation.profile.draft_saved";
        const summary = input.source === "restore" ? "Organisation profile restored as a new draft" : "Organisation profile draft saved";
        await tx.execute(sql`
          INSERT INTO app.audit_events
            (actor_admin_id, action_key, target_type, target_id, aggregate_version,
             revision_id, changed_fields, summary)
          VALUES (
            ${input.actorId}::uuid, ${actionKey},
            'organisation_profile', ${aggregate.organisationId}::uuid,
            ${nextVersion}, ${revisionId}::uuid,
            ARRAY['name','slug','tagline','summary','description','aboutContent']::text[],
            ${summary}
          )
        `);
        await tx.execute(sql`
          INSERT INTO app.outbox_events
            (event_key, aggregate_type, aggregate_id, revision_id, payload)
          VALUES (
            ${actionKey}, 'organisation_profile',
            ${aggregate.organisationId}::uuid, ${revisionId}::uuid,
            ${JSON.stringify({ revisionId, version: nextVersion })}::jsonb
          )
        `);

        return {
          status: "saved" as const,
          revision: {
            id: revisionId,
            organisationId: aggregate.organisationId,
            version: nextVersion,
            snapshot: input.snapshot,
            createdAt: input.createdAt,
            createdByAdminId: input.actorId,
          },
          aggregate: toProfileAggregate(updated),
        };
      });
    },

    async publishRevision(input: {
      readonly organisationId: string;
      readonly revisionId: string;
      readonly expectedVersion: number;
      readonly actorId: string;
    }): Promise<"published" | "not_found" | "conflict"> {
      return database.transaction(async (tx) => {
        const aggregate = first<AggregateRow>(await tx.execute(sql`
          SELECT organisation_id AS "organisationId", version,
            draft_revision_id AS "draftRevisionId",
            published_revision_id AS "publishedRevisionId",
            created_at AS "createdAt", updated_at AS "updatedAt"
          FROM app.organisation_profiles
          WHERE organisation_id = ${input.organisationId}::uuid
          FOR UPDATE
        `));
        if (!aggregate) return "not_found";
        if (aggregate.version !== input.expectedVersion) return "conflict";
        if (aggregate.draftRevisionId !== input.revisionId) return "not_found";

        const revision = first<RevisionRow<OrganisationProfileRevision["snapshot"]>>(
          await tx.execute(sql`
            SELECT id, organisation_id AS "organisationId", version, snapshot,
              created_at AS "createdAt", created_by_admin_id AS "createdByAdminId"
            FROM app.organisation_profile_revisions
            WHERE id = ${input.revisionId}::uuid
              AND organisation_id = ${input.organisationId}::uuid
          `),
        );
        if (!revision) return "not_found";

        const previous = aggregate.publishedRevisionId
          ? first<{ slug: string }>(await tx.execute(sql`
              SELECT snapshot->>'slug' AS slug
              FROM app.organisation_profile_revisions
              WHERE id = ${aggregate.publishedRevisionId}::uuid
            `))
          : null;
        const nextSlug = revision.snapshot.slug;
        if (previous && previous.slug !== nextSlug) {
          const used = first<{ exists: boolean }>(await tx.execute(sql`
            SELECT EXISTS(
              SELECT 1 FROM app.organisation_slug_history
              WHERE previous_slug = ${nextSlug}
            ) AS exists
          `));
          if (used?.exists) return "conflict";
          await tx.execute(sql`
            UPDATE app.organisation_slug_history
            SET current_slug = ${nextSlug}
            WHERE organisation_id = ${input.organisationId}::uuid
              AND current_slug = ${previous.slug}
          `);
          await tx.execute(sql`
            INSERT INTO app.organisation_slug_history
              (organisation_id, revision_id, previous_slug, current_slug)
            VALUES (
              ${input.organisationId}::uuid, ${input.revisionId}::uuid,
              ${previous.slug}, ${nextSlug}
            )
          `);
        }

        const nextVersion = aggregate.version + 1;
        const updated = first<AggregateRow>(await tx.execute(sql`
          UPDATE app.organisation_profiles
          SET published_revision_id = ${input.revisionId}::uuid,
            draft_revision_id = NULL,
            version = ${nextVersion},
            updated_at = now()
          WHERE organisation_id = ${input.organisationId}::uuid
            AND version = ${input.expectedVersion}
          RETURNING organisation_id AS "organisationId", version,
            draft_revision_id AS "draftRevisionId",
            published_revision_id AS "publishedRevisionId",
            created_at AS "createdAt", updated_at AS "updatedAt"
        `));
        if (!updated) return "conflict";

        await tx.execute(sql`
          INSERT INTO app.audit_events
            (actor_admin_id, action_key, target_type, target_id, aggregate_version,
             revision_id, changed_fields, summary)
          VALUES (
            ${input.actorId}::uuid, 'organisation.profile.published',
            'organisation_profile', ${input.organisationId}::uuid,
            ${nextVersion}, ${input.revisionId}::uuid,
            ARRAY['publishedRevisionId']::text[],
            'Organisation profile published'
          )
        `);
        await tx.execute(sql`
          INSERT INTO app.outbox_events
            (event_key, aggregate_type, aggregate_id, revision_id, payload)
          VALUES (
            'organisation.profile.published', 'organisation_profile',
            ${input.organisationId}::uuid, ${input.revisionId}::uuid,
            ${JSON.stringify({ revisionId: input.revisionId, version: nextVersion })}::jsonb
          )
        `);
        return "published";
      });
    },
  };

  const configurationRepository = {
    async getAggregate(organisationId: string): Promise<unknown> {
      const aggregate = first<AggregateRow>(await database.execute(sql`
        SELECT organisation_id AS "organisationId", version,
          draft_revision_id AS "draftRevisionId",
          published_revision_id AS "publishedRevisionId",
          created_at AS "createdAt", updated_at AS "updatedAt"
        FROM app.organisation_site_settings
        WHERE organisation_id = ${organisationId}::uuid
        LIMIT 1
      `));
      return aggregate ? toConfigurationAggregate(aggregate) : null;
    },

    async recordPreview(input: { readonly actorId: string; readonly organisationId: string; readonly revisionId: string; readonly previewedAt: Date }): Promise<void> {
      await database.execute(sql`
        INSERT INTO app.audit_events
          (actor_admin_id, action_key, target_type, target_id, revision_id, changed_fields, summary, occurred_at)
        VALUES (
          ${input.actorId}::uuid, 'organisation.site_configuration.previewed',
          'organisation_site_configuration', ${input.organisationId}::uuid, ${input.revisionId}::uuid,
          ARRAY['revisionId']::text[], 'Organisation site configuration revision previewed', ${input.previewedAt}
        )
      `);
    },

    async getRevision(revisionId: string): Promise<unknown> {
      const revision = first<Omit<RevisionRow<never>, "snapshot">>(
        await database.execute(sql`
          SELECT id, organisation_id AS "organisationId", version,
            created_at AS "createdAt", created_by_admin_id AS "createdByAdminId"
          FROM app.organisation_site_configuration_revisions
          WHERE id = ${revisionId}::uuid
          LIMIT 1
        `),
      );
      if (!revision) return null;
      const createdAt = asDate(revision.createdAt);
      const snapshot = await database.transaction((tx) =>
        loadConfigurationSnapshot(tx, revisionId, revision.organisationId, createdAt),
      );
      if (!snapshot) return null;
      const { updatedAt: _updatedAt, ...configurationSnapshot } = snapshot;
      return { ...revision, createdAt, snapshot: configurationSnapshot };
    },

    async getPublishedConfiguration(organisationId: string): Promise<OrganisationPublicConfiguration | null> {
      return database.transaction(async (tx) => {
        const row = first<{
          revisionId: string;
          createdAt: Date | string;
        }>(await tx.execute(sql`
          SELECT r.id AS "revisionId", r.created_at AS "createdAt"
          FROM app.organisation_site_settings s
          INNER JOIN app.organisation_site_configuration_revisions r
            ON r.id = s.published_revision_id AND r.organisation_id = s.organisation_id
          WHERE s.organisation_id = ${organisationId}::uuid
          LIMIT 1
        `));
        if (!row) return null;
        return loadConfigurationSnapshot(tx, row.revisionId, organisationId, asDate(row.createdAt));
      });
    },

    async saveDraft(input: {
      readonly organisationId: string;
      readonly expectedVersion: number;
      readonly snapshot: OrganisationConfigurationRevision["snapshot"];
      readonly actorId: string;
      readonly createdAt: Date;
      readonly source?: "edit" | "restore";
    }) {
      return database.transaction(async (tx) => {
        const aggregate = first<AggregateRow>(await tx.execute(sql`
          SELECT organisation_id AS "organisationId", version,
            draft_revision_id AS "draftRevisionId",
            published_revision_id AS "publishedRevisionId",
            created_at AS "createdAt", updated_at AS "updatedAt"
          FROM app.organisation_site_settings
          WHERE organisation_id = ${input.organisationId}::uuid
          FOR UPDATE
        `));
        if (!aggregate) return { status: "not_found" as const };
        if (aggregate.version !== input.expectedVersion) return { status: "conflict" as const };

        const revisionId = crypto.randomUUID();
        const nextVersion = aggregate.version + 1;
        await tx.execute(sql`
          INSERT INTO app.organisation_site_configuration_revisions
            (id, organisation_id, version, created_at, created_by_admin_id)
          VALUES (
            ${revisionId}::uuid, ${input.organisationId}::uuid,
            ${nextVersion}, ${input.createdAt}, ${input.actorId}::uuid
          )
        `);

        for (const section of input.snapshot.homepageSections) {
          const sectionId = crypto.randomUUID();
          await tx.execute(sql`
            INSERT INTO app.organisation_homepage_sections
              (id, revision_id, section_key, title, visible, position)
            VALUES (
              ${sectionId}::uuid, ${revisionId}::uuid,
              ${section.key}, ${section.title}, ${section.visible}, ${section.position}
            )
          `);
          for (const [position, contentRecordId] of section.contentRecordIds.entries()) {
            await tx.execute(sql`
              INSERT INTO app.organisation_homepage_section_content_records
                (section_id, content_record_id, position)
              VALUES (${sectionId}::uuid, ${contentRecordId}, ${position})
            `);
          }
        }

        for (const item of input.snapshot.navigationItems) {
          await tx.execute(sql`
            INSERT INTO app.organisation_navigation_items
              (revision_id, item_key, label, href, visible, position)
            VALUES (
              ${revisionId}::uuid, ${item.id}, ${item.label},
              ${item.href}, ${item.visible}, ${item.position}
            )
          `);
        }

        for (const item of input.snapshot.footerLinks) {
          await tx.execute(sql`
            INSERT INTO app.organisation_footer_links
              (revision_id, item_key, group_key, label, href, visible, position)
            VALUES (
              ${revisionId}::uuid, ${item.id}, ${item.group},
              ${item.label}, ${item.href}, ${item.visible}, ${item.position}
            )
          `);
        }

        for (const item of input.snapshot.officialChannels) {
          await tx.execute(sql`
            INSERT INTO app.organisation_official_channels
              (revision_id, channel_key, label, href)
            VALUES (${revisionId}::uuid, ${item.id}, ${item.label}, ${item.href})
          `);
        }

        for (const item of input.snapshot.brandAssets) {
          await tx.execute(sql`
            INSERT INTO app.organisation_brand_assets
              (revision_id, asset_key, role, media_asset_id)
            VALUES (${revisionId}::uuid, ${item.id}, ${item.role}, ${item.mediaAssetId})
          `);
        }

        const updated = first<AggregateRow>(await tx.execute(sql`
          UPDATE app.organisation_site_settings
          SET draft_revision_id = ${revisionId}::uuid,
            version = ${nextVersion},
            updated_at = ${input.createdAt}
          WHERE organisation_id = ${input.organisationId}::uuid
            AND version = ${input.expectedVersion}
          RETURNING organisation_id AS "organisationId", version,
            draft_revision_id AS "draftRevisionId",
            published_revision_id AS "publishedRevisionId",
            created_at AS "createdAt", updated_at AS "updatedAt"
        `));
        if (!updated) return { status: "conflict" as const };

        const actionKey = input.source === "restore" ? "organisation.site_configuration.restored_as_draft" : "organisation.site_configuration.draft_saved";
        const summary = input.source === "restore" ? "Organisation site configuration restored as a new draft" : "Organisation site configuration draft saved";
        await tx.execute(sql`
          INSERT INTO app.audit_events
            (actor_admin_id, action_key, target_type, target_id, aggregate_version,
             revision_id, changed_fields, summary)
          VALUES (
            ${input.actorId}::uuid, ${actionKey},
            'organisation_site_configuration', ${input.organisationId}::uuid,
            ${nextVersion}, ${revisionId}::uuid,
            ARRAY['homepageSections','navigationItems','footerLinks','officialChannels','brandAssets']::text[],
            ${summary}
          )
        `);
        await tx.execute(sql`
          INSERT INTO app.outbox_events
            (event_key, aggregate_type, aggregate_id, revision_id, payload)
          VALUES (
            ${actionKey},
            'organisation_site_configuration', ${input.organisationId}::uuid,
            ${revisionId}::uuid,
            ${JSON.stringify({ revisionId, version: nextVersion })}::jsonb
          )
        `);

        const snapshot = await loadConfigurationSnapshot(tx, revisionId, input.organisationId, input.createdAt);
        if (!snapshot) throw new Error("The saved configuration revision could not be reloaded.");

        return {
          status: "saved" as const,
          revision: {
            id: revisionId,
            organisationId: input.organisationId,
            version: nextVersion,
            snapshot: {
              organisationId: snapshot.organisationId,
              homepageSections: snapshot.homepageSections,
              navigationItems: snapshot.navigationItems,
              footerLinks: snapshot.footerLinks,
              officialChannels: snapshot.officialChannels,
              brandAssets: snapshot.brandAssets,
            },
            createdAt: input.createdAt,
            createdByAdminId: input.actorId,
          },
          aggregate: toConfigurationAggregate(updated),
        };
      });
    },

    async publishRevision(input: {
      readonly organisationId: string;
      readonly revisionId: string;
      readonly expectedVersion: number;
      readonly actorId: string;
    }): Promise<"published" | "not_found" | "conflict"> {
      return database.transaction(async (tx) => {
        const aggregate = first<AggregateRow>(await tx.execute(sql`
          SELECT organisation_id AS "organisationId", version,
            draft_revision_id AS "draftRevisionId",
            published_revision_id AS "publishedRevisionId",
            created_at AS "createdAt", updated_at AS "updatedAt"
          FROM app.organisation_site_settings
          WHERE organisation_id = ${input.organisationId}::uuid
          FOR UPDATE
        `));
        if (!aggregate) return "not_found";
        if (aggregate.version !== input.expectedVersion) return "conflict";
        if (aggregate.draftRevisionId !== input.revisionId) return "not_found";

        const revision = first<{ id: string }>(await tx.execute(sql`
          SELECT id
          FROM app.organisation_site_configuration_revisions
          WHERE id = ${input.revisionId}::uuid
            AND organisation_id = ${input.organisationId}::uuid
        `));
        if (!revision) return "not_found";

        const nextVersion = aggregate.version + 1;
        const updated = first<AggregateRow>(await tx.execute(sql`
          UPDATE app.organisation_site_settings
          SET published_revision_id = ${input.revisionId}::uuid,
            draft_revision_id = NULL,
            version = ${nextVersion},
            updated_at = now()
          WHERE organisation_id = ${input.organisationId}::uuid
            AND version = ${input.expectedVersion}
          RETURNING organisation_id AS "organisationId", version,
            draft_revision_id AS "draftRevisionId",
            published_revision_id AS "publishedRevisionId",
            created_at AS "createdAt", updated_at AS "updatedAt"
        `));
        if (!updated) return "conflict";

        await tx.execute(sql`
          INSERT INTO app.audit_events
            (actor_admin_id, action_key, target_type, target_id, aggregate_version,
             revision_id, changed_fields, summary)
          VALUES (
            ${input.actorId}::uuid, 'organisation.site_configuration.published',
            'organisation_site_configuration', ${input.organisationId}::uuid,
            ${nextVersion}, ${input.revisionId}::uuid,
            ARRAY['publishedRevisionId']::text[],
            'Organisation site configuration published'
          )
        `);
        await tx.execute(sql`
          INSERT INTO app.outbox_events
            (event_key, aggregate_type, aggregate_id, revision_id, payload)
          VALUES (
            'organisation.site_configuration.published',
            'organisation_site_configuration', ${input.organisationId}::uuid,
            ${input.revisionId}::uuid,
            ${JSON.stringify({ revisionId: input.revisionId, version: nextVersion })}::jsonb
          )
        `);
        return "published";
      });
    },
  };

  const publicReadRepository = {
    async getOrganisationId(): Promise<string | null> {
      const row = first<{ id: string }>(await database.execute(sql`
        SELECT id FROM app.organisations
        WHERE organisation_key = ${PROFILE_ORGANISATION_KEY}
        LIMIT 1
      `));
      return row?.id ?? null;
    },
    getPublishedProfile: profileRepository.getPublishedProfile,
    getPublishedConfiguration: configurationRepository.getPublishedConfiguration,
  };

  return {
    profileRepository,
    configurationRepository,
    publicReadRepository,
  };
}
