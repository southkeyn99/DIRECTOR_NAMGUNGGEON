import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import type {
  PortfolioData,
  Project,
  DirectorInfo,
  HeroConfig,
  HomeSectionsConfig,
  FooterConfig,
  SiteSettings,
  NavMenuItem,
  MediaAsset,
  UploadLimits
} from './types.ts';

const execFileAsync = promisify(execFile);

const PORT = Number(process.env.PORT) || 3000;
const IS_VERCEL = process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);
const IS_PRODUCTION =
  IS_VERCEL ||
  process.env.NODE_ENV === 'production' ||
  (process.env.npm_lifecycle_event === 'start' && fs.existsSync(path.resolve('dist', 'index.html')));

const CURRENT_DIR = path.dirname(fileURLToPath(import.meta.url));
const BASE_WRITABLE_DIR = IS_VERCEL ? '/tmp' : process.cwd();
const DATA_DIR = path.join(BASE_WRITABLE_DIR, 'data');
const UPLOADS_DIR = path.join(BASE_WRITABLE_DIR, 'uploads');
const TMP_UPLOADS_DIR = path.join(UPLOADS_DIR, '.tmp');
const DB_PATH = path.join(DATA_DIR, 'portfolio.db');

const SEED_CANDIDATES = [
  path.resolve('server', 'default-seed.json'),
  path.join(process.cwd(), 'server', 'default-seed.json'),
  path.resolve(CURRENT_DIR, 'server', 'default-seed.json'),
  path.resolve(CURRENT_DIR, '..', 'server', 'default-seed.json')
];
const SEED_PATH = SEED_CANDIDATES.find((candidate) => fs.existsSync(candidate)) || SEED_CANDIDATES[0];

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(TMP_UPLOADS_DIR, { recursive: true });

const SESSION_COOKIE_NAME = 'geon_admin_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12시간
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const DEFAULT_IMAGE_MB = 20;
const DEFAULT_VIDEO_MB = 500;
const CHUNK_SIZE_BYTES = IS_VERCEL ? 2 * 1024 * 1024 : 4 * 1024 * 1024; // Vercel 4.5MB 제한 및 프록시 제한 회피용 분할 업로드

const parseMbEnv = (raw: string | undefined, fallbackMb: number): { bytes: number; configured: boolean } => {
  if (raw && raw.trim() !== '') {
    const parsed = Number(raw.trim());
    if (Number.isFinite(parsed) && parsed > 0) {
      return { bytes: Math.floor(parsed * 1024 * 1024), configured: true };
    }
  }
  return { bytes: fallbackMb * 1024 * 1024, configured: false };
};

const IMAGE_LIMIT_INFO = parseMbEnv(process.env.MAX_IMAGE_UPLOAD_MB, DEFAULT_IMAGE_MB);
const VIDEO_LIMIT_INFO = parseMbEnv(process.env.MAX_VIDEO_UPLOAD_MB, DEFAULT_VIDEO_MB);

const ALLOWED_IMAGE_EXTS = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
const ALLOWED_VIDEO_EXTS = ['.mp4', '.mov', '.m4v', '.webm'];
const ALLOWED_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const ALLOWED_VIDEO_MIMES = ['video/mp4', 'video/quicktime', 'video/x-m4v', 'video/webm'];

let ffmpegAvailable = false;
try {
  await execFileAsync('ffmpeg', ['-version'], { timeout: 3000 });
  ffmpegAvailable = true;
} catch {
  ffmpegAvailable = false;
}

