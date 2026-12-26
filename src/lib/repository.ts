import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { createSeedData, type LocalStoreShape } from "@/lib/seed-data";
import { isUpstashConfigured } from "@/lib/rate-limit";
import { isUsingDefaultDevPasscode } from "@/lib/security";
import { isVercelBlobConfigured } from "@/lib/uploads";
import { slugify } from "@/lib/validation";
import type {
  Certificate,
  PortfolioSnapshot,
  Profile,
  Project,
  PublicSystemWish,
  StorageStatus,
  SystemWish,
  WishStatus,
  WishVisibility,
} from "@/types/portfolio";

const LOCAL_DATA_DIR = path.join(process.cwd(), ".data");
const LOCAL_DB_FILE = path.join(LOCAL_DATA_DIR, "portfolio.json");

let _sql: NeonQueryFunction<false, false> | null = null;
let _schemaReadyPromise: Promise<void> | null = null;
let _localWriteChain: Promise<void> = Promise.resolve();

export function isNeonConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

/**
 * Lazy-initialized Neon client (build-time safe; never uses JS Proxy).
 */
function getSql(): NeonQueryFunction<false, false> {
  if (!_sql) {
    const url = process.env.DATABASE_URL?.trim();
    if (!url) {
      throw new Error("DATABASE_URL is not configured.");
    }
    _sql = neon(url);
  }
  return _sql;
}

export function getStorageStatus(): StorageStatus {
  return {
    databaseMode: isNeonConfigured() ? "neon-postgres" : "local-json",
    blobMode: isVercelBlobConfigured() ? "vercel-blob" : "local-files",
    rateLimitMode: isUpstashConfigured() ? "upstash-redis" : "local-memory",
    usingDefaultDevPasscode: isUsingDefaultDevPasscode(),
  };
}

// ============================================================================
// Neon PostgreSQL Schema Bootstrap & Helpers
// ============================================================================

