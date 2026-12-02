import { createRequire } from 'node:module';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_SEED } from './default-seed.mjs';

function replaceUrlsInPortfolioObjects(oldUrl, newUrl, hero, director, projects) {
  let heroChanged = false;
  let directorChanged = false;
  const changedProjectIds = new Set();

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

class SqlitePortfolioStore {
  constructor(db, isEphemeral) {
    this.backend = 'sqlite';
    this.isSharedPersistent = !isEphemeral;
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
      CREATE TABLE IF NOT EXISTS server_secrets (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `);
    this.seedIfEmpty();
  }

  seedIfEmpty() {
    const configCount = this.db.prepare('SELECT COUNT(*) AS cnt FROM site_config').get();
    const projectCount = this.db.prepare('SELECT COUNT(*) AS cnt FROM projects').get();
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

  async getOrCreateSessionSecret() {
    const row = this.db.prepare('SELECT value FROM server_secrets WHERE key = ?').get('session_secret');
    if (row && row.value) return row.value;
    const generated = crypto.randomBytes(32).toString('hex');
    this.db.prepare('INSERT OR IGNORE INTO server_secrets (key, value) VALUES (?, ?)').run('session_secret', generated);
    const saved = this.db.prepare('SELECT value FROM server_secrets WHERE key = ?').get('session_secret');
    return saved?.value || generated;
  }

  async getPortfolioData(includePrivate) {
    const rows = this.db.prepare('SELECT key, value FROM site_config').all();
    const map = new Map();
    for (const row of rows) {
      map.set(row.key, JSON.parse(row.value));
    }

    const director = map.get('director') || DEFAULT_SEED.director;
    const hero = map.get('hero') || DEFAULT_SEED.hero;
    const homeSections = map.get('homeSections') || DEFAULT_SEED.homeSections;
    const footer = map.get('footer') || DEFAULT_SEED.footer;
    const siteSettings = map.get('siteSettings') || DEFAULT_SEED.siteSettings;
    let navItems = (map.get('navItems') || DEFAULT_SEED.navItems)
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
      .all();

    const projects = projectRows.map((row) => {
      const parsed = JSON.parse(row.data);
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

  async upsertSiteConfig(entries, updatedAt) {
    const upsert = this.db.prepare('INSERT OR REPLACE INTO site_config (key, value, updated_at) VALUES (?, ?, ?)');
    for (const entry of entries) {
      upsert.run(entry.key, JSON.stringify(entry.value), updatedAt);
    }
  }

  async getNextProjectSortOrder() {
    const row = this.db.prepare('SELECT COALESCE(MAX(sort_order), -1) AS maxOrder FROM projects').get();
    return row.maxOrder + 1;
  }

  async createProject(project, updatedAt) {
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

  async getProjectMeta(id) {
    const row = this.db.prepare('SELECT id, sort_order FROM projects WHERE id = ?').get(id);
    if (!row) return undefined;
    return { id: row.id, sortOrder: row.sort_order };
  }

  async updateProject(project, updatedAt) {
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

  async deleteProject(id) {
    const result = this.db.prepare('DELETE FROM projects WHERE id = ?').run(id);
    return result.changes > 0;
  }

  async reorderProjects(orderedIds, updatedAt) {
    const stmt = this.db.prepare('UPDATE projects SET sort_order = ?, updated_at = ? WHERE id = ?');
    orderedIds.forEach((id, idx) => {
      stmt.run(idx, updatedAt, id);
    });
  }

  async replaceUrlReferences(oldUrl, newUrl, updatedAt) {
    const heroRow = this.db.prepare('SELECT value FROM site_config WHERE key = ?').get('hero');
    const directorRow = this.db.prepare('SELECT value FROM site_config WHERE key = ?').get('director');
    const hero = heroRow ? JSON.parse(heroRow.value) : undefined;
    const director = directorRow ? JSON.parse(directorRow.value) : undefined;

    const projectRows = this.db.prepare('SELECT id, data FROM projects').all();
    const projects = projectRows.map((r) => JSON.parse(r.data));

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

  async getAdminAuth() {
    const row = this.db.prepare('SELECT password_hash, password_salt FROM admin_auth WHERE id = 1').get();
    if (!row) return undefined;
    return { passwordHash: row.password_hash, passwordSalt: row.password_salt };
  }

  async setAdminAuth(passwordHash, passwordSalt, updatedAt, insertOnly = false) {
    if (insertOnly && (await this.getAdminAuth())) return false;
    this.db
      .prepare('INSERT OR REPLACE INTO admin_auth (id, password_hash, password_salt, updated_at) VALUES (1, ?, ?, ?)')
      .run(passwordHash, passwordSalt, updatedAt);
    return true;
  }

  async getSession(tokenHash) {
    const row = this.db
      .prepare('SELECT token_hash, expires_at FROM admin_sessions WHERE token_hash = ?')
      .get(tokenHash);
    if (!row) return undefined;
    return { tokenHash: row.token_hash, expiresAt: row.expires_at };
  }

  async createSession(tokenHash, expiresAt, createdAt) {
    this.db
      .prepare('INSERT INTO admin_sessions (token_hash, expires_at, created_at) VALUES (?, ?, ?)')
      .run(tokenHash, expiresAt, createdAt);
  }

  async deleteSession(tokenHash) {
    this.db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(tokenHash);
  }

  async pruneExpiredSessions(nowMs) {
    this.db.prepare('DELETE FROM admin_sessions WHERE expires_at < ?').run(nowMs);
  }

  async listMediaAssets() {
    const rows = this.db
      .prepare(
        'SELECT id, filename, original_name, url, mime_type, media_type, size_bytes, compressed, created_at FROM media_assets ORDER BY created_at DESC'
      )
      .all();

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

  async getMediaAsset(id) {
    const row = this.db
      .prepare(
        'SELECT id, filename, original_name, url, mime_type, media_type, size_bytes, compressed, created_at FROM media_assets WHERE id = ?'
      )
      .get(id);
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

  async insertMediaAsset(asset) {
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

  async updateMediaAsset(id, updates) {
    const current = await this.getMediaAsset(id);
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

  async deleteMediaAsset(id) {
    this.db.prepare('DELETE FROM media_assets WHERE id = ?').run(id);
  }
}

class JsonFilePortfolioStore {
  constructor(filePath, isEphemeral) {
    this.backend = 'json';
    this.isSharedPersistent = !isEphemeral;
    this.filePath = filePath;
    this.state = this.loadOrSeed();
  }

  createInitialState() {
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
      adminSessions: {},
      sessionSecret: crypto.randomBytes(32).toString('hex')
    };
  }

  loadOrSeed() {
    try {
      if (fs.existsSync(this.filePath)) {
        const parsed = JSON.parse(fs.readFileSync(this.filePath, 'utf-8'));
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

  persist(nextState = this.state) {
    try {
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      fs.writeFileSync(this.filePath, JSON.stringify(nextState), 'utf-8');
    } catch {
      // Keep operating in memory if filesystem write fails
    }
  }

  async getOrCreateSessionSecret() {
    if (!this.state.sessionSecret) {
      this.state.sessionSecret = crypto.randomBytes(32).toString('hex');
      this.persist();
    }
    return this.state.sessionSecret;
  }

  async getPortfolioData(includePrivate) {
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

  async upsertSiteConfig(entries) {
    for (const entry of entries) {
      if (entry.key === 'director') this.state.siteConfig.director = entry.value;
      if (entry.key === 'hero') this.state.siteConfig.hero = entry.value;
      if (entry.key === 'homeSections') this.state.siteConfig.homeSections = entry.value;
      if (entry.key === 'footer') this.state.siteConfig.footer = entry.value;
      if (entry.key === 'siteSettings') this.state.siteConfig.siteSettings = entry.value;
      if (entry.key === 'navItems') this.state.siteConfig.navItems = entry.value;
    }
    this.persist();
  }

  async getNextProjectSortOrder() {
    let maxOrder = -1;
    for (const proj of this.state.projects) {
      if (typeof proj.sortOrder === 'number' && proj.sortOrder > maxOrder) {
        maxOrder = proj.sortOrder;
      }
    }
    return maxOrder + 1;
  }

  async createProject(project) {
    this.state.projects.push(structuredClone(project));
    this.persist();
  }

  async getProjectMeta(id) {
    const found = this.state.projects.find((p) => p.id === id);
    if (!found) return undefined;
    return { id: found.id, sortOrder: typeof found.sortOrder === 'number' ? found.sortOrder : 0 };
  }

  async updateProject(project) {
    const idx = this.state.projects.findIndex((p) => p.id === project.id);
    if (idx !== -1) {
      this.state.projects[idx] = structuredClone(project);
      this.persist();
    }
  }

  async deleteProject(id) {
    const prevLen = this.state.projects.length;
    this.state.projects = this.state.projects.filter((p) => p.id !== id);
    if (this.state.projects.length !== prevLen) {
      this.persist();
      return true;
    }
    return false;
  }

  async reorderProjects(orderedIds) {
    const orderMap = new Map();
    orderedIds.forEach((id, idx) => orderMap.set(id, idx));
    for (const proj of this.state.projects) {
      const nextOrder = orderMap.get(proj.id);
      if (typeof nextOrder === 'number') {
        proj.sortOrder = nextOrder;
      }
    }
    this.persist();
  }

  async replaceUrlReferences(oldUrl, newUrl) {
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

  async getAdminAuth() {
    if (!this.state.adminAuth) return undefined;
    return {
      passwordHash: this.state.adminAuth.passwordHash,
      passwordSalt: this.state.adminAuth.passwordSalt
    };
  }

  async setAdminAuth(passwordHash, passwordSalt, updatedAt, insertOnly = false) {
    if (insertOnly && this.state.adminAuth) return false;
    this.state.adminAuth = { passwordHash, passwordSalt, updatedAt };
    this.persist();
    return true;
  }

  async getSession(tokenHash) {
    const sess = this.state.adminSessions[tokenHash];
    if (!sess) return undefined;
    return { tokenHash: sess.tokenHash, expiresAt: sess.expiresAt };
  }

  async createSession(tokenHash, expiresAt, createdAt) {
    this.state.adminSessions[tokenHash] = { tokenHash, expiresAt, createdAt };
    this.persist();
  }

  async deleteSession(tokenHash) {
    if (this.state.adminSessions[tokenHash]) {
      delete this.state.adminSessions[tokenHash];
      this.persist();
    }
  }

  async pruneExpiredSessions(nowMs) {
    let changed = false;
    for (const [key, sess] of Object.entries(this.state.adminSessions)) {
      if (sess.expiresAt < nowMs) {
        delete this.state.adminSessions[key];
        changed = true;
      }
    }
    if (changed) this.persist();
  }

  async listMediaAssets() {
    return this.state.mediaAssets
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((r) => ({ ...r, source: 'upload' }));
  }

  async getMediaAsset(id) {
    const found = this.state.mediaAssets.find((a) => a.id === id);
    return found ? { ...found } : undefined;
  }

  async insertMediaAsset(asset) {
    this.state.mediaAssets.push({ ...asset });
    this.persist();
  }

  async updateMediaAsset(id, updates) {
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

  async deleteMediaAsset(id) {
    const prevLen = this.state.mediaAssets.length;
    this.state.mediaAssets = this.state.mediaAssets.filter((a) => a.id !== id);
    if (this.state.mediaAssets.length !== prevLen) {
      this.persist();
    }
  }
}

class RedisRestPortfolioStore {
  constructor(restUrl, restToken) {
    this.backend = 'redis';
    this.isSharedPersistent = true;
    this.restUrl = restUrl.replace(/\/+$/, '');
    this.restToken = restToken;
    this.prefix = 'geon_portfolio:';
  }

  async command(args) {
    const res = await fetch(this.restUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.restToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(args)
    });
    if (!res.ok) {
      throw new Error(`Redis REST error (${res.status})`);
    }
    const payload = await res.json();
    if (payload.error) {
      throw new Error(payload.error);
    }
    return payload.result;
  }

  async pipeline(commands) {
    const res = await fetch(`${this.restUrl}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.restToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(commands)
    });
    if (!res.ok) {
      throw new Error(`Redis pipeline error (${res.status})`);
    }
    const results = await res.json();
    return results.map((item) => {
      if (item.error) throw new Error(item.error);
      return item.result;
    });
  }

  defaultConfig() {
    return {
      director: structuredClone(DEFAULT_SEED.director),
      hero: structuredClone(DEFAULT_SEED.hero),
      homeSections: structuredClone(DEFAULT_SEED.homeSections),
      footer: structuredClone(DEFAULT_SEED.footer),
      siteSettings: structuredClone(DEFAULT_SEED.siteSettings),
      navItems: structuredClone(DEFAULT_SEED.navItems)
    };
  }

  defaultProjects() {
    return DEFAULT_SEED.projects.map((p, idx) => ({
      ...structuredClone(p),
      sortOrder: typeof p.sortOrder === 'number' ? p.sortOrder : idx,
      isPublic: p.isPublic !== false,
      isFeaturedOnHome: Boolean(p.isFeaturedOnHome)
    }));
  }

  async loadConfigAndProjects() {
    const [rawCfg, rawProjs] = await this.pipeline([
      ['GET', `${this.prefix}config`],
      ['GET', `${this.prefix}projects`]
    ]);

    let config = rawCfg ? JSON.parse(rawCfg) : null;
    if (!config) {
      config = this.defaultConfig();
      await this.command(['SET', `${this.prefix}config`, JSON.stringify(config), 'NX']);
    }

    let projects = rawProjs ? JSON.parse(rawProjs) : null;
    if (!Array.isArray(projects)) {
      projects = this.defaultProjects();
      await this.command(['SET', `${this.prefix}projects`, JSON.stringify(projects), 'NX']);
    }

    return { config, projects };
  }

  async getOrCreateSessionSecret() {
    const existing = await this.command(['GET', `${this.prefix}session_secret`]);
    if (existing) return existing;
    const generated = crypto.randomBytes(32).toString('hex');
    await this.command(['SET', `${this.prefix}session_secret`, generated, 'NX']);
    return (await this.command(['GET', `${this.prefix}session_secret`])) || generated;
  }

  async getPortfolioData(includePrivate) {
    const { config, projects: allProjects } = await this.loadConfigAndProjects();

    let navItems = (config.navItems || DEFAULT_SEED.navItems).slice().sort((a, b) => a.order - b.order);
    if (!includePrivate) {
      navItems = navItems.filter((item) => item.visible !== false);
    }

    let projects = allProjects.slice().sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    if (!includePrivate) {
      projects = projects.filter((p) => p.isPublic !== false);
    }

    return {
      director: config.director || DEFAULT_SEED.director,
      hero: config.hero || DEFAULT_SEED.hero,
      homeSections: config.homeSections || DEFAULT_SEED.homeSections,
      footer: config.footer || DEFAULT_SEED.footer,
      siteSettings: config.siteSettings || DEFAULT_SEED.siteSettings,
      navItems,
      projects
    };
  }

  async upsertSiteConfig(entries) {
    const rawCfg = await this.command(['GET', `${this.prefix}config`]);
    const config = rawCfg ? JSON.parse(rawCfg) : this.defaultConfig();
    for (const entry of entries) {
      config[entry.key] = entry.value;
    }
    await this.command(['SET', `${this.prefix}config`, JSON.stringify(config)]);
  }

  async getNextProjectSortOrder() {
    const { projects } = await this.loadConfigAndProjects();
    let maxOrder = -1;
    for (const proj of projects) {
      if (typeof proj.sortOrder === 'number' && proj.sortOrder > maxOrder) {
        maxOrder = proj.sortOrder;
      }
    }
    return maxOrder + 1;
  }

  async createProject(project) {
    const { projects } = await this.loadConfigAndProjects();
    projects.push(project);
    await this.command(['SET', `${this.prefix}projects`, JSON.stringify(projects)]);
  }

  async getProjectMeta(id) {
    const { projects } = await this.loadConfigAndProjects();
    const found = projects.find((p) => p.id === id);
    if (!found) return undefined;
    return { id: found.id, sortOrder: typeof found.sortOrder === 'number' ? found.sortOrder : 0 };
  }

  async updateProject(project) {
    const { projects } = await this.loadConfigAndProjects();
    const idx = projects.findIndex((p) => p.id === project.id);
    if (idx !== -1) {
      projects[idx] = project;
      await this.command(['SET', `${this.prefix}projects`, JSON.stringify(projects)]);
    }
  }

  async deleteProject(id) {
    const { projects } = await this.loadConfigAndProjects();
    const next = projects.filter((p) => p.id !== id);
    if (next.length === projects.length) return false;
    await this.command(['SET', `${this.prefix}projects`, JSON.stringify(next)]);
    return true;
  }

  async reorderProjects(orderedIds) {
    const { projects } = await this.loadConfigAndProjects();
    const orderMap = new Map();
    orderedIds.forEach((id, idx) => orderMap.set(id, idx));
    for (const proj of projects) {
      const nextOrder = orderMap.get(proj.id);
      if (typeof nextOrder === 'number') {
        proj.sortOrder = nextOrder;
      }
    }
    await this.command(['SET', `${this.prefix}projects`, JSON.stringify(projects)]);
  }

  async replaceUrlReferences(oldUrl, newUrl) {
    const { config, projects } = await this.loadConfigAndProjects();
    const { heroChanged, directorChanged, changedProjectIds } = replaceUrlsInPortfolioObjects(
      oldUrl,
      newUrl,
      config.hero,
      config.director,
      projects
    );
    const cmds = [];
    if (heroChanged || directorChanged) {
      cmds.push(['SET', `${this.prefix}config`, JSON.stringify(config)]);
    }
    if (changedProjectIds.size > 0) {
      cmds.push(['SET', `${this.prefix}projects`, JSON.stringify(projects)]);
    }
    if (cmds.length > 0) {
      await this.pipeline(cmds);
    }
  }

  async getAdminAuth() {
    const raw = await this.command(['GET', `${this.prefix}admin_auth`]);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw);
    return { passwordHash: parsed.passwordHash, passwordSalt: parsed.passwordSalt };
  }

  async setAdminAuth(passwordHash, passwordSalt, updatedAt, insertOnly = false) {
    const payload = JSON.stringify({ passwordHash, passwordSalt, updatedAt });
    if (insertOnly) {
      const res = await this.command(['SET', `${this.prefix}admin_auth`, payload, 'NX']);
      return res === 'OK';
    }
    await this.command(['SET', `${this.prefix}admin_auth`, payload]);
    return true;
  }

  async getSession(tokenHash) {
    const raw = await this.command(['GET', `${this.prefix}session:${tokenHash}`]);
    if (!raw) return undefined;
    return JSON.parse(raw);
  }

  async createSession(tokenHash, expiresAt, createdAt) {
    const ttlMs = Math.max(1000, expiresAt - Date.now());
    await this.command([
      'SET',
      `${this.prefix}session:${tokenHash}`,
      JSON.stringify({ tokenHash, expiresAt, createdAt }),
      'PX',
      String(ttlMs)
    ]);
  }

  async deleteSession(tokenHash) {
    await this.command(['DEL', `${this.prefix}session:${tokenHash}`]);
  }

  async pruneExpiredSessions() {
    // Redis PX TTL expires session keys automatically
  }

  async loadMedia() {
    const raw = await this.command(['GET', `${this.prefix}media`]);
    return raw ? JSON.parse(raw) : [];
  }

  async listMediaAssets() {
    const list = await this.loadMedia();
    return list
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((r) => ({ ...r, source: 'upload' }));
  }

  async getMediaAsset(id) {
    const list = await this.loadMedia();
    return list.find((a) => a.id === id);
  }

  async insertMediaAsset(asset) {
    const list = await this.loadMedia();
    list.push(asset);
    await this.command(['SET', `${this.prefix}media`, JSON.stringify(list)]);
  }

  async updateMediaAsset(id, updates) {
    const list = await this.loadMedia();
    const idx = list.findIndex((a) => a.id === id);
    if (idx !== -1) {
      list[idx] = {
        ...list[idx],
        filename: updates.filename,
        originalName: updates.originalName ?? list[idx].originalName,
        url: updates.url,
        mimeType: updates.mimeType,
        mediaType: updates.mediaType ?? list[idx].mediaType,
        sizeBytes: updates.sizeBytes,
        compressed: updates.compressed,
        createdAt: updates.createdAt
      };
      await this.command(['SET', `${this.prefix}media`, JSON.stringify(list)]);
    }
  }

  async deleteMediaAsset(id) {
    const list = await this.loadMedia();
    const next = list.filter((a) => a.id !== id);
    if (next.length !== list.length) {
      await this.command(['SET', `${this.prefix}media`, JSON.stringify(next)]);
    }
  }
}

export function createPortfolioStore(dataDir, options = {}) {
  const isVercel = Boolean(options.isVercel);
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '';
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';

  if (redisUrl && redisToken) {
    return new RedisRestPortfolioStore(redisUrl, redisToken);
  }

  try {
    fs.mkdirSync(dataDir, { recursive: true });
  } catch {
    // Fallback handled by JsonFilePortfolioStore
  }

  try {
    const baseRef =
      typeof import.meta !== 'undefined' && import.meta.url
        ? import.meta.url
        : path.join(process.cwd(), 'package.json');
    const nodeRequire = createRequire(baseRef);
    const sqliteMod = nodeRequire('node:sqlite');
    if (sqliteMod && typeof sqliteMod.DatabaseSync === 'function') {
      const dbPath = path.join(dataDir, 'portfolio.db');
      const db = new sqliteMod.DatabaseSync(dbPath);
      return new SqlitePortfolioStore(db, isVercel);
    }
  } catch (err) {
    console.warn('node:sqlite unavailable, using JSON file store fallback:', err instanceof Error ? err.message : err);
  }

  return new JsonFilePortfolioStore(path.join(dataDir, 'portfolio-store.json'), isVercel);
}