// --- SQLite Database Initialization ---
const db = new DatabaseSync(DB_PATH);
try {
  db.exec('PRAGMA journal_mode = WAL;');
} catch {
  // Fallback to default journal mode on ephemeral filesystems
}
db.exec(`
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

function loadSeedData(): PortfolioData {
  const raw = fs.readFileSync(SEED_PATH, 'utf-8');
  return JSON.parse(raw) as PortfolioData;
}

function seedDatabaseIfEmpty(): void {
  const configCount = db.prepare('SELECT COUNT(*) AS cnt FROM site_config').get() as { cnt: number };
  const projectCount = db.prepare('SELECT COUNT(*) AS cnt FROM projects').get() as { cnt: number };

  if (configCount.cnt > 0 && projectCount.cnt > 0) {
    return;
  }

  const seed = loadSeedData();
  const now = new Date().toISOString();

  if (configCount.cnt === 0) {
    const insertCfg = db.prepare(
      'INSERT OR REPLACE INTO site_config (key, value, updated_at) VALUES (?, ?, ?)'
    );
    insertCfg.run('director', JSON.stringify(seed.director), now);
    insertCfg.run('hero', JSON.stringify(seed.hero), now);
    insertCfg.run('homeSections', JSON.stringify(seed.homeSections), now);
    insertCfg.run('footer', JSON.stringify(seed.footer), now);
    insertCfg.run('siteSettings', JSON.stringify(seed.siteSettings), now);
    insertCfg.run('navItems', JSON.stringify(seed.navItems), now);
  }

  if (projectCount.cnt === 0) {
    const insertProj = db.prepare(
      `INSERT OR REPLACE INTO projects
       (id, category, sort_order, is_public, is_featured_on_home, data, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    seed.projects.forEach((project, idx) => {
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

seedDatabaseIfEmpty();

// --- Security & Validation Helpers ---
function sanitizeUrl(url: unknown): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  const lower = trimmed.toLowerCase().replace(/[\u0000-\u001F\s]+/g, '');
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:')
  ) {
    return '';
  }
  return trimmed;
}

function sanitizeProjectUrls(project: Project): Project {
  return {
    ...project,
    posterUrl: project.posterUrl ? sanitizeUrl(project.posterUrl) : undefined,
    videoUrl: project.videoUrl ? sanitizeUrl(project.videoUrl) : undefined,
    videoPosterUrl: project.videoPosterUrl ? sanitizeUrl(project.videoPosterUrl) : undefined,
    link: project.link ? sanitizeUrl(project.link) : undefined,
    stillPhotos: Array.isArray(project.stillPhotos)
      ? project.stillPhotos.map(sanitizeUrl).filter(Boolean)
      : undefined,
    awardsList: Array.isArray(project.awardsList)
      ? project.awardsList.map((award) => {
          if (typeof award === 'string') return award;
          return {
            ...award,
            link: award.link ? sanitizeUrl(award.link) : undefined,
            suffixLink: award.suffixLink ? sanitizeUrl(award.suffixLink) : undefined
          };
        })
      : undefined
  };
}

function getAllPortfolioData(includePrivate: boolean): PortfolioData {
  const rows = db.prepare('SELECT key, value FROM site_config').all() as Array<{ key: string; value: string }>;
  const map = new Map<string, unknown>();
  for (const row of rows) {
    map.set(row.key, JSON.parse(row.value));
  }
  const seed = loadSeedData();

  const director = (map.get('director') as DirectorInfo) || seed.director;
  const hero = (map.get('hero') as HeroConfig) || seed.hero;
  const homeSections = (map.get('homeSections') as HomeSectionsConfig) || seed.homeSections;
  const footer = (map.get('footer') as FooterConfig) || seed.footer;
  const siteSettings = (map.get('siteSettings') as SiteSettings) || seed.siteSettings;
  let navItems = ((map.get('navItems') as NavMenuItem[]) || seed.navItems)
    .slice()
    .sort((a, b) => a.order - b.order);

  if (!includePrivate) {
    navItems = navItems.filter((item) => item.visible !== false);
  }

  const projectRows = db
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

  return {
    director,
    hero,
    homeSections,
    footer,
    siteSettings,
    navItems,
    projects
  };
}

function isEnvPasswordConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
}

function getClaimedAdminAuth(): { password_hash: string; password_salt: string } | undefined {
  return db.prepare('SELECT password_hash, password_salt FROM admin_auth WHERE id = 1').get() as
    | { password_hash: string; password_salt: string }
    | undefined;
}

function verifyAdminPassword(candidate: string): boolean {
  if (!candidate) return false;

  if (isEnvPasswordConfigured()) {
    const expected = process.env.ADMIN_PASSWORD!.trim();
    const candidateDigest = crypto.createHash('sha256').update(candidate).digest();
    const expectedDigest = crypto.createHash('sha256').update(expected).digest();
    return crypto.timingSafeEqual(candidateDigest, expectedDigest);
  }

  const claimed = getClaimedAdminAuth();
  if (!claimed) return false;
  const derived = crypto.scryptSync(candidate, claimed.password_salt, 64);
  const stored = Buffer.from(claimed.password_hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function signSessionToken(rawToken: string): string {
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(rawToken).digest('hex');
  return `${rawToken}.${sig}`;
}

function verifySessionSignature(cookieValue: string): string | null {
  const parts = cookieValue.split('.');
  if (parts.length !== 2) return null;
  const [rawToken, providedSig] = parts;
  if (!rawToken || !providedSig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(rawToken).digest('hex');
  const a = Buffer.from(providedSig, 'hex');
  const b = Buffer.from(expectedSig, 'hex');
  if (a.length !== b.length || a.length === 0) return null;
  if (!crypto.timingSafeEqual(a, b)) return null;
  return rawToken;
}

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  const result: Record<string, string> = {};
  if (!header) return result;
  for (const part of header.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

function isRequestHttps(req: Request): boolean {
  const proto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  const origin = String(req.headers.origin || '').toLowerCase();
  const referer = String(req.headers.referer || '').toLowerCase();
  return (
    req.secure ||
    proto.includes('https') ||
    origin.startsWith('https://') ||
    referer.startsWith('https://')
  );
}

function setSessionCookie(req: Request, res: Response, signedToken: string): void {
  const isHttps = isRequestHttps(req);
  res.cookie(SESSION_COOKIE_NAME, signedToken, {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    partitioned: isHttps,
    path: '/',
    maxAge: SESSION_TTL_MS
  });
}

function clearSessionCookie(req: Request, res: Response): void {
  const isHttps = isRequestHttps(req);
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    partitioned: isHttps,
    path: '/'
  });
}

function extractBearerToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || typeof auth !== 'string') return null;
  if (auth.startsWith('Bearer ')) {
    return auth.slice(7).trim() || null;
  }
  return null;
}

function getActiveSession(req: Request): { tokenHash: string; expiresAt: number; viaBearer: boolean } | null {
  const bearerToken = extractBearerToken(req);
  const cookies = parseCookies(req);
  const cookieVal = cookies[SESSION_COOKIE_NAME];
  const candidateToken = bearerToken || cookieVal;
  if (!candidateToken) return null;

  const rawToken = verifySessionSignature(candidateToken);
  if (!rawToken) return null;

  const tokenHash = hashToken(rawToken);
  const row = db
    .prepare('SELECT token_hash, expires_at FROM admin_sessions WHERE token_hash = ?')
    .get(tokenHash) as { token_hash: string; expires_at: number } | undefined;

  if (!row) return null;
  if (row.expires_at < Date.now()) {
    db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }
  return { tokenHash: row.token_hash, expiresAt: row.expires_at, viaBearer: Boolean(bearerToken) };
}

function verifyCsrfHeaders(req: Request): boolean {
  // Bearer token in Authorization header is immune to CSRF
  if (extractBearerToken(req)) {
    return true;
  }
  const xRequestedWith = req.headers['x-requested-with'];
  if (xRequestedWith !== 'XMLHttpRequest') {
    return false;
  }
  const origin = req.headers.origin;
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
      const hostHeader = String(req.headers.host || '').trim();

      if (forwardedHost) {
        if (originHost !== forwardedHost) return false;
      } else if (hostHeader && !/^((localhost|127\.0\.0\.1)(:\d+)?)$/i.test(hostHeader)) {
        if (originHost !== hostHeader) return false;
      }
    } catch {
      return false;
    }
  }
  return true;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const cookies = parseCookies(req);
  const hasToken = Boolean(extractBearerToken(req) || cookies[SESSION_COOKIE_NAME]);
  const session = getActiveSession(req);
  if (!session) {
    res.status(401).json({
      error: hasToken ? 'SESSION_EXPIRED' : 'UNAUTHORIZED',
      message: hasToken
        ? '로그인 세션이 만료되었습니다. 다시 로그인해 주세요.'
        : '관리자 로그인이 필요합니다.'
    });
    return;
  }

  if (!session.viaBearer && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    if (!verifyCsrfHeaders(req)) {
      res.status(403).json({
        error: 'FORBIDDEN',
        message: '허용되지 않은 요청 출처입니다.'
      });
      return;
    }
  }

  next();
}

// --- Simple Rate Limiter for Auth ---
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt < now) {
    loginAttempts.set(ip, { count: 0, resetAt: now + 15 * 60 * 1000 });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= 10) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { allowed: true, retryAfterSec: 0 };
}
function recordFailedAttempt(ip: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt < now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
  } else {
    entry.count += 1;
  }
}
function clearFailedAttempts(ip: string): void {
  loginAttempts.delete(ip);
}

// --- File Upload Validation & Magic Bytes ---
function detectMediaMagic(filePath: string, expectedType: 'image' | 'video', ext: string): boolean {
  const fd = fs.openSync(filePath, 'r');
  try {
    const buf = Buffer.alloc(16);
    const bytesRead = fs.readSync(fd, buf, 0, 16, 0);
    if (bytesRead < 8) return false;

    if (expectedType === 'image') {
      if (ext === '.jpg' || ext === '.jpeg') {
        return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
      }
      if (ext === '.png') {
        return buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
      }
      if (ext === '.gif') {
        const sig = buf.subarray(0, 6).toString('ascii');
        return sig === 'GIF87a' || sig === 'GIF89a';
      }
      if (ext === '.webp') {
        return buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
      }
      return false;
    }

    if (expectedType === 'video') {
      if (ext === '.webm') {
        return buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;
      }
      // MP4 / MOV / M4V ISO Base Media File Format
      const boxType = buf.subarray(4, 8).toString('ascii');
      return boxType === 'ftyp' || boxType === 'moov' || boxType === 'mdat' || boxType === 'wide' || boxType === 'free';
    }
    return false;
  } finally {
    fs.closeSync(fd);
  }
}

