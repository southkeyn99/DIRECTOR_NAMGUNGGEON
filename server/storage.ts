import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import type {
  PortfolioData,
  Project,
  DirectorInfo,
  HeroConfig,
  HomeSectionsConfig,
  FooterConfig,
  SiteSettings,
  NavMenuItem,
  MediaAsset
} from '../types.ts';
import { DEFAULT_SEED } from './default-seed.ts';

export interface StoredMediaAssetRow {
  id: string;
  filename: string;
  originalName: string;
  url: string;
  mimeType: string;
  mediaType: 'image' | 'video';
  sizeBytes: number;
  compressed: boolean;
  createdAt: string;
}

export interface PortfolioStore {
  readonly backend: 'sqlite' | 'json';
  getPortfolioData(includePrivate: boolean): PortfolioData;
  upsertSiteConfig(entries: Array<{ key: string; value: unknown }>, updatedAt: string): void;
  getNextProjectSortOrder(): number;
  createProject(project: Project, updatedAt: string): void;
  getProjectMeta(id: string): { id: string; sortOrder: number } | undefined;
  updateProject(project: Project, updatedAt: string): void;
  deleteProject(id: string): boolean;
  reorderProjects(orderedIds: string[], updatedAt: string): void;
  replaceUrlReferences(oldUrl: string, newUrl: string, updatedAt: string): void;
  getAdminAuth(): { passwordHash: string; passwordSalt: string } | undefined;
  setAdminAuth(passwordHash: string, passwordSalt: string, updatedAt: string, insertOnly?: boolean): boolean;
  getSession(tokenHash: string): { tokenHash: string; expiresAt: number } | undefined;
  createSession(tokenHash: string, expiresAt: number, createdAt: number): void;
  deleteSession(tokenHash: string): void;
  pruneExpiredSessions(nowMs: number): void;
  listMediaAssets(): MediaAsset[];
  getMediaAsset(id: string): StoredMediaAssetRow | undefined;
  insertMediaAsset(asset: StoredMediaAssetRow): void;
  updateMediaAsset(
    id: string,
    updates: {
      filename: string;
      originalName?: string;
      url: string;
      mimeType: string;
      mediaType?: 'image' | 'video';
      sizeBytes: number;
      compressed: boolean;
      createdAt: string;
    }
  ): void;
  deleteMediaAsset(id: string): void;
}

function replaceUrlsInPortfolioObjects(
  oldUrl: string,
  newUrl: string,
  hero: HeroConfig | undefined,
  director: DirectorInfo | undefined,
  projects: Project[]
): { heroChanged: boolean; directorChanged: boolean; changedProjectIds: Set<string> } {
  let heroChanged = false;
  let directorChanged = false;
  const changedProjectIds = new Set<string>();

  if (hero) {
    if (hero.backgroundImageUrl === oldUrl) {
      hero.backgroundImageUrl = newUrl;
      heroChanged = true;
    }
    if (hero.backgroundFallbackUrl === oldUrl) {
      hero.backgroundFallbackUrl = newUrl;
      heroChanged = true;
    }
  }

  if (director && director.profileImageUrl === oldUrl) {
    director.profileImageUrl = newUrl;
    directorChanged = true;
  }

  for (const proj of projects) {
    let changed = false;
    if (proj.posterUrl === oldUrl) {
      proj.posterUrl = newUrl;
      changed = true;
    }
    if (proj.videoUrl === oldUrl) {
      proj.videoUrl = newUrl;
      changed = true;
    }
    if (proj.videoPosterUrl === oldUrl) {
      proj.videoPosterUrl = newUrl;
      changed = true;
    }
    if (Array.isArray(proj.stillPhotos)) {
      proj.stillPhotos = proj.stillPhotos.map((u) => {
        if (u === oldUrl) {
          changed = true;
          return newUrl;
        }
        return u;
      });
    }
    if (changed) {
      changedProjectIds.add(proj.id);
    }
  }

  return { heroChanged, directorChanged, changedProjectIds };
}

interface SqlitePreparedStatement {
  get(...params: unknown[]): unknown;
  all(...params: unknown[]): unknown[];
  run(...params: unknown[]): { changes: number };
}