async function ensureNeonSchema(): Promise<void> {
  if (_schemaReadyPromise) return _schemaReadyPromise;

  _schemaReadyPromise = (async () => {
    const sql = getSql();

    // Fast path: skip DDL entirely when tables already exist (avoids concurrent CREATE TABLE races & speeds up cold starts)
    const tableCheck = await sql`
      SELECT
        to_regclass('public.portfolio_profile') AS p_profile,
        to_regclass('public.portfolio_wish_votes') AS p_votes
    `;
    const checkRow = tableCheck[0] as Record<string, unknown> | undefined;
    const allTablesExist = Boolean(checkRow?.p_profile && checkRow?.p_votes);

    if (!allTablesExist) {
      try {
        await sql`
          CREATE TABLE IF NOT EXISTS portfolio_profile (
            id TEXT PRIMARY KEY,
            data JSONB NOT NULL,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          )
        `;

        await sql`
          CREATE TABLE IF NOT EXISTS portfolio_projects (
            id TEXT PRIMARY KEY,
            slug TEXT NOT NULL,
            title TEXT NOT NULL,
            tagline TEXT NOT NULL,
            description TEXT NOT NULL,
            category TEXT NOT NULL,
            year TEXT NOT NULL,
            status TEXT NOT NULL,
            featured BOOLEAN NOT NULL DEFAULT FALSE,
            cover_url TEXT,
            gallery_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
            tech_stack JSONB NOT NULL DEFAULT '[]'::jsonb,
            highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
            live_url TEXT,
            repo_url TEXT,
            fulfilled_wish_id TEXT,
            sort_order INTEGER NOT NULL DEFAULT 100,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          )
        `;

        await sql`
          CREATE TABLE IF NOT EXISTS portfolio_certificates (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            issuer TEXT NOT NULL,
            kind TEXT NOT NULL,
            issue_date TEXT NOT NULL,
            expiry_date TEXT,
            credential_id TEXT,
            credential_url TEXT,
            file_url TEXT,
            file_type TEXT,
            skills JSONB NOT NULL DEFAULT '[]'::jsonb,
            description TEXT NOT NULL DEFAULT '',
            featured BOOLEAN NOT NULL DEFAULT FALSE,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          )
        `;

        await sql`
          CREATE TABLE IF NOT EXISTS portfolio_wishes (
            id TEXT PRIMARY KEY,
            seq SERIAL UNIQUE,
            ticket_code TEXT NOT NULL,
            title TEXT NOT NULL,
            platform TEXT NOT NULL,
            category TEXT NOT NULL,
            problem_statement TEXT NOT NULL,
            key_features JSONB NOT NULL DEFAULT '[]'::jsonb,
            target_audience TEXT NOT NULL,
            urgency TEXT NOT NULL,
            visibility TEXT NOT NULL DEFAULT 'public',
            submitter_name TEXT NOT NULL,
            contact_email TEXT,
            status TEXT NOT NULL DEFAULT 'Submitted',
            upvotes INTEGER NOT NULL DEFAULT 1,
            owner_note TEXT,
            built_project_id TEXT,
            built_url TEXT,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          )
        `;

        await sql`
          CREATE TABLE IF NOT EXISTS portfolio_wish_votes (
            wish_id TEXT NOT NULL REFERENCES portfolio_wishes(id) ON DELETE CASCADE,
            voter_id TEXT NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            PRIMARY KEY (wish_id, voter_id)
          )
        `;
      } catch (err) {
        // Ignore Postgres concurrent CREATE TABLE IF NOT EXISTS catalog race (code 23505 on pg_type_typname_nsp_index)
        const pgCode = (err as { code?: string })?.code;
        if (pgCode !== "23505") {
          throw err;
        }
      }
    }

    // Seed initial editorial showcase only if profile row does not exist yet
    const existing = await sql`SELECT id FROM portfolio_profile WHERE id = 'primary' LIMIT 1`;
    if (existing.length === 0) {
      const seed = createSeedData();
      await sql`
        INSERT INTO portfolio_profile (id, data, updated_at)
        VALUES ('primary', ${JSON.stringify(seed.profile)}::jsonb, ${seed.profile.updatedAt})
        ON CONFLICT (id) DO NOTHING
      `;

      for (const proj of seed.projects) {
        await sql`
          INSERT INTO portfolio_projects (
            id, slug, title, tagline, description, category, year, status, featured,
            cover_url, gallery_urls, tech_stack, highlights, live_url, repo_url,
            fulfilled_wish_id, sort_order, created_at, updated_at
          ) VALUES (
            ${proj.id}, ${proj.slug}, ${proj.title}, ${proj.tagline}, ${proj.description},
            ${proj.category}, ${proj.year}, ${proj.status}, ${proj.featured},
            ${proj.coverUrl}, ${JSON.stringify(proj.galleryUrls)}::jsonb,
            ${JSON.stringify(proj.techStack)}::jsonb, ${JSON.stringify(proj.highlights)}::jsonb,
            ${proj.liveUrl}, ${proj.repoUrl}, ${proj.fulfilledWishId}, ${proj.sortOrder},
            ${proj.createdAt}, ${proj.updatedAt}
          )
          ON CONFLICT (id) DO NOTHING
        `;
      }

      for (const cert of seed.certificates) {
        await sql`
          INSERT INTO portfolio_certificates (
            id, title, issuer, kind, issue_date, expiry_date, credential_id,
            credential_url, file_url, file_type, skills, description, featured,
            created_at, updated_at
          ) VALUES (
            ${cert.id}, ${cert.title}, ${cert.issuer}, ${cert.kind}, ${cert.issueDate},
            ${cert.expiryDate}, ${cert.credentialId}, ${cert.credentialUrl},
            ${cert.fileUrl}, ${cert.fileType}, ${JSON.stringify(cert.skills)}::jsonb,
            ${cert.description}, ${cert.featured}, ${cert.createdAt}, ${cert.updatedAt}
          )
          ON CONFLICT (id) DO NOTHING
        `;
      }

      for (const wish of seed.wishes) {
        await sql`
          INSERT INTO portfolio_wishes (
            id, ticket_code, title, platform, category, problem_statement, key_features,
            target_audience, urgency, visibility, submitter_name, contact_email, status,
            upvotes, owner_note, built_project_id, built_url, created_at, updated_at
          ) VALUES (
            ${wish.id}, ${wish.ticketCode}, ${wish.title}, ${wish.platform}, ${wish.category},
            ${wish.problemStatement}, ${JSON.stringify(wish.keyFeatures)}::jsonb,
            ${wish.targetAudience}, ${wish.urgency}, ${wish.visibility}, ${wish.submitterName},
            ${wish.contactEmail}, ${wish.status}, ${wish.upvotes}, ${wish.ownerNote},
            ${wish.builtProjectId}, ${wish.builtUrl}, ${wish.createdAt}, ${wish.updatedAt}
          )
          ON CONFLICT (id) DO NOTHING
        `;
      }
    }
  })().catch((err) => {
    _schemaReadyPromise = null;
    throw err;
  });

  return _schemaReadyPromise;
}