function classifyUploadCandidate(originalName: string, mimeType: string): {
  valid: boolean;
  mediaType?: 'image' | 'video';
  ext?: string;
  maxBytes?: number;
  error?: string;
} {
  const safeBase = path.basename(originalName || '');
  const ext = path.extname(safeBase).toLowerCase();

  if (ALLOWED_IMAGE_EXTS.includes(ext)) {
    if (mimeType && !ALLOWED_IMAGE_MIMES.includes(mimeType.toLowerCase())) {
      return { valid: false, error: `허용되지 않는 이미지 MIME 형식입니다: ${mimeType}` };
    }
    return { valid: true, mediaType: 'image', ext, maxBytes: IMAGE_LIMIT_INFO.bytes };
  }

  if (ALLOWED_VIDEO_EXTS.includes(ext)) {
    if (mimeType && !ALLOWED_VIDEO_MIMES.includes(mimeType.toLowerCase())) {
      return { valid: false, error: `허용되지 않는 영상 MIME 형식입니다: ${mimeType}` };
    }
    return { valid: true, mediaType: 'video', ext, maxBytes: VIDEO_LIMIT_INFO.bytes };
  }

  return {
    valid: false,
    error: `지원하지 않는 파일 형식입니다(${ext || '확장자 없음'}). 이미지(JPG, PNG, WEBP, GIF) 또는 영상(MP4, MOV, M4V, WEBM)만 업로드할 수 있습니다.`
  };
}

function sanitizeOriginalFilename(name: string): string {
  const base = path.basename(name || 'file').replace(/[\u0000-\u001F\u007F<>:"/\\|?*]/g, '_').trim();
  return base.slice(0, 180) || 'uploaded_file';
}

function replaceUrlReferencesInDb(oldUrl: string, newUrl: string): void {
  if (!oldUrl || !newUrl || oldUrl === newUrl) return;
  const now = new Date().toISOString();

  // Update hero & director
  const heroRow = db.prepare('SELECT value FROM site_config WHERE key = ?').get('hero') as { value: string } | undefined;
  if (heroRow) {
    const hero = JSON.parse(heroRow.value) as HeroConfig;
    let changed = false;
    if (hero.backgroundImageUrl === oldUrl) {
      hero.backgroundImageUrl = newUrl;
      changed = true;
    }
    if (hero.backgroundFallbackUrl === oldUrl) {
      hero.backgroundFallbackUrl = newUrl;
      changed = true;
    }
    if (changed) {
      db.prepare('UPDATE site_config SET value = ?, updated_at = ? WHERE key = ?').run(JSON.stringify(hero), now, 'hero');
    }
  }

  const directorRow = db.prepare('SELECT value FROM site_config WHERE key = ?').get('director') as { value: string } | undefined;
  if (directorRow) {
    const director = JSON.parse(directorRow.value) as DirectorInfo;
    if (director.profileImageUrl === oldUrl) {
      director.profileImageUrl = newUrl;
      db.prepare('UPDATE site_config SET value = ?, updated_at = ? WHERE key = ?').run(JSON.stringify(director), now, 'director');
    }
  }

  const projectRows = db.prepare('SELECT id, data FROM projects').all() as Array<{ id: string; data: string }>;
  const updateProj = db.prepare('UPDATE projects SET data = ?, updated_at = ? WHERE id = ?');
  for (const row of projectRows) {
    const proj = JSON.parse(row.data) as Project;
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
      const nextStills = proj.stillPhotos.map((u) => {
        if (u === oldUrl) {
          changed = true;
          return newUrl;
        }
        return u;
      });
      proj.stillPhotos = nextStills;
    }
    if (changed) {
      updateProj.run(JSON.stringify(proj), now, row.id);
    }
  }
}

async function compressVideoWithFfmpeg(inputPath: string, outputPath: string): Promise<void> {
  await execFileAsync(
    'ffmpeg',
    [
      '-y',
      '-i',
      inputPath,
      '-c:v',
      'libx264',
      '-preset',
      'fast',
      '-crf',
      '26',
      '-vf',
      'scale=min(1920\\,iw):-2',
      '-c:a',
      'aac',
      '-b:a',
      '128k',
      '-movflags',
      '+faststart',
      outputPath
    ],
    { timeout: 1000 * 60 * 5 }
  );
}

function listBuiltinMediaAssets(): MediaAsset[] {
  const assets: MediaAsset[] = [];
  const resolveBuiltinDir = (...segments: string[]): string => {
    const publicDir = path.resolve('public', ...segments);
    if (fs.existsSync(publicDir)) return publicDir;
    const distDir = path.resolve('dist', ...segments);
    if (fs.existsSync(distDir)) return distDir;
    return publicDir;
  };
  const scanDirs = [
    { dir: resolveBuiltinDir('images'), urlPrefix: '/images' },
    { dir: resolveBuiltinDir('assets', 'aistudio'), urlPrefix: '/assets/aistudio' }
  ];

  for (const { dir, urlPrefix } of scanDirs) {
    if (!fs.existsSync(dir)) continue;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const ext = path.extname(entry.name).toLowerCase();
      const isImg = ALLOWED_IMAGE_EXTS.includes(ext) || ext === '.jpeg';
      const isVid = ALLOWED_VIDEO_EXTS.includes(ext);
      if (!isImg && !isVid) continue;
      const fullPath = path.join(dir, entry.name);
      const stat = fs.statSync(fullPath);
      assets.push({
        id: `builtin:${urlPrefix}/${entry.name}`,
        filename: entry.name,
        originalName: entry.name,
        url: `${urlPrefix}/${entry.name}`,
        mimeType: isVid ? 'video/mp4' : `image/${ext.replace('.', '') === 'jpg' ? 'jpeg' : ext.replace('.', '')}`,
        mediaType: isVid ? 'video' : 'image',
        sizeBytes: stat.size,
        createdAt: stat.mtime.toISOString(),
        source: 'builtin'
      });
    }
  }
  return assets;
}

// --- Chunked Upload Sessions (In-Memory Map with Cleanup) ---
interface ChunkSession {
  uploadId: string;
  originalName: string;
  mimeType: string;
  mediaType: 'image' | 'video';
  ext: string;
  totalSize: number;
  receivedBytes: number;
  tempFilePath: string;
  replaceId?: string;
  compressVideo?: boolean;
  createdAt: number;
}
const activeChunkUploads = new Map<string, ChunkSession>();

setInterval(() => {
  const cutoff = Date.now() - 1000 * 60 * 60;
  for (const [id, sess] of activeChunkUploads.entries()) {
    if (sess.createdAt < cutoff) {
      activeChunkUploads.delete(id);
      try {
        if (fs.existsSync(sess.tempFilePath)) fs.unlinkSync(sess.tempFilePath);
      } catch {
        // ignore cleanup error
      }
    }
  }
}, 1000 * 60 * 15).unref();

const chunkMulter = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: CHUNK_SIZE_BYTES + 1024 * 1024 }
});