interface SqliteDatabaseLike {
  exec(sql: string): void;
  prepare(sql: string): SqlitePreparedStatement;
}

class SqlitePortfolioStore implements PortfolioStore {
  readonly backend = 'sqlite' as const;
  private db: SqliteDatabaseLike;

  constructor(db: SqliteDatabaseLike) {
    this.db = db;
    try {
      this.db.exec('PRAGMA journal_mode = WAL;');
    } catch {
      // Fallback on ephemeral/tmpfs filesystems
    }
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS site_config (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        category TEXT NOT NULL,
        sort_order INTEGER NOT NULL,
        is_public INTEGER NOT NULL DEFAULT 1,
        is_featured_on_home INTEGER NOT NULL DEFAULT 0,
        data TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS media_assets (
        id TEXT PRIMARY KEY,
        filename TEXT NOT NULL,
        original_name TEXT NOT NULL,
        url TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        media_type TEXT NOT NULL,
        size_bytes INTEGER NOT NULL,
        compressed INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS admin_auth (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        password_hash TEXT NOT NULL,
        password_salt TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS admin_sessions (
        token_hash TEXT PRIMARY KEY,
        expires_at INTEGER NOT NULL,
        created_at INTEGER NOT NULL
      );
    `);
    this.seedIfEmpty();
  }

  private seedIfEmpty(): void {
    const configCount = this.db.prepare('SELECT COUNT(*) AS cnt FROM site_config').get() as { cnt: number };
    const projectCount = this.db.prepare('SELECT COUNT(*) AS cnt FROM projects').get() as { cnt: number };
    if (configCount.cnt > 0 && projectCount.cnt > 0) return;

    const now = new Date().toISOString();
    if (configCount.cnt === 0) {
      const insertCfg = this.db.prepare(
        'INSERT OR REPLACE INTO site_config (key, value, updated_at) VALUES (?, ?, ?)'
      );
      insertCfg.run('director', JSON.stringify(DEFAULT_SEED.director), now);
      insertCfg.run('hero', JSON.stringify(DEFAULT_SEED.hero), now);
      insertCfg.run('homeSections', JSON.stringify(DEFAULT_SEED.homeSections), now);
      insertCfg.run('footer', JSON.stringify(DEFAULT_SEED.footer), now);
      insertCfg.run('siteSettings', JSON.stringify(DEFAULT_SEED.siteSettings), now);
      insertCfg.run('navItems', JSON.stringify(DEFAULT_SEED.navItems), now);
    }

    if (projectCount.cnt === 0) {
      const insertProj = this.db.prepare(
        `INSERT OR REPLACE INTO projects
         (id, category, sort_order, is_public, is_featured_on_home, data, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      );
      DEFAULT_SEED.projects.forEach((project, idx) => {
        const sortOrder = typeof project.sortOrder === 'number' ? project.sortOrder : idx;
        const isPublic = project.isPublic === false ? 0 : 1;
        const isFeatured = project.isFeaturedOnHome ? 1 : 0;
        insertProj.run(
          project.id,
          project.category,
          sortOrder,
          isPublic,
          isFeatured,
          JSON.stringify({ ...project, sortOrder, isPublic: isPublic === 1, isFeaturedOnHome: isFeatured === 1 }),
          now
        );
      });
    }
  }

  getPortfolioData(includePrivate: boolean): PortfolioData {
    const rows = this.db.prepare('SELECT key, value FROM site_config').all() as Array<{
      key: string;
      value: string;
    }>;
    const map = new Map<string, unknown>();
    for (const row of rows) {
      map.set(row.key, JSON.parse(row.value));
    }

    const director = (map.get('director') as DirectorInfo) || DEFAULT_SEED.director;
    const hero = (map.get('hero') as HeroConfig) || DEFAULT_SEED.hero;
    const homeSections = (map.get('homeSections') as HomeSectionsConfig) || DEFAULT_SEED.homeSections;
    const footer = (map.get('footer') as FooterConfig) || DEFAULT_SEED.footer;
    const siteSettings = (map.get('siteSettings') as SiteSettings) || DEFAULT_SEED.siteSettings;
    let navItems = ((map.get('navItems') as NavMenuItem[]) || DEFAULT_SEED.navItems)
      .slice()
      .sort((a, b) => a.order - b.order);

    if (!includePrivate) {
      navItems = navItems.filter((item) => item.visible !== false);
    }

    const projectRows = this.db
      .prepare(
        includePrivate
          ? 'SELECT id, category, sort_order, is_public, is_featured_on_home, data FROM projects ORDER BY sort_order ASC'
          : 'SELECT id, category, sort_order, is_public, is_featured_on_home, data FROM projects WHERE is_public = 1 ORDER BY sort_order ASC'
      )
      .all() as Array<{
      id: string;
      category: string;
      sort_order: number;
      is_public: number;
      is_featured_on_home: number;
      data: string;
    }>;

    const projects: Project[] = projectRows.map((row) => {
      const parsed = JSON.parse(row.data) as Project;
      return {
        ...parsed,
        id: row.id,
        sortOrder: row.sort_order,
        isPublic: row.is_public === 1,
        isFeaturedOnHome: row.is_featured_on_home === 1
      };
    });

    return { director, hero, homeSections, footer, siteSettings, navItems, projects };
  }

  upsertSiteConfig(entries: Array<{ key: string; value: unknown }>, updatedAt: string): void {
    const upsert = this.db.prepare('INSERT OR REPLACE INTO site_config (key, value, updated_at) VALUES (?, ?, ?)');
    for (const entry of entries) {
      upsert.run(entry.key, JSON.stringify(entry.value), updatedAt);
    }
  }

  getNextProjectSortOrder(): number {
    const row = this.db.prepare('SELECT COALESCE(MAX(sort_order), -1) AS maxOrder FROM projects').get() as {
      maxOrder: number;
    };
    return row.maxOrder + 1;
  }

  createProject(project: Project, updatedAt: string): void {
    const sortOrder = typeof project.sortOrder === 'number' ? project.sortOrder : 0;
    this.db
      .prepare(
        `INSERT INTO projects (id, category, sort_order, is_public, is_featured_on_home, data, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        project.id,
        project.category,
        sortOrder,
        project.isPublic !== false ? 1 : 0,
        project.isFeaturedOnHome ? 1 : 0,
        JSON.stringify(project),
        updatedAt
      );
  }

  getProjectMeta(id: string): { id: string; sortOrder: number } | undefined {
    const row = this.db.prepare('SELECT id, sort_order FROM projects WHERE id = ?').get(id) as
      | { id: string; sort_order: number }
      | undefined;
    if (!row) return undefined;
    return { id: row.id, sortOrder: row.sort_order };
  }

  updateProject(project: Project, updatedAt: string): void {
    const sortOrder = typeof project.sortOrder === 'number' ? project.sortOrder : 0;
    this.db
      .prepare(
        `UPDATE projects
         SET category = ?, sort_order = ?, is_public = ?, is_featured_on_home = ?, data = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        project.category,
        sortOrder,
        project.isPublic !== false ? 1 : 0,
        project.isFeaturedOnHome ? 1 : 0,
        JSON.stringify(project),
        updatedAt,
        project.id
      );
  }

  deleteProject(id: string): boolean {
    const result = this.db.prepare('DELETE FROM projects WHERE id = ?').run(id);
    return result.changes > 0;
  }

  reorderProjects(orderedIds: string[], updatedAt: string): void {
    const stmt = this.db.prepare('UPDATE projects SET sort_order = ?, updated_at = ? WHERE id = ?');
    orderedIds.forEach((id, idx) => {
      stmt.run(idx, updatedAt, id);
    });
  }

  replaceUrlReferences(oldUrl: string, newUrl: string, updatedAt: string): void {
    const heroRow = this.db.prepare('SELECT value FROM site_config WHERE key = ?').get('hero') as
      | { value: string }
      | undefined;
    const directorRow = this.db.prepare('SELECT value FROM site_config WHERE key = ?').get('director') as
      | { value: string }
      | undefined;
    const hero = heroRow ? (JSON.parse(heroRow.value) as HeroConfig) : undefined;
    const director = directorRow ? (JSON.parse(directorRow.value) as DirectorInfo) : undefined;

    const projectRows = this.db.prepare('SELECT id, data FROM projects').all() as Array<{ id: string; data: string }>;
    const projects = projectRows.map((r) => JSON.parse(r.data) as Project);

    const { heroChanged, directorChanged, changedProjectIds } = replaceUrlsInPortfolioObjects(
      oldUrl,
      newUrl,
      hero,
      director,
      projects
    );

    if (heroChanged && hero) {
      this.db.prepare('UPDATE site_config SET value = ?, updated_at = ? WHERE key = ?').run(
        JSON.stringify(hero),
        updatedAt,
        'hero'
      );
    }
    if (directorChanged && director) {
      this.db.prepare('UPDATE site_config SET value = ?, updated_at = ? WHERE key = ?').run(
        JSON.stringify(director),
        updatedAt,
        'director'
      );
    }
    if (changedProjectIds.size > 0) {
      const updateProj = this.db.prepare('UPDATE projects SET data = ?, updated_at = ? WHERE id = ?');
      for (const proj of projects) {
        if (changedProjectIds.has(proj.id)) {
          updateProj.run(JSON.stringify(proj), updatedAt, proj.id);
        }
      }
    }
  }

  getAdminAuth(): { passwordHash: string; passwordSalt: string } | undefined {
    const row = this.db.prepare('SELECT password_hash, password_salt FROM admin_auth WHERE id = 1').get() as
      | { password_hash: string; password_salt: string }
      | undefined;
    if (!row) return undefined;
    return { passwordHash: row.password_hash, passwordSalt: row.password_salt };
  }

  setAdminAuth(passwordHash: string, passwordSalt: string, updatedAt: string, insertOnly = false): boolean {
    if (insertOnly && this.getAdminAuth()) return false;
    this.db
      .prepare('INSERT OR REPLACE INTO admin_auth (id, password_hash, password_salt, updated_at) VALUES (1, ?, ?, ?)')
      .run(passwordHash, passwordSalt, updatedAt);
    return true;
  }

  getSession(tokenHash: string): { tokenHash: string; expiresAt: number } | undefined {
    const row = this.db
      .prepare('SELECT token_hash, expires_at FROM admin_sessions WHERE token_hash = ?')
      .get(tokenHash) as { token_hash: string; expires_at: number } | undefined;
    if (!row) return undefined;
    return { tokenHash: row.token_hash, expiresAt: row.expires_at };
  }

  createSession(tokenHash: string, expiresAt: number, createdAt: number): void {
    this.db
      .prepare('INSERT INTO admin_sessions (token_hash, expires_at, created_at) VALUES (?, ?, ?)')
      .run(tokenHash, expiresAt, createdAt);
  }

  deleteSession(tokenHash: string): void {
    this.db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(tokenHash);
  }

  pruneExpiredSessions(nowMs: number): void {
    this.db.prepare('DELETE FROM admin_sessions WHERE expires_at < ?').run(nowMs);
  }

  listMediaAssets(): MediaAsset[] {
    const rows = this.db
      .prepare(
        'SELECT id, filename, original_name, url, mime_type, media_type, size_bytes, compressed, created_at FROM media_assets ORDER BY created_at DESC'
      )
      .all() as Array<{
      id: string;
      filename: string;
      original_name: string;
      url: string;
      mime_type: string;
      media_type: 'image' | 'video';
      size_bytes: number;
      compressed: number;
      created_at: string;
    }>;

    return rows.map((r) => ({
      id: r.id,
      filename: r.filename,
      originalName: r.original_name,
      url: r.url,
      mimeType: r.mime_type,
      mediaType: r.media_type,
      sizeBytes: r.size_bytes,
      compressed: r.compressed === 1,
      createdAt: r.created_at,
      source: 'upload'
    }));
  }

  getMediaAsset(id: string): StoredMediaAssetRow | undefined {
    const row = this.db
      .prepare(
        'SELECT id, filename, original_name, url, mime_type, media_type, size_bytes, compressed, created_at FROM media_assets WHERE id = ?'
      )
      .get(id) as
      | {
          id: string;
          filename: string;
          original_name: string;
          url: string;
          mime_type: string;
          media_type: 'image' | 'video';
          size_bytes: number;
          compressed: number;
          created_at: string;
        }
      | undefined;
    if (!row) return undefined;
    return {
      id: row.id,
      filename: row.filename,
      originalName: row.original_name,
      url: row.url,
      mimeType: row.mime_type,
      mediaType: row.media_type,
      sizeBytes: row.size_bytes,
      compressed: row.compressed === 1,
      createdAt: row.created_at
    };
  }

  insertMediaAsset(asset: StoredMediaAssetRow): void {
    this.db
      .prepare(
        `INSERT INTO media_assets (id, filename, original_name, url, mime_type, media_type, size_bytes, compressed, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        asset.id,
        asset.filename,
        asset.originalName,
        asset.url,
        asset.mimeType,
        asset.mediaType,
        asset.sizeBytes,
        asset.compressed ? 1 : 0,
        asset.createdAt
      );
  }

  updateMediaAsset(
    id: string,
    updates: {
      filename: string;
      originalName?: string;
      url: string;
      mimeType: string;
      mediaType?: 'image' | 'video';
      sizeBytes: number;
      compressed: boolean;
      createdAt: string;
    }
  ): void {
    const current = this.getMediaAsset(id);
    if (!current) return;
    this.db
      .prepare(
        `UPDATE media_assets
         SET filename = ?, original_name = ?, url = ?, mime_type = ?, media_type = ?, size_bytes = ?, compressed = ?, created_at = ?
         WHERE id = ?`
      )
      .run(
        updates.filename,
        updates.originalName ?? current.originalName,
        updates.url,
        updates.mimeType,
        updates.mediaType ?? current.mediaType,
        updates.sizeBytes,
        updates.compressed ? 1 : 0,
        updates.createdAt,
        id
      );
  }

  deleteMediaAsset(id: string): void {
    this.db.prepare('DELETE FROM media_assets WHERE id = ?').run(id);
  }
}

interface JsonStoreShape {
  siteConfig: {
    director: DirectorInfo;
    hero: HeroConfig;
    homeSections: HomeSectionsConfig;
    footer: FooterConfig;
    siteSettings: SiteSettings;
    navItems: NavMenuItem[];
  };
  projects: Project[];
  mediaAssets: StoredMediaAssetRow[];
  adminAuth: { passwordHash: string; passwordSalt: string; updatedAt: string } | null;
  adminSessions: Record<string, { tokenHash: string; expiresAt: number; createdAt: number }>;
}

class JsonFilePortfolioStore implements PortfolioStore {
  readonly backend = 'json' as const;
  private filePath: string;
  private state: JsonStoreShape;

  constructor(filePath: string) {
    this.filePath = filePath;
    this.state = this.loadOrSeed();
  }

  private createInitialState(): JsonStoreShape {
    return {
      siteConfig: {
        director: structuredClone(DEFAULT_SEED.director),
        hero: structuredClone(DEFAULT_SEED.hero),
        homeSections: structuredClone(DEFAULT_SEED.homeSections),
        footer: structuredClone(DEFAULT_SEED.footer),
        siteSettings: structuredClone(DEFAULT_SEED.siteSettings),
        navItems: structuredClone(DEFAULT_SEED.navItems)
      },
      projects: DEFAULT_SEED.projects.map((p, idx) => ({
        ...structuredClone(p),
        sortOrder: typeof p.sortOrder === 'number' ? p.sortOrder : idx,
        isPublic: p.isPublic !== false,
        isFeaturedOnHome: Boolean(p.isFeaturedOnHome)
      })),
      mediaAssets: [],
      adminAuth: null,
      adminSessions: {}
    };
  }

  private loadOrSeed(): JsonStoreShape {
    try {
      if (fs.existsSync(this.filePath)) {
        const parsed = JSON.parse(fs.readFileSync(this.filePath, 'utf-8')) as JsonStoreShape;
        if (parsed && parsed.siteConfig && Array.isArray(parsed.projects)) {
          return parsed;
        }
      }
    } catch {
      // Re-seed if corrupted
    }
    const fresh = this.createInitialState();
    this.persist(fresh);
    return fresh;
  }

  private persist(nextState: JsonStoreShape = this.state): void {
    try {
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      fs.writeFileSync(this.filePath, JSON.stringify(nextState), 'utf-8');
    } catch {
      // Keep working in memory even if disk write fails
    }
  }

  getPortfolioData(includePrivate: boolean): PortfolioData {
    let navItems = this.state.siteConfig.navItems.slice().sort((a, b) => a.order - b.order);
    if (!includePrivate) {
      navItems = navItems.filter((item) => item.visible !== false);
    }

    let projects = this.state.projects
      .slice()
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    if (!includePrivate) {
      projects = projects.filter((p) => p.isPublic !== false);
    }

    return {
      director: structuredClone(this.state.siteConfig.director),
      hero: structuredClone(this.state.siteConfig.hero),
      homeSections: structuredClone(this.state.siteConfig.homeSections),
      footer: structuredClone(this.state.siteConfig.footer),
      siteSettings: structuredClone(this.state.siteConfig.siteSettings),
      navItems: structuredClone(navItems),
      projects: structuredClone(projects)
    };
  }

  upsertSiteConfig(entries: Array<{ key: string; value: unknown }>, _updatedAt: string): void {
    void _updatedAt;
    for (const entry of entries) {
      if (entry.key === 'director') this.state.siteConfig.director = entry.value as DirectorInfo;
      if (entry.key === 'hero') this.state.siteConfig.hero = entry.value as HeroConfig;
      if (entry.key === 'homeSections') this.state.siteConfig.homeSections = entry.value as HomeSectionsConfig;
      if (entry.key === 'footer') this.state.siteConfig.footer = entry.value as FooterConfig;
      if (entry.key === 'siteSettings') this.state.siteConfig.siteSettings = entry.value as SiteSettings;
      if (entry.key === 'navItems') this.state.siteConfig.navItems = entry.value as NavMenuItem[];
    }
    this.persist();
  }

  getNextProjectSortOrder(): number {
    let maxOrder = -1;
    for (const proj of this.state.projects) {
      if (typeof proj.sortOrder === 'number' && proj.sortOrder > maxOrder) {
        maxOrder = proj.sortOrder;
      }
    }
    return maxOrder + 1;
  }

  createProject(project: Project, _updatedAt: string): void {
    void _updatedAt;
    this.state.projects.push(structuredClone(project));
    this.persist();
  }

  getProjectMeta(id: string): { id: string; sortOrder: number } | undefined {
    const found = this.state.projects.find((p) => p.id === id);
    if (!found) return undefined;
    return { id: found.id, sortOrder: typeof found.sortOrder === 'number' ? found.sortOrder : 0 };
  }

  updateProject(project: Project, _updatedAt: string): void {
    void _updatedAt;
    const idx = this.state.projects.findIndex((p) => p.id === project.id);
    if (idx !== -1) {
      this.state.projects[idx] = structuredClone(project);
      this.persist();
    }
  }

  deleteProject(id: string): boolean {
    const prevLen = this.state.projects.length;
    this.state.projects = this.state.projects.filter((p) => p.id !== id);
    if (this.state.projects.length !== prevLen) {
      this.persist();
      return true;
    }
    return false;
  }

  reorderProjects(orderedIds: string[], _updatedAt: string): void {
    void _updatedAt;
    const orderMap = new Map<string, number>();
    orderedIds.forEach((id, idx) => orderMap.set(id, idx));
    for (const proj of this.state.projects) {
      const nextOrder = orderMap.get(proj.id);
      if (typeof nextOrder === 'number') {
        proj.sortOrder = nextOrder;
      }
    }
    this.persist();
  }

  replaceUrlReferences(oldUrl: string, newUrl: string, _updatedAt: string): void {
    void _updatedAt;
    const { heroChanged, directorChanged, changedProjectIds } = replaceUrlsInPortfolioObjects(
      oldUrl,
      newUrl,
      this.state.siteConfig.hero,
      this.state.siteConfig.director,
      this.state.projects
    );
    if (heroChanged || directorChanged || changedProjectIds.size > 0) {
      this.persist();
    }
  }

  getAdminAuth(): { passwordHash: string; passwordSalt: string } | undefined {
    if (!this.state.adminAuth) return undefined;
    return {
      passwordHash: this.state.adminAuth.passwordHash,
      passwordSalt: this.state.adminAuth.passwordSalt
    };
  }

  setAdminAuth(passwordHash: string, passwordSalt: string, updatedAt: string, insertOnly = false): boolean {
    if (insertOnly && this.state.adminAuth) return false;
    this.state.adminAuth = { passwordHash, passwordSalt, updatedAt };
    this.persist();
    return true;
  }

  getSession(tokenHash: string): { tokenHash: string; expiresAt: number } | undefined {
    const sess = this.state.adminSessions[tokenHash];
    if (!sess) return undefined;
    return { tokenHash: sess.tokenHash, expiresAt: sess.expiresAt };
  }

  createSession(tokenHash: string, expiresAt: number, createdAt: number): void {
    this.state.adminSessions[tokenHash] = { tokenHash, expiresAt, createdAt };
    this.persist();
  }

  deleteSession(tokenHash: string): void {
    if (this.state.adminSessions[tokenHash]) {
      delete this.state.adminSessions[tokenHash];
      this.persist();
    }
  }

  pruneExpiredSessions(nowMs: number): void {
    let changed = false;
    for (const [key, sess] of Object.entries(this.state.adminSessions)) {
      if (sess.expiresAt < nowMs) {
        delete this.state.adminSessions[key];
        changed = true;
      }
    }
    if (changed) this.persist();
  }

  listMediaAssets(): MediaAsset[] {
    return this.state.mediaAssets
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((r) => ({ ...r, source: 'upload' as const }));
  }

  getMediaAsset(id: string): StoredMediaAssetRow | undefined {
    const found = this.state.mediaAssets.find((a) => a.id === id);
    return found ? { ...found } : undefined;
  }

  insertMediaAsset(asset: StoredMediaAssetRow): void {
    this.state.mediaAssets.push({ ...asset });
    this.persist();
  }

  updateMediaAsset(
    id: string,
    updates: {
      filename: string;
      originalName?: string;
      url: string;
      mimeType: string;
      mediaType?: 'image' | 'video';
      sizeBytes: number;
      compressed: boolean;
      createdAt: string;
    }
  ): void {
    const idx = this.state.mediaAssets.findIndex((a) => a.id === id);
    if (idx !== -1) {
      this.state.mediaAssets[idx] = {
        ...this.state.mediaAssets[idx],
        filename: updates.filename,
        originalName: updates.originalName ?? this.state.mediaAssets[idx].originalName,
        url: updates.url,
        mimeType: updates.mimeType,
        mediaType: updates.mediaType ?? this.state.mediaAssets[idx].mediaType,
        sizeBytes: updates.sizeBytes,
        compressed: updates.compressed,
        createdAt: updates.createdAt
      };
      this.persist();
    }
  }

  deleteMediaAsset(id: string): void {
    const prevLen = this.state.mediaAssets.length;
    this.state.mediaAssets = this.state.mediaAssets.filter((a) => a.id !== id);
    if (this.state.mediaAssets.length !== prevLen) {
      this.persist();
    }
  }
}

export function createPortfolioStore(dataDir: string): PortfolioStore {
  try {
    fs.mkdirSync(dataDir, { recursive: true });
  } catch {
    // Fallback handled by JsonFilePortfolioStore
  }

  try {
    const nodeRequire = createRequire(import.meta.url);
    const sqliteMod = nodeRequire('node:sqlite') as {
      DatabaseSync: new (filename: string) => SqliteDatabaseLike;
    };
    if (sqliteMod && typeof sqliteMod.DatabaseSync === 'function') {
      const dbPath = path.join(dataDir, 'portfolio.db');
      const db = new sqliteMod.DatabaseSync(dbPath);
      return new SqlitePortfolioStore(db);
    }
  } catch (err) {
    console.warn('node:sqlite unavailable, using JSON file store fallback:', err instanceof Error ? err.message : err);
  }

  return new JsonFilePortfolioStore(path.join(dataDir, 'portfolio-store.json'));
}