function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value;
  return new Date().toISOString();
}

function mapProjectRow(row: Record<string, unknown>): Project {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    tagline: String(row.tagline),
    description: String(row.description),
    category: row.category as Project["category"],
    year: String(row.year),
    status: row.status as Project["status"],
    featured: Boolean(row.featured),
    coverUrl: row.cover_url ? String(row.cover_url) : null,
    galleryUrls: Array.isArray(row.gallery_urls) ? (row.gallery_urls as string[]) : [],
    techStack: Array.isArray(row.tech_stack) ? (row.tech_stack as string[]) : [],
    highlights: Array.isArray(row.highlights) ? (row.highlights as string[]) : [],
    liveUrl: row.live_url ? String(row.live_url) : null,
    repoUrl: row.repo_url ? String(row.repo_url) : null,
    fulfilledWishId: row.fulfilled_wish_id ? String(row.fulfilled_wish_id) : null,
    sortOrder: Number(row.sort_order ?? 100),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

function mapCertificateRow(row: Record<string, unknown>): Certificate {
  return {
    id: String(row.id),
    title: String(row.title),
    issuer: String(row.issuer),
    kind: row.kind as Certificate["kind"],
    issueDate: String(row.issue_date),
    expiryDate: row.expiry_date ? String(row.expiry_date) : null,
    credentialId: row.credential_id ? String(row.credential_id) : null,
    credentialUrl: row.credential_url ? String(row.credential_url) : null,
    fileUrl: row.file_url ? String(row.file_url) : null,
    fileType: (row.file_type as Certificate["fileType"]) ?? null,
    skills: Array.isArray(row.skills) ? (row.skills as string[]) : [],
    description: String(row.description ?? ""),
    featured: Boolean(row.featured),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

function mapWishRow(row: Record<string, unknown>): SystemWish {
  return {
    id: String(row.id),
    ticketCode: String(row.ticket_code),
    title: String(row.title),
    platform: row.platform as SystemWish["platform"],
    category: row.category as SystemWish["category"],
    problemStatement: String(row.problem_statement),
    keyFeatures: Array.isArray(row.key_features) ? (row.key_features as string[]) : [],
    targetAudience: String(row.target_audience),
    urgency: row.urgency as SystemWish["urgency"],
    visibility: row.visibility as WishVisibility,
    submitterName: String(row.submitter_name),
    contactEmail: row.contact_email ? String(row.contact_email) : null,
    status: row.status as WishStatus,
    upvotes: Number(row.upvotes ?? 1),
    ownerNote: row.owner_note ? String(row.owner_note) : null,
    builtProjectId: row.built_project_id ? String(row.built_project_id) : null,
    builtUrl: row.built_url ? String(row.built_url) : null,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

function stripPrivateWishFields(wish: SystemWish, hasUpvoted: boolean): PublicSystemWish {
  const { contactEmail: _omit, ...publicFields } = wish;
  void _omit;
  return {
    ...publicFields,
    hasUpvoted,
  };
}

// ============================================================================
// Local JSON Store Fallback (Atomic Serialized Disk Persistence)
// ============================================================================

async function readLocalStore(): Promise<LocalStoreShape> {
  try {
    const raw = await fs.readFile(LOCAL_DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as LocalStoreShape;
    if (parsed && parsed.profile && Array.isArray(parsed.projects)) {
      return parsed;
    }
  } catch {
    // Initialize fresh seed data below
  }

  const seeded = createSeedData();
  await writeLocalStoreAtomic(seeded);
  return seeded;
}

async function writeLocalStoreAtomic(store: LocalStoreShape): Promise<void> {
  await fs.mkdir(LOCAL_DATA_DIR, { recursive: true });
  const tempPath = `${LOCAL_DB_FILE}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(store, null, 2), "utf8");
  await fs.rename(tempPath, LOCAL_DB_FILE);
}

function mutateLocalStore<T>(mutator: (store: LocalStoreShape) => T | Promise<T>): Promise<T> {
  const resultPromise = _localWriteChain.then(async () => {
    const store = await readLocalStore();
    const result = await mutator(store);
    await writeLocalStoreAtomic(store);
    return result;
  });
  _localWriteChain = resultPromise.then(
    () => undefined,
    () => undefined
  );
  return resultPromise;
}

// ============================================================================
// Repository API (Neon Postgres OR Local JSON Store)
// ============================================================================

export async function getProfile(): Promise<Profile> {
  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`SELECT data FROM portfolio_profile WHERE id = 'primary' LIMIT 1`;
    if (rows[0]?.data) {
      return rows[0].data as Profile;
    }
    return createSeedData().profile;
  }

  const store = await readLocalStore();
  return store.profile;
}

export async function updateProfile(
  input: Omit<Profile, "updatedAt">
): Promise<Profile> {
  const updated: Profile = {
    ...input,
    updatedAt: new Date().toISOString(),
  };

  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getSql();
    await sql`
      INSERT INTO portfolio_profile (id, data, updated_at)
      VALUES ('primary', ${JSON.stringify(updated)}::jsonb, ${updated.updatedAt})
      ON CONFLICT (id)
      DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at
    `;
    return updated;
  }

  return mutateLocalStore((store) => {
    store.profile = updated;
    return updated;
  });
}

export async function listProjects(): Promise<Project[]> {
  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`
      SELECT * FROM portfolio_projects
      ORDER BY featured DESC, sort_order ASC, year DESC, created_at DESC
    `;
    return rows.map((row) => mapProjectRow(row as Record<string, unknown>));
  }

  const store = await readLocalStore();
  return [...store.projects].sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export async function getProjectById(id: string): Promise<Project | null> {
  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`SELECT * FROM portfolio_projects WHERE id = ${id} LIMIT 1`;
    return rows[0] ? mapProjectRow(rows[0] as Record<string, unknown>) : null;
  }

  const store = await readLocalStore();
  return store.projects.find((p) => p.id === id) ?? null;
}

export type CreateProjectInput = Omit<Project, "id" | "slug" | "createdAt" | "updatedAt">;

export async function createProject(input: CreateProjectInput): Promise<Project> {
  const now = new Date().toISOString();
  const id = `proj-${crypto.randomUUID().slice(0, 8)}`;
  const slug = `${slugify(input.title)}-${id.slice(-4)}`;
  const project: Project = {
    ...input,
    id,
    slug,
    createdAt: now,
    updatedAt: now,
  };

  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getSql();
    await sql`
      INSERT INTO portfolio_projects (
        id, slug, title, tagline, description, category, year, status, featured,
        cover_url, gallery_urls, tech_stack, highlights, live_url, repo_url,
        fulfilled_wish_id, sort_order, created_at, updated_at
      ) VALUES (
        ${project.id}, ${project.slug}, ${project.title}, ${project.tagline},
        ${project.description}, ${project.category}, ${project.year}, ${project.status},
        ${project.featured}, ${project.coverUrl}, ${JSON.stringify(project.galleryUrls)}::jsonb,
        ${JSON.stringify(project.techStack)}::jsonb, ${JSON.stringify(project.highlights)}::jsonb,
        ${project.liveUrl}, ${project.repoUrl}, ${project.fulfilledWishId}, ${project.sortOrder},
        ${project.createdAt}, ${project.updatedAt}
      )
    `;
    return project;
  }

  return mutateLocalStore((store) => {
    store.projects.unshift(project);
    return project;
  });
}

export async function updateProject(
  id: string,
  input: CreateProjectInput
): Promise<Project | null> {
  const now = new Date().toISOString();

  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`
      UPDATE portfolio_projects
      SET
        title = ${input.title},
        tagline = ${input.tagline},
        description = ${input.description},
        category = ${input.category},
        year = ${input.year},
        status = ${input.status},
        featured = ${input.featured},
        cover_url = ${input.coverUrl},
        gallery_urls = ${JSON.stringify(input.galleryUrls)}::jsonb,
        tech_stack = ${JSON.stringify(input.techStack)}::jsonb,
        highlights = ${JSON.stringify(input.highlights)}::jsonb,
        live_url = ${input.liveUrl},
        repo_url = ${input.repoUrl},
        fulfilled_wish_id = ${input.fulfilledWishId},
        sort_order = ${input.sortOrder},
        updated_at = ${now}
      WHERE id = ${id}
      RETURNING *
    `;
    return rows[0] ? mapProjectRow(rows[0] as Record<string, unknown>) : null;
  }

  return mutateLocalStore((store) => {
    const idx = store.projects.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    const updated: Project = {
      ...store.projects[idx],
      ...input,
      updatedAt: now,
    };
    store.projects[idx] = updated;
    return updated;
  });
}

export async function deleteProject(id: string): Promise<Project | null> {
  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`DELETE FROM portfolio_projects WHERE id = ${id} RETURNING *`;
    return rows[0] ? mapProjectRow(rows[0] as Record<string, unknown>) : null;
  }

  return mutateLocalStore((store) => {
    const idx = store.projects.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    const [removed] = store.projects.splice(idx, 1);
    return removed;
  });
}

export async function listCertificates(): Promise<Certificate[]> {
  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`
      SELECT * FROM portfolio_certificates
      ORDER BY featured DESC, issue_date DESC, created_at DESC
    `;
    return rows.map((row) => mapCertificateRow(row as Record<string, unknown>));
  }

  const store = await readLocalStore();
  return [...store.certificates].sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    return b.issueDate.localeCompare(a.issueDate);
  });
}

export type CreateCertificateInput = Omit<Certificate, "id" | "createdAt" | "updatedAt">;

export async function createCertificate(input: CreateCertificateInput): Promise<Certificate> {
  const now = new Date().toISOString();
  const cert: Certificate = {
    ...input,
    id: `cert-${crypto.randomUUID().slice(0, 8)}`,
    createdAt: now,
    updatedAt: now,
  };

  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getSql();
    await sql`
      INSERT INTO portfolio_certificates (
        id, title, issuer, kind, issue_date, expiry_date, credential_id,
        credential_url, file_url, file_type, skills, description, featured,
        created_at, updated_at
      ) VALUES (
        ${cert.id}, ${cert.title}, ${cert.issuer}, ${cert.kind}, ${cert.issueDate},
        ${cert.expiryDate}, ${cert.credentialId}, ${cert.credentialUrl},
        ${cert.fileUrl}, ${cert.fileType}, ${JSON.stringify(cert.skills)}::jsonb,
        ${cert.description}, ${cert.featured}, ${cert.createdAt}, ${cert.updatedAt}
      )
    `;
    return cert;
  }

  return mutateLocalStore((store) => {
    store.certificates.unshift(cert);
    return cert;
  });
}

export async function updateCertificate(
  id: string,
  input: CreateCertificateInput
): Promise<Certificate | null> {
  const now = new Date().toISOString();

  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`
      UPDATE portfolio_certificates
      SET
        title = ${input.title},
        issuer = ${input.issuer},
        kind = ${input.kind},
        issue_date = ${input.issueDate},
        expiry_date = ${input.expiryDate},
        credential_id = ${input.credentialId},
        credential_url = ${input.credentialUrl},
        file_url = ${input.fileUrl},
        file_type = ${input.fileType},
        skills = ${JSON.stringify(input.skills)}::jsonb,
        description = ${input.description},
        featured = ${input.featured},
        updated_at = ${now}
      WHERE id = ${id}
      RETURNING *
    `;
    return rows[0] ? mapCertificateRow(rows[0] as Record<string, unknown>) : null;
  }

  return mutateLocalStore((store) => {
    const idx = store.certificates.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    const updated: Certificate = {
      ...store.certificates[idx],
      ...input,
      updatedAt: now,
    };
    store.certificates[idx] = updated;
    return updated;
  });
}

export async function deleteCertificate(id: string): Promise<Certificate | null> {
  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`DELETE FROM portfolio_certificates WHERE id = ${id} RETURNING *`;
    return rows[0] ? mapCertificateRow(rows[0] as Record<string, unknown>) : null;
  }

  return mutateLocalStore((store) => {
    const idx = store.certificates.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    const [removed] = store.certificates.splice(idx, 1);
    return removed;
  });
}

// ============================================================================
// System Wishes (Hybrid Public + Private Wishboard)
// ============================================================================

export async function listPublicWishes(voterId?: string): Promise<PublicSystemWish[]> {
  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getSql();
    const [rows, voteRows] = await Promise.all([
      sql`
        SELECT * FROM portfolio_wishes
        WHERE visibility = 'public' AND status != 'Archived'
        ORDER BY upvotes DESC, created_at DESC
      `,
      voterId
        ? sql`SELECT wish_id FROM portfolio_wish_votes WHERE voter_id = ${voterId}`
        : Promise.resolve([]),
    ]);

    const votedSet = new Set(voteRows.map((r) => String((r as Record<string, unknown>).wish_id)));
    return rows.map((row) => {
      const wish = mapWishRow(row as Record<string, unknown>);
      return stripPrivateWishFields(wish, votedSet.has(wish.id));
    });
  }

  const store = await readLocalStore();
  return store.wishes
    .filter((w) => w.visibility === "public" && w.status !== "Archived")
    .sort((a, b) => b.upvotes - a.upvotes || b.createdAt.localeCompare(a.createdAt))
    .map((wish) => {
      const voters = store.wishVotes[wish.id] || [];
      return stripPrivateWishFields(wish, Boolean(voterId && voters.includes(voterId)));
    });
}

export async function listAllWishesAdmin(): Promise<SystemWish[]> {
  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`
      SELECT * FROM portfolio_wishes
      ORDER BY created_at DESC
    `;
    return rows.map((row) => mapWishRow(row as Record<string, unknown>));
  }

  const store = await readLocalStore();
  return [...store.wishes].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export type CreateWishInput = Omit<
  SystemWish,
  | "id"
  | "ticketCode"
  | "status"
  | "upvotes"
  | "ownerNote"
  | "builtProjectId"
  | "builtUrl"
  | "createdAt"
  | "updatedAt"
>;

export async function createWish(
  input: CreateWishInput,
  voterId?: string
): Promise<{ wish: PublicSystemWish; ticketCode: string; visibility: WishVisibility }> {
  const now = new Date().toISOString();
  const id = `wish-${crypto.randomUUID().slice(0, 8)}`;

  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getSql();
    const countRows = await sql`SELECT COALESCE(MAX(seq), 0) AS max_seq FROM portfolio_wishes`;
    const nextNum = Number((countRows[0] as Record<string, unknown>)?.max_seq ?? 0) + 1;
    const ticketCode = `WSH-${String(nextNum).padStart(3, "0")}`;

    const rows = await sql`
      INSERT INTO portfolio_wishes (
        id, ticket_code, title, platform, category, problem_statement, key_features,
        target_audience, urgency, visibility, submitter_name, contact_email, status,
        upvotes, created_at, updated_at
      ) VALUES (
        ${id}, ${ticketCode}, ${input.title}, ${input.platform}, ${input.category},
        ${input.problemStatement}, ${JSON.stringify(input.keyFeatures)}::jsonb,
        ${input.targetAudience}, ${input.urgency}, ${input.visibility},
        ${input.submitterName}, ${input.contactEmail}, 'Submitted', 1, ${now}, ${now}
      )
      RETURNING *
    `;

    if (voterId) {
      await sql`
        INSERT INTO portfolio_wish_votes (wish_id, voter_id)
        VALUES (${id}, ${voterId})
        ON CONFLICT DO NOTHING
      `;
    }

    const created = mapWishRow(rows[0] as Record<string, unknown>);
    return {
      wish: stripPrivateWishFields(created, Boolean(voterId)),
      ticketCode: created.ticketCode,
      visibility: created.visibility,
    };
  }

  return mutateLocalStore((store) => {
    const seq = store.nextWishSeq || store.wishes.length + 1;
    store.nextWishSeq = seq + 1;
    const ticketCode = `WSH-${String(seq).padStart(3, "0")}`;

    const created: SystemWish = {
      ...input,
      id,
      ticketCode,
      status: "Submitted",
      upvotes: 1,
      ownerNote: null,
      builtProjectId: null,
      builtUrl: null,
      createdAt: now,
      updatedAt: now,
    };

    store.wishes.unshift(created);
    if (voterId) {
      store.wishVotes[id] = [voterId];
    }

    return {
      wish: stripPrivateWishFields(created, Boolean(voterId)),
      ticketCode,
      visibility: created.visibility,
    };
  });
}

export async function toggleWishUpvote(
  wishId: string,
  voterId: string
): Promise<{ wishId: string; upvotes: number; hasUpvoted: boolean } | null> {
  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getSql();
    const targetRows = await sql`
      SELECT id, upvotes FROM portfolio_wishes
      WHERE id = ${wishId} AND visibility = 'public' AND status != 'Archived'
      LIMIT 1
    `;
    if (targetRows.length === 0) return null;

    const existingVote = await sql`
      SELECT 1 FROM portfolio_wish_votes
      WHERE wish_id = ${wishId} AND voter_id = ${voterId}
      LIMIT 1
    `;

    if (existingVote.length > 0) {
      await sql`DELETE FROM portfolio_wish_votes WHERE wish_id = ${wishId} AND voter_id = ${voterId}`;
      const updated = await sql`
        UPDATE portfolio_wishes
        SET upvotes = GREATEST(0, upvotes - 1), updated_at = NOW()
        WHERE id = ${wishId}
        RETURNING upvotes
      `;
      return {
        wishId,
        upvotes: Number((updated[0] as Record<string, unknown>).upvotes),
        hasUpvoted: false,
      };
    }

    await sql`
      INSERT INTO portfolio_wish_votes (wish_id, voter_id)
      VALUES (${wishId}, ${voterId})
      ON CONFLICT DO NOTHING
    `;
    const updated = await sql`
      UPDATE portfolio_wishes
      SET upvotes = upvotes + 1, updated_at = NOW()
      WHERE id = ${wishId}
      RETURNING upvotes
    `;
    return {
      wishId,
      upvotes: Number((updated[0] as Record<string, unknown>).upvotes),
      hasUpvoted: true,
    };
  }

  return mutateLocalStore((store) => {
    const wish = store.wishes.find(
      (w) => w.id === wishId && w.visibility === "public" && w.status !== "Archived"
    );
    if (!wish) return null;

    const voters = new Set(store.wishVotes[wishId] || []);
    let hasUpvoted: boolean;
    if (voters.has(voterId)) {
      voters.delete(voterId);
      wish.upvotes = Math.max(0, wish.upvotes - 1);
      hasUpvoted = false;
    } else {
      voters.add(voterId);
      wish.upvotes += 1;
      hasUpvoted = true;
    }
    wish.updatedAt = new Date().toISOString();
    store.wishVotes[wishId] = Array.from(voters);

    return {
      wishId,
      upvotes: wish.upvotes,
      hasUpvoted,
    };
  });
}

export interface AdminUpdateWishInput {
  status?: WishStatus;
  visibility?: WishVisibility;
  ownerNote?: string | null;
  builtProjectId?: string | null;
  builtUrl?: string | null;
}

export async function updateWishAdmin(
  id: string,
  patch: AdminUpdateWishInput
): Promise<SystemWish | null> {
  const now = new Date().toISOString();

  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getSql();
    const existingRows = await sql`SELECT * FROM portfolio_wishes WHERE id = ${id} LIMIT 1`;
    if (existingRows.length === 0) return null;
    const current = mapWishRow(existingRows[0] as Record<string, unknown>);

    const nextStatus = patch.status ?? current.status;
    const nextVisibility = patch.visibility ?? current.visibility;
    const nextOwnerNote = patch.ownerNote !== undefined ? patch.ownerNote : current.ownerNote;
    const nextBuiltProjectId =
      patch.builtProjectId !== undefined ? patch.builtProjectId : current.builtProjectId;
    const nextBuiltUrl = patch.builtUrl !== undefined ? patch.builtUrl : current.builtUrl;

    const rows = await sql`
      UPDATE portfolio_wishes
      SET
        status = ${nextStatus},
        visibility = ${nextVisibility},
        owner_note = ${nextOwnerNote},
        built_project_id = ${nextBuiltProjectId},
        built_url = ${nextBuiltUrl},
        updated_at = ${now}
      WHERE id = ${id}
      RETURNING *
    `;
    return rows[0] ? mapWishRow(rows[0] as Record<string, unknown>) : null;
  }

  return mutateLocalStore((store) => {
    const wish = store.wishes.find((w) => w.id === id);
    if (!wish) return null;
    if (patch.status !== undefined) wish.status = patch.status;
    if (patch.visibility !== undefined) wish.visibility = patch.visibility;
    if (patch.ownerNote !== undefined) wish.ownerNote = patch.ownerNote;
    if (patch.builtProjectId !== undefined) wish.builtProjectId = patch.builtProjectId;
    if (patch.builtUrl !== undefined) wish.builtUrl = patch.builtUrl;
    wish.updatedAt = now;
    return wish;
  });
}

export async function deleteWish(id: string): Promise<boolean> {
  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`DELETE FROM portfolio_wishes WHERE id = ${id} RETURNING id`;
    return rows.length > 0;
  }

  return mutateLocalStore((store) => {
    const idx = store.wishes.findIndex((w) => w.id === id);
    if (idx === -1) return false;
    store.wishes.splice(idx, 1);
    delete store.wishVotes[id];
    return true;
  });
}

export async function getPortfolioSnapshot(voterId?: string): Promise<PortfolioSnapshot> {
  const [profile, projects, certificates, wishes] = await Promise.all([
    getProfile(),
    listProjects(),
    listCertificates(),
    listPublicWishes(voterId),
  ]);

  return {
    profile,
    projects,
    certificates,
    wishes,
    stats: {
      projectCount: projects.length,
      certificateCount: certificates.length,
      publicWishCount: wishes.length,
      builtWishCount: wishes.filter((w) => w.status === "Built").length,
    },
  };
}