const singleUploadMulter = multer({
  dest: TMP_UPLOADS_DIR,
  limits: { fileSize: Math.min(IMAGE_LIMIT_INFO.bytes, IS_VERCEL ? 4 * 1024 * 1024 : 30 * 1024 * 1024) }
});

// --- Express App ---
const app = express();
app.set('trust proxy', 1);

app.use(express.json({ limit: '5mb' }));

// Security headers (preserve iframe embedding in AI Studio preview)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Serve uploaded media files safely
app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    dotfiles: 'deny',
    index: false,
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    }
  })
);

// Direct /admin path redirect for HashRouter convenience
app.get('/admin', (_req, res) => {
  res.redirect('/#/admin');
});

// --- Health Check ---
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// --- Public Portfolio Endpoint (strictly filters private projects & hidden menus) ---
app.get('/api/portfolio', (_req, res) => {
  try {
    const data = getAllPortfolioData(false);
    res.json(data);
  } catch (err) {
    console.error('Failed to read portfolio:', err);
    res.status(500).json({ error: 'INTERNAL_ERROR', message: '포트폴리오 데이터를 불러오지 못했습니다.' });
  }
});

// --- Authentication Endpoints ---
app.get('/api/auth/status', (req, res) => {
  const envConfigured = isEnvPasswordConfigured();
  const claimed = getClaimedAdminAuth();
  const setupRequired = !envConfigured && !claimed;
  const session = getActiveSession(req);

  res.json({
    authenticated: Boolean(session),
    setupRequired,
    envConfigured,
    expiresAt: session?.expiresAt
  });
});

app.post('/api/auth/setup', (req, res) => {
  if (!verifyCsrfHeaders(req)) {
    res.status(403).json({ error: 'FORBIDDEN', message: '허용되지 않은 요청 출처입니다.' });
    return;
  }
  const ip = req.ip || 'unknown';
  const rate = checkRateLimit(ip);
  if (!rate.allowed) {
    res.status(429).json({
      error: 'RATE_LIMITED',
      message: `요청이 너무 많습니다. ${rate.retryAfterSec}초 후 다시 시도해 주세요.`
    });
    return;
  }

  if (isEnvPasswordConfigured()) {
    res.status(403).json({
      error: 'ENV_OVERRIDE',
      message: '환경 변수 ADMIN_PASSWORD가 이미 설정되어 있습니다. 해당 비밀번호로 로그인해 주세요.'
    });
    return;
  }

  const existing = getClaimedAdminAuth();
  if (existing) {
    res.status(409).json({
      error: 'ALREADY_CLAIMED',
      message: '관리자 비밀번호가 이미 설정되어 있습니다. 로그인 화면에서 입력해 주세요.'
    });
    return;
  }

  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (password.length < 4) {
    res.status(400).json({
      error: 'WEAK_PASSWORD',
      message: '관리자 비밀번호는 최소 4자 이상으로 설정해 주세요.'
    });
    return;
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  const now = new Date().toISOString();

  db.prepare('INSERT INTO admin_auth (id, password_hash, password_salt, updated_at) VALUES (1, ?, ?, ?)').run(
    hash,
    salt,
    now
  );

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expiresAt = Date.now() + SESSION_TTL_MS;
  db.prepare('INSERT INTO admin_sessions (token_hash, expires_at, created_at) VALUES (?, ?, ?)').run(
    tokenHash,
    expiresAt,
    Date.now()
  );

  clearFailedAttempts(ip);
  const signedToken = signSessionToken(rawToken);
  setSessionCookie(req, res, signedToken);
  res.json({ authenticated: true, expiresAt, token: signedToken });
});

app.post('/api/auth/login', (req, res) => {
  if (!verifyCsrfHeaders(req)) {
    res.status(403).json({ error: 'FORBIDDEN', message: '허용되지 않은 요청 출처입니다.' });
    return;
  }

  const ip = req.ip || 'unknown';
  const rate = checkRateLimit(ip);
  if (!rate.allowed) {
    res.status(429).json({
      error: 'RATE_LIMITED',
      message: `로그인 시도 횟수를 초과했습니다. ${rate.retryAfterSec}초 후 다시 시도해 주세요.`
    });
    return;
  }

  const envConfigured = isEnvPasswordConfigured();
  const claimed = getClaimedAdminAuth();
  if (!envConfigured && !claimed) {
    res.status(403).json({
      error: 'SETUP_REQUIRED',
      message: '초기 관리자 비밀번호가 아직 설정되지 않았습니다. 먼저 비밀번호를 설정해 주세요.'
    });
    return;
  }

  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!verifyAdminPassword(password)) {
    recordFailedAttempt(ip);
    res.status(401).json({
      error: 'INVALID_CREDENTIALS',
      message: '비밀번호가 올바르지 않습니다. 다시 확인해 주세요.'
    });
    return;
  }

  clearFailedAttempts(ip);
  // Clean up expired sessions
  db.prepare('DELETE FROM admin_sessions WHERE expires_at < ?').run(Date.now());

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expiresAt = Date.now() + SESSION_TTL_MS;
  db.prepare('INSERT INTO admin_sessions (token_hash, expires_at, created_at) VALUES (?, ?, ?)').run(
    tokenHash,
    expiresAt,
    Date.now()
  );

  const signedToken = signSessionToken(rawToken);
  setSessionCookie(req, res, signedToken);
  res.json({ authenticated: true, expiresAt, token: signedToken });
});

app.post('/api/auth/logout', (req, res) => {
  if (!verifyCsrfHeaders(req)) {
    res.status(403).json({ error: 'FORBIDDEN', message: '허용되지 않은 요청 출처입니다.' });
    return;
  }
  const session = getActiveSession(req);
  if (session) {
    db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(session.tokenHash);
  }
  clearSessionCookie(req, res);
  res.json({ authenticated: false });
});

app.post('/api/admin/change-password', requireAdmin, (req, res) => {
  if (isEnvPasswordConfigured()) {
    res.status(400).json({
      error: 'ENV_OVERRIDE',
      message: '현재 환경 변수(ADMIN_PASSWORD)로 비밀번호가 관리되고 있습니다. 비밀번호를 바꾸려면 실행 환경의 ADMIN_PASSWORD 값을 수정해 주세요.'
    });
    return;
  }

  const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

  if (!verifyAdminPassword(currentPassword)) {
    res.status(401).json({ error: 'INVALID_CREDENTIALS', message: '현재 비밀번호가 일치하지 않습니다.' });
    return;
  }
  if (newPassword.length < 4) {
    res.status(400).json({ error: 'WEAK_PASSWORD', message: '새 비밀번호는 최소 4자 이상이어야 합니다.' });
    return;
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(newPassword, salt, 64).toString('hex');
  const now = new Date().toISOString();
  db.prepare('INSERT OR REPLACE INTO admin_auth (id, password_hash, password_salt, updated_at) VALUES (1, ?, ?, ?)').run(
    hash,
    salt,
    now
  );

  res.json({ ok: true, message: '관리자 비밀번호가 변경되었습니다.' });
});

// --- Admin Portfolio Management ---
app.get('/api/admin/portfolio', requireAdmin, (_req, res) => {
  try {
    const data = getAllPortfolioData(true);
    res.json(data);
  } catch (err) {
    console.error('Failed to read admin portfolio:', err);
    res.status(500).json({ error: 'INTERNAL_ERROR', message: '관리자 데이터를 불러오는 중 오류가 발생했습니다.' });
  }
});

app.put('/api/admin/portfolio', requireAdmin, (req, res) => {
  try {
    const body = req.body as Partial<PortfolioData>;
    const now = new Date().toISOString();
    const upsert = db.prepare('INSERT OR REPLACE INTO site_config (key, value, updated_at) VALUES (?, ?, ?)');

    if (body.director) {
      const sanitizedDirector: DirectorInfo = {
        ...body.director,
        instagram: sanitizeUrl(body.director.instagram),
        youtube: sanitizeUrl(body.director.youtube),
        adPortfolio: sanitizeUrl(body.director.adPortfolio),
        profileImageUrl: sanitizeUrl(body.director.profileImageUrl)
      };
      upsert.run('director', JSON.stringify(sanitizedDirector), now);
    }

    if (body.hero) {
      const sanitizedHero: HeroConfig = {
        ...body.hero,
        backgroundImageUrl: sanitizeUrl(body.hero.backgroundImageUrl),
        backgroundFallbackUrl: sanitizeUrl(body.hero.backgroundFallbackUrl),
        primaryButtonLink: sanitizeUrl(body.hero.primaryButtonLink) || '/directing',
        secondaryButtonLink: sanitizeUrl(body.hero.secondaryButtonLink) || '/commercial'
      };
      upsert.run('hero', JSON.stringify(sanitizedHero), now);
    }

    if (body.homeSections) {
      const sanitizedHome: HomeSectionsConfig = {
        ...body.homeSections,
        selectedWorksButtonLink: sanitizeUrl(body.homeSections.selectedWorksButtonLink) || '/directing'
      };
      upsert.run('homeSections', JSON.stringify(sanitizedHome), now);
    }

    if (body.footer) {
      const sanitizedFooter: FooterConfig = {
        ...body.footer,
        archiveLinkPath: sanitizeUrl(body.footer.archiveLinkPath) || '/directing'
      };
      upsert.run('footer', JSON.stringify(sanitizedFooter), now);
    }

    if (body.siteSettings) {
      upsert.run('siteSettings', JSON.stringify(body.siteSettings), now);
    }

    if (Array.isArray(body.navItems)) {
      const sanitizedNav = body.navItems.map((item, idx) => ({
        ...item,
        path: sanitizeUrl(item.path) || '/',
        order: typeof item.order === 'number' ? item.order : idx,
        visible: item.visible !== false
      }));
      upsert.run('navItems', JSON.stringify(sanitizedNav), now);
    }

    const updated = getAllPortfolioData(true);
    res.json(updated);
  } catch (err) {
    console.error('Failed to update site config:', err);
    res.status(500).json({ error: 'SAVE_FAILED', message: '설정을 저장하는 중 오류가 발생했습니다.' });
  }
});

app.post('/api/admin/projects', requireAdmin, (req, res) => {
  try {
    const incoming = req.body as Partial<Project>;
    if (!incoming.title || !incoming.category) {
      res.status(400).json({ error: 'VALIDATION_ERROR', message: '작품 제목과 카테고리는 필수 항목입니다.' });
      return;
    }

    const maxOrderRow = db.prepare('SELECT COALESCE(MAX(sort_order), -1) AS maxOrder FROM projects').get() as {
      maxOrder: number;
    };
    const sortOrder = typeof incoming.sortOrder === 'number' ? incoming.sortOrder : maxOrderRow.maxOrder + 1;
    const id = incoming.id && typeof incoming.id === 'string' && /^[a-zA-Z0-9_-]{2,40}$/.test(incoming.id)
      ? incoming.id
      : `proj_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;

    const isPublic = incoming.isPublic !== false;
    const isFeaturedOnHome = Boolean(incoming.isFeaturedOnHome);

    const project: Project = sanitizeProjectUrls({
      id,
      category: incoming.category,
      title: String(incoming.title).trim(),
      titleEn: incoming.titleEn ? String(incoming.titleEn).trim() : undefined,
      year: String(incoming.year || new Date().getFullYear()).trim(),
      role: String(incoming.role || 'Director').trim(),
      description: incoming.description,
      posterUrl: incoming.posterUrl,
      awardsList: incoming.awardsList,
      isAI: Boolean(incoming.isAI),
      isFeature: Boolean(incoming.isFeature),
      link: incoming.link,
      synopsis: incoming.synopsis,
      stillPhotos: incoming.stillPhotos,
      genre: incoming.genre,
      runtime: incoming.runtime,
      aspectRatio: incoming.aspectRatio,
      videoUrl: incoming.videoUrl,
      videoPosterUrl: incoming.videoPosterUrl,
      credits: incoming.credits,
      isPublic,
      sortOrder,
      isFeaturedOnHome
    });

    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO projects (id, category, sort_order, is_public, is_featured_on_home, data, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      project.id,
      project.category,
      sortOrder,
      isPublic ? 1 : 0,
      isFeaturedOnHome ? 1 : 0,
      JSON.stringify(project),
      now
    );

    res.status(201).json({ project, portfolio: getAllPortfolioData(true) });
  } catch (err) {
    console.error('Failed to create project:', err);
    res.status(500).json({ error: 'CREATE_FAILED', message: '작품 추가 중 오류가 발생했습니다.' });
  }
});

app.put('/api/admin/projects/:id', requireAdmin, (req, res) => {
  try {
    const id = String(req.params.id || '');
    const existing = db.prepare('SELECT id, sort_order FROM projects WHERE id = ?').get(id) as
      | { id: string; sort_order: number }
      | undefined;

    if (!existing) {
      res.status(404).json({ error: 'NOT_FOUND', message: '수정할 작품을 찾을 수 없습니다.' });
      return;
    }

    const incoming = req.body as Partial<Project>;
    if (!incoming.title || !incoming.category) {
      res.status(400).json({ error: 'VALIDATION_ERROR', message: '작품 제목과 카테고리는 필수 항목입니다.' });
      return;
    }

    const sortOrder = typeof incoming.sortOrder === 'number' ? incoming.sortOrder : existing.sort_order;
    const isPublic = incoming.isPublic !== false;
    const isFeaturedOnHome = Boolean(incoming.isFeaturedOnHome);

    const project: Project = sanitizeProjectUrls({
      ...(incoming as Project),
      id,
      isPublic,
      sortOrder,
      isFeaturedOnHome
    });

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE projects
       SET category = ?, sort_order = ?, is_public = ?, is_featured_on_home = ?, data = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      project.category,
      sortOrder,
      isPublic ? 1 : 0,
      isFeaturedOnHome ? 1 : 0,
      JSON.stringify(project),
      now,
      id
    );

    res.json({ project, portfolio: getAllPortfolioData(true) });
  } catch (err) {
    console.error('Failed to update project:', err);
    res.status(500).json({ error: 'UPDATE_FAILED', message: '작품 수정 중 오류가 발생했습니다.' });
  }
});

app.delete('/api/admin/projects/:id', requireAdmin, (req, res) => {
  try {
    const id = String(req.params.id || '');
    const result = db.prepare('DELETE FROM projects WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'NOT_FOUND', message: '삭제할 작품을 찾을 수 없습니다.' });
      return;
    }
    res.json({ ok: true, portfolio: getAllPortfolioData(true) });
  } catch (err) {
    console.error('Failed to delete project:', err);
    res.status(500).json({ error: 'DELETE_FAILED', message: '작품 삭제 중 오류가 발생했습니다.' });
  }
});

app.put('/api/admin/projects-reorder', requireAdmin, (req, res) => {
  try {
    const orderedIds = req.body?.orderedIds;
    if (!Array.isArray(orderedIds)) {
      res.status(400).json({ error: 'VALIDATION_ERROR', message: '정렬 순서 목록이 올바르지 않습니다.' });
      return;
    }
    const now = new Date().toISOString();
    const stmt = db.prepare('UPDATE projects SET sort_order = ?, updated_at = ? WHERE id = ?');
    orderedIds.forEach((id: unknown, idx: number) => {
      if (typeof id === 'string') {
        stmt.run(idx, now, id);
      }
    });
    res.json({ ok: true, portfolio: getAllPortfolioData(true) });
  } catch (err) {
    console.error('Failed to reorder projects:', err);
    res.status(500).json({ error: 'REORDER_FAILED', message: '작품 순서 저장에 실패했습니다.' });
  }
});

// --- Media Limits & Listing ---
app.get('/api/admin/media/limits', requireAdmin, (_req, res) => {
  let availableDiskBytes: number | null = null;
  try {
    const stat = fs.statfsSync(UPLOADS_DIR);
    availableDiskBytes = stat.bavail * stat.bsize;
  } catch {
    availableDiskBytes = null;
  }

  const limits: UploadLimits = {
    imageMaxBytes: IMAGE_LIMIT_INFO.bytes,
    videoMaxBytes: VIDEO_LIMIT_INFO.bytes,
    imageMaxConfigured: IMAGE_LIMIT_INFO.configured,
    videoMaxConfigured: VIDEO_LIMIT_INFO.configured,
    chunkSizeBytes: CHUNK_SIZE_BYTES,
    allowedImageMimeTypes: ALLOWED_IMAGE_MIMES,
    allowedVideoMimeTypes: ALLOWED_VIDEO_MIMES,
    allowedImageExtensions: ALLOWED_IMAGE_EXTS,
    allowedVideoExtensions: ALLOWED_VIDEO_EXTS,
    availableDiskBytes,
    ffmpegAvailable,
    storageNotice: IS_VERCEL
      ? '현재 Vercel 서버리스 환경(/tmp 임시 저장소)에서 실행 중입니다. 요청 크기 제한(4.5MB)을 회피하기 위해 2MB 단위로 분할 업로드되지만, 서버리스 특성상 재배포 또는 콜드 스타트 시 /tmp 파일과 DB 변경 사항이 초기화될 수 있으므로 대용량 영상이나 영구 보관 미디어는 YouTube/Vimeo 또는 외부 스토리지 URL 연결을 권장합니다.'
      : '현재 서버의 uploads 폴더에 저장되며, 단일 HTTP 요청 프록시 제한(32MB)을 넘지 않도록 4MB 단위로 분할 업로드됩니다. 단, 컨테이너 재배포 시 로컬 파일이 초기화될 수 있는 환경에서는 대용량 영상은 YouTube/Vimeo 또는 외부 스토리지 링크 사용을 권장합니다.'
  };
  res.json(limits);
});

app.get('/api/admin/media', requireAdmin, (_req, res) => {
  try {
    const rows = db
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

    const uploaded: MediaAsset[] = rows.map((r) => ({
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

    const builtin = listBuiltinMediaAssets();
    res.json({ assets: [...uploaded, ...builtin] });
  } catch (err) {
    console.error('Failed to list media assets:', err);
    res.status(500).json({ error: 'MEDIA_LIST_FAILED', message: '미디어 목록을 불러오지 못했습니다.' });
  }
});

// --- Chunked Media Upload Flow ---
app.post('/api/admin/media/upload-init', requireAdmin, (req, res) => {
  const originalName = typeof req.body?.filename === 'string' ? req.body.filename : '';
  const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType : '';
  const totalSize = Number(req.body?.sizeBytes);
  const replaceId = typeof req.body?.replaceId === 'string' ? req.body.replaceId : undefined;
  const compressVideo = Boolean(req.body?.compressVideo);

  if (!originalName || !Number.isFinite(totalSize) || totalSize <= 0) {
    res.status(400).json({ error: 'INVALID_FILE', message: '올바른 파일 정보가 전달되지 않았습니다.' });
    return;
  }

  const check = classifyUploadCandidate(originalName, mimeType);
  if (!check.valid || !check.mediaType || !check.ext || !check.maxBytes) {
    res.status(400).json({ error: 'UNSUPPORTED_TYPE', message: check.error || '지원하지 않는 파일 형식입니다.' });
    return;
  }

  if (totalSize > check.maxBytes) {
    const maxMb = Math.round(check.maxBytes / (1024 * 1024));
    res.status(413).json({
      error: 'FILE_TOO_LARGE',
      message: `파일 크기가 서버 허용 최대 용량(${maxMb}MB)을 초과했습니다.`
    });
    return;
  }

  try {
    const stat = fs.statfsSync(UPLOADS_DIR);
    const available = stat.bavail * stat.bsize;
    if (totalSize + 10 * 1024 * 1024 > available) {
      res.status(507).json({
        error: 'INSUFFICIENT_STORAGE',
        message: '서버 디스크 여유 공간이 부족하여 업로드할 수 없습니다.'
      });
      return;
    }
  } catch {
    // ignore statfs failure
  }

  const uploadId = crypto.randomUUID();
  const tempFilePath = path.resolve(TMP_UPLOADS_DIR, `${uploadId}${check.ext}.part`);
  if (!tempFilePath.startsWith(TMP_UPLOADS_DIR + path.sep)) {
    res.status(400).json({ error: 'INVALID_PATH', message: '잘못된 임시 경로입니다.' });
    return;
  }

  fs.writeFileSync(tempFilePath, Buffer.alloc(0));

  activeChunkUploads.set(uploadId, {
    uploadId,
    originalName: sanitizeOriginalFilename(originalName),
    mimeType: mimeType || (check.mediaType === 'video' ? 'video/mp4' : 'image/jpeg'),
    mediaType: check.mediaType,
    ext: check.ext,
    totalSize,
    receivedBytes: 0,
    tempFilePath,
    replaceId,
    compressVideo,
    createdAt: Date.now()
  });

  res.json({ uploadId, chunkSizeBytes: CHUNK_SIZE_BYTES });
});

app.post('/api/admin/media/upload-chunk', requireAdmin, chunkMulter.single('chunk'), (req, res) => {
  const uploadId = typeof req.body?.uploadId === 'string' ? req.body.uploadId : '';
  const sess = activeChunkUploads.get(uploadId);
  if (!sess) {
    res.status(404).json({ error: 'UPLOAD_SESSION_NOT_FOUND', message: '업로드 세션이 만료되었거나 존재하지 않습니다.' });
    return;
  }
  if (!req.file || !req.file.buffer) {
    res.status(400).json({ error: 'MISSING_CHUNK', message: '전송된 파일 조각이 없습니다.' });
    return;
  }

  const nextBytes = sess.receivedBytes + req.file.buffer.length;
  if (nextBytes > sess.totalSize + 1024) {
    activeChunkUploads.delete(uploadId);
    try {
      if (fs.existsSync(sess.tempFilePath)) fs.unlinkSync(sess.tempFilePath);
    } catch {
      // ignore
    }
    res.status(400).json({ error: 'SIZE_MISMATCH', message: '전송된 파일 크기가 선언된 크기를 초과했습니다.' });
    return;
  }

  fs.appendFileSync(sess.tempFilePath, req.file.buffer);
  sess.receivedBytes = nextBytes;
  res.json({ receivedBytes: sess.receivedBytes, totalSize: sess.totalSize });
});

app.post('/api/admin/media/upload-complete', requireAdmin, async (req, res) => {
  const uploadId = typeof req.body?.uploadId === 'string' ? req.body.uploadId : '';
  const sess = activeChunkUploads.get(uploadId);
  if (!sess) {
    res.status(404).json({ error: 'UPLOAD_SESSION_NOT_FOUND', message: '업로드 세션이 만료되었거나 존재하지 않습니다.' });
    return;
  }
  activeChunkUploads.delete(uploadId);

  try {
    if (!fs.existsSync(sess.tempFilePath)) {
      res.status(400).json({ error: 'TEMP_MISSING', message: '업로드된 임시 파일을 찾을 수 없습니다.' });
      return;
    }

    const actualSize = fs.statSync(sess.tempFilePath).size;
    if (actualSize === 0 || actualSize !== sess.totalSize) {
      fs.unlinkSync(sess.tempFilePath);
      res.status(400).json({
        error: 'INCOMPLETE_UPLOAD',
        message: '파일 전송이 완료되지 않았습니다. 다시 업로드해 주세요.'
      });
      return;
    }

    // Magic bytes signature check
    const magicOk = detectMediaMagic(sess.tempFilePath, sess.mediaType, sess.ext);
    if (!magicOk) {
      fs.unlinkSync(sess.tempFilePath);
      res.status(400).json({
        error: 'INVALID_FILE_SIGNATURE',
        message: '파일 내용이 확장자와 일치하지 않거나 손상되었습니다. 정상적인 이미지/영상 파일만 업로드할 수 있습니다.'
      });
      return;
    }

    let finalExt = sess.ext;
    let finalMime = sess.mimeType;
    let compressed = false;

    const finalId = crypto.randomUUID();
    let finalFilename = `media_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${finalExt}`;
    let finalPath = path.resolve(UPLOADS_DIR, finalFilename);

    if (!finalPath.startsWith(UPLOADS_DIR + path.sep)) {
      fs.unlinkSync(sess.tempFilePath);
      res.status(400).json({ error: 'INVALID_PATH', message: '잘못된 저장 경로입니다.' });
      return;
    }

    if (sess.mediaType === 'video' && sess.compressVideo && ffmpegAvailable) {
      finalExt = '.mp4';
      finalMime = 'video/mp4';
      finalFilename = `media_${Date.now()}_${crypto.randomBytes(6).toString('hex')}.mp4`;
      finalPath = path.resolve(UPLOADS_DIR, finalFilename);
      try {
        await compressVideoWithFfmpeg(sess.tempFilePath, finalPath);
        fs.unlinkSync(sess.tempFilePath);
        compressed = true;
      } catch (ffErr) {
        console.error('FFmpeg compression failed, storing original video:', ffErr);
        fs.renameSync(sess.tempFilePath, finalPath);
      }
    } else {
      fs.renameSync(sess.tempFilePath, finalPath);
    }

    const finalStat = fs.statSync(finalPath);
    const newUrl = `/uploads/${finalFilename}`;
    const now = new Date().toISOString();

    if (sess.replaceId) {
      if (sess.replaceId.startsWith('builtin:')) {
        const oldUrl = sess.replaceId.slice('builtin:'.length);
        db.prepare(
          `INSERT INTO media_assets (id, filename, original_name, url, mime_type, media_type, size_bytes, compressed, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          finalId,
          finalFilename,
          sess.originalName,
          newUrl,
          finalMime,
          sess.mediaType,
          finalStat.size,
          compressed ? 1 : 0,
          now
        );
        replaceUrlReferencesInDb(oldUrl, newUrl);
        res.status(201).json({
          asset: {
            id: finalId,
            filename: finalFilename,
            originalName: sess.originalName,
            url: newUrl,
            mimeType: finalMime,
            mediaType: sess.mediaType,
            sizeBytes: finalStat.size,
            compressed,
            createdAt: now,
            source: 'upload'
          },
          replacedUrl: oldUrl,
          portfolio: getAllPortfolioData(true)
        });
        return;
      }

      const oldAsset = db
        .prepare('SELECT id, filename, url FROM media_assets WHERE id = ?')
        .get(sess.replaceId) as { id: string; filename: string; url: string } | undefined;

      if (oldAsset) {
        const oldPath = path.resolve(UPLOADS_DIR, path.basename(oldAsset.filename));
        if (oldPath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
        db.prepare(
          `UPDATE media_assets
           SET filename = ?, original_name = ?, url = ?, mime_type = ?, media_type = ?, size_bytes = ?, compressed = ?, created_at = ?
           WHERE id = ?`
        ).run(
          finalFilename,
          sess.originalName,
          newUrl,
          finalMime,
          sess.mediaType,
          finalStat.size,
          compressed ? 1 : 0,
          now,
          oldAsset.id
        );
        replaceUrlReferencesInDb(oldAsset.url, newUrl);
        res.json({
          asset: {
            id: oldAsset.id,
            filename: finalFilename,
            originalName: sess.originalName,
            url: newUrl,
            mimeType: finalMime,
            mediaType: sess.mediaType,
            sizeBytes: finalStat.size,
            compressed,
            createdAt: now,
            source: 'upload'
          },
          replacedUrl: oldAsset.url,
          portfolio: getAllPortfolioData(true)
        });
        return;
      }
    }

    db.prepare(
      `INSERT INTO media_assets (id, filename, original_name, url, mime_type, media_type, size_bytes, compressed, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      finalId,
      finalFilename,
      sess.originalName,
      newUrl,
      finalMime,
      sess.mediaType,
      finalStat.size,
      compressed ? 1 : 0,
      now
    );

    res.status(201).json({
      asset: {
        id: finalId,
        filename: finalFilename,
        originalName: sess.originalName,
        url: newUrl,
        mimeType: finalMime,
        mediaType: sess.mediaType,
        sizeBytes: finalStat.size,
        compressed,
        createdAt: now,
        source: 'upload'
      }
    });
  } catch (err) {
    console.error('Upload complete error:', err);
    try {
      if (fs.existsSync(sess.tempFilePath)) fs.unlinkSync(sess.tempFilePath);
    } catch {
      // ignore
    }
    res.status(500).json({ error: 'UPLOAD_FAILED', message: '파일 저장 중 오류가 발생했습니다.' });
  }
});

// Single-request upload route (for small files/direct API usage)
app.post('/api/admin/media/upload', requireAdmin, singleUploadMulter.single('file'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'NO_FILE', message: '업로드할 파일이 없습니다.' });
    return;
  }

  const tmpPath = req.file.path;
  try {
    const check = classifyUploadCandidate(req.file.originalname, req.file.mimetype);
    if (!check.valid || !check.mediaType || !check.ext || !check.maxBytes) {
      fs.unlinkSync(tmpPath);
      res.status(400).json({ error: 'UNSUPPORTED_TYPE', message: check.error || '지원하지 않는 파일 형식입니다.' });
      return;
    }

    if (req.file.size > check.maxBytes) {
      fs.unlinkSync(tmpPath);
      const maxMb = Math.round(check.maxBytes / (1024 * 1024));
      res.status(413).json({
        error: 'FILE_TOO_LARGE',
        message: `파일 크기가 서버 허용 최대 용량(${maxMb}MB)을 초과했습니다.`
      });
      return;
    }

    if (!detectMediaMagic(tmpPath, check.mediaType, check.ext)) {
      fs.unlinkSync(tmpPath);
      res.status(400).json({
        error: 'INVALID_FILE_SIGNATURE',
        message: '파일 내용이 확장자와 일치하지 않습니다.'
      });
      return;
    }

    const id = crypto.randomUUID();
    const filename = `media_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${check.ext}`;
    const destPath = path.resolve(UPLOADS_DIR, filename);
    if (!destPath.startsWith(UPLOADS_DIR + path.sep)) {
      fs.unlinkSync(tmpPath);
      res.status(400).json({ error: 'INVALID_PATH', message: '잘못된 저장 경로입니다.' });
      return;
    }

    fs.renameSync(tmpPath, destPath);
    const url = `/uploads/${filename}`;
    const safeName = sanitizeOriginalFilename(req.file.originalname);
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO media_assets (id, filename, original_name, url, mime_type, media_type, size_bytes, compressed, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`
    ).run(id, filename, safeName, url, req.file.mimetype, check.mediaType, req.file.size, now);

    res.status(201).json({
      asset: {
        id,
        filename,
        originalName: safeName,
        url,
        mimeType: req.file.mimetype,
        mediaType: check.mediaType,
        sizeBytes: req.file.size,
        compressed: false,
        createdAt: now,
        source: 'upload'
      }
    });
  } catch (err) {
    if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    console.error('Direct upload error:', err);
    res.status(500).json({ error: 'UPLOAD_FAILED', message: '파일 업로드에 실패했습니다.' });
  }
});

app.post('/api/admin/media/:id/compress', requireAdmin, async (req, res) => {
  if (!ffmpegAvailable) {
    res.status(400).json({ error: 'FFMPEG_UNAVAILABLE', message: '서버에 영상 압축 도구(ffmpeg)가 설치되어 있지 않습니다.' });
    return;
  }
  const id = String(req.params.id || '');
  const asset = db
    .prepare('SELECT id, filename, original_name, url, media_type FROM media_assets WHERE id = ?')
    .get(id) as
    | { id: string; filename: string; original_name: string; url: string; media_type: string }
    | undefined;

  if (!asset || asset.media_type !== 'video') {
    res.status(404).json({ error: 'NOT_FOUND', message: '압축할 업로드 영상 파일을 찾을 수 없습니다.' });
    return;
  }

  const inputPath = path.resolve(UPLOADS_DIR, path.basename(asset.filename));
  if (!inputPath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(inputPath)) {
    res.status(404).json({ error: 'FILE_MISSING', message: '원본 영상 파일이 존재하지 않습니다.' });
    return;
  }

  const newFilename = `media_${Date.now()}_${crypto.randomBytes(6).toString('hex')}.mp4`;
  const outputPath = path.resolve(UPLOADS_DIR, newFilename);
  if (!outputPath.startsWith(UPLOADS_DIR + path.sep)) {
    res.status(400).json({ error: 'INVALID_PATH', message: '잘못된 저장 경로입니다.' });
    return;
  }

  try {
    await compressVideoWithFfmpeg(inputPath, outputPath);
    const stat = fs.statSync(outputPath);
    const newUrl = `/uploads/${newFilename}`;
    const now = new Date().toISOString();

    fs.unlinkSync(inputPath);
    db.prepare(
      'UPDATE media_assets SET filename = ?, url = ?, mime_type = ?, size_bytes = ?, compressed = 1, created_at = ? WHERE id = ?'
    ).run(newFilename, newUrl, 'video/mp4', stat.size, now, asset.id);

    replaceUrlReferencesInDb(asset.url, newUrl);
    res.json({
      ok: true,
      newUrl,
      sizeBytes: stat.size,
      portfolio: getAllPortfolioData(true)
    });
  } catch (err) {
    if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
    console.error('Compression failed:', err);
    res.status(500).json({ error: 'COMPRESS_FAILED', message: '영상 압축 처리에 실패했습니다.' });
  }
});

app.delete('/api/admin/media/:id', requireAdmin, (req, res) => {
  try {
    const id = String(req.params.id || '');
    if (id.startsWith('builtin:')) {
      res.status(400).json({
        error: 'BUILTIN_READONLY',
        message: '기본 제공 에셋은 삭제할 수 없습니다. 필요 시 새 파일로 교체해 주세요.'
      });
      return;
    }

    const row = db.prepare('SELECT id, filename FROM media_assets WHERE id = ?').get(id) as
      | { id: string; filename: string }
      | undefined;

    if (!row) {
      res.status(404).json({ error: 'NOT_FOUND', message: '삭제할 미디어를 찾을 수 없습니다.' });
      return;
    }

    const filePath = path.resolve(UPLOADS_DIR, path.basename(row.filename));
    if (filePath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    db.prepare('DELETE FROM media_assets WHERE id = ?').run(id);
    res.json({ ok: true });
  } catch (err) {
    console.error('Failed to delete media:', err);
    res.status(500).json({ error: 'DELETE_FAILED', message: '미디어 삭제 중 오류가 발생했습니다.' });
  }
});

// Multer & Express error handler
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  void _next;
  if (err && typeof err === 'object' && 'code' in err) {
    const code = (err as { code?: string }).code;
    if (code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({
        error: 'FILE_TOO_LARGE',
        message: '단일 요청 허용 용량을 초과했습니다. 대용량 파일은 분할 업로드를 사용해 주세요.'
      });
      return;
    }
  }
  console.error('Server error:', err);
  res.status(500).json({ error: 'INTERNAL_ERROR', message: '서버 요청 처리 중 오류가 발생했습니다.' });
});

// --- Frontend Dev Middleware or Static Production Build ---
if (!IS_VERCEL) {
  if (!IS_PRODUCTION) {
    const vitePkg = 'vite';
    const { createServer: createViteServer } = await import(vitePkg);
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve('dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT} (${IS_PRODUCTION ? 'production' : 'development'})`);
  });
}

export default app;
