import express from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createPortfolioStore } from './storage.mjs';

const execFileAsync = promisify(execFile);

export const PORT = Number(process.env.PORT) || 3000;
export const IS_VERCEL = process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);
export const IS_PRODUCTION =
  IS_VERCEL ||
  process.env.NODE_ENV === 'production' ||
  (process.env.npm_lifecycle_event === 'start' && fs.existsSync(path.resolve('dist', 'index.html')));

const BASE_WRITABLE_DIR = IS_VERCEL ? '/tmp' : process.cwd();
const DATA_DIR = path.join(BASE_WRITABLE_DIR, 'data');
const UPLOADS_DIR = path.join(BASE_WRITABLE_DIR, 'uploads');
const TMP_UPLOADS_DIR = path.join(UPLOADS_DIR, '.tmp');

try {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  fs.mkdirSync(TMP_UPLOADS_DIR, { recursive: true });
} catch {
  // Ignore directory creation errors if running in restricted filesystem
}

const SESSION_COOKIE_NAME = 'geon_admin_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12시간

const DEFAULT_IMAGE_MB = 20;
const DEFAULT_VIDEO_MB = 500;
const CHUNK_SIZE_BYTES = IS_VERCEL ? 2 * 1024 * 1024 : 4 * 1024 * 1024;

const parseMbEnv = (raw, fallbackMb) => {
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
if (!IS_VERCEL) {
  execFile('ffmpeg', ['-version'], { timeout: 3000 }, (err) => {
    ffmpegAvailable = !err;
  });
}

// --- Storage Initialization (Redis/KV if configured, else SQLite or JSON fallback) ---
export const store = createPortfolioStore(DATA_DIR, { isVercel: IS_VERCEL });

let cachedSessionSecret = process.env.SESSION_SECRET || '';
let pendingSecretPromise = null;
async function getSessionSecret() {
  if (cachedSessionSecret) return cachedSessionSecret;
  if (!pendingSecretPromise) {
    pendingSecretPromise = store
      .getOrCreateSessionSecret()
      .then((secret) => {
        cachedSessionSecret = secret || crypto.randomBytes(32).toString('hex');
        return cachedSessionSecret;
      })
      .catch(() => {
        cachedSessionSecret = crypto.randomBytes(32).toString('hex');
        return cachedSessionSecret;
      })
      .finally(() => {
        pendingSecretPromise = null;
      });
  }
  return pendingSecretPromise;
}

const VERCEL_BLOB_TOKEN = process.env.BLOB_READ_WRITE_TOKEN || '';

async function uploadFileToVercelBlob(filePath, filename, mimeType) {
  if (!VERCEL_BLOB_TOKEN) return null;
  const pathname = `portfolio/${filename}`;
  const buffer = fs.readFileSync(filePath);
  const res = await fetch(`https://blob.vercel-storage.com/${encodeURIComponent(pathname)}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${VERCEL_BLOB_TOKEN}`,
      'x-api-version': '7',
      'x-content-type': mimeType || 'application/octet-stream',
      'x-add-random-suffix': '0'
    },
    body: buffer
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Vercel Blob upload failed (${res.status}): ${errText}`);
  }
  const payload = await res.json();
  return payload?.url || null;
}

async function deleteFileFromVercelBlob(url) {
  if (!VERCEL_BLOB_TOKEN || !url || !url.includes('.blob.vercel-storage.com')) return;
  try {
    await fetch('https://blob.vercel-storage.com/delete', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${VERCEL_BLOB_TOKEN}`,
        'x-api-version': '7',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ urls: [url] })
    });
  } catch (err) {
    console.warn('Vercel Blob delete error:', err instanceof Error ? err.message : err);
  }
}

// --- Security & Validation Helpers ---
function sanitizeUrl(url) {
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

function sanitizeProjectUrls(project) {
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

async function getAllPortfolioData(includePrivate) {
  return await store.getPortfolioData(includePrivate);
}

function isEnvPasswordConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
}

async function getClaimedAdminAuth() {
  const claimed = await store.getAdminAuth();
  if (!claimed) return undefined;
  return { password_hash: claimed.passwordHash, password_salt: claimed.passwordSalt };
}

async function verifyAdminPassword(candidate) {
  if (!candidate) return false;

  if (isEnvPasswordConfigured()) {
    const expected = process.env.ADMIN_PASSWORD.trim();
    const candidateDigest = crypto.createHash('sha256').update(candidate).digest();
    const expectedDigest = crypto.createHash('sha256').update(expected).digest();
    return crypto.timingSafeEqual(candidateDigest, expectedDigest);
  }

  const claimed = await getClaimedAdminAuth();
  if (!claimed) return false;
  const derived = crypto.scryptSync(candidate, claimed.password_salt, 64);
  const stored = Buffer.from(claimed.password_hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

async function signSessionToken(rawToken) {
  const secret = await getSessionSecret();
  const sig = crypto.createHmac('sha256', secret).update(rawToken).digest('hex');
  return `${rawToken}.${sig}`;
}

async function verifySessionSignature(cookieValue) {
  const parts = cookieValue.split('.');
  if (parts.length !== 2) return null;
  const [rawToken, providedSig] = parts;
  if (!rawToken || !providedSig) return null;
  const secret = await getSessionSecret();
  const expectedSig = crypto.createHmac('sha256', secret).update(rawToken).digest('hex');
  const a = Buffer.from(providedSig, 'hex');
  const b = Buffer.from(expectedSig, 'hex');
  if (a.length !== b.length || a.length === 0) return null;
  if (!crypto.timingSafeEqual(a, b)) return null;
  return rawToken;
}

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function parseCookies(req) {
  const header = req.headers.cookie;
  const result = {};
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

function isRequestHttps(req) {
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

function setSessionCookie(req, res, signedToken) {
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

function clearSessionCookie(req, res) {
  const isHttps = isRequestHttps(req);
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    partitioned: isHttps,
    path: '/'
  });
}

function extractBearerToken(req) {
  const auth = req.headers.authorization;
  if (!auth || typeof auth !== 'string') return null;
  if (auth.startsWith('Bearer ')) {
    return auth.slice(7).trim() || null;
  }
  return null;
}

async function getActiveSession(req) {
  const bearerToken = extractBearerToken(req);
  const cookies = parseCookies(req);
  const cookieVal = cookies[SESSION_COOKIE_NAME];
  const candidateToken = bearerToken || cookieVal;
  if (!candidateToken) return null;

  const rawToken = await verifySessionSignature(candidateToken);
  if (!rawToken) return null;

  const tokenHash = hashToken(rawToken);
  const row = await store.getSession(tokenHash);

  if (!row) return null;
  if (row.expiresAt < Date.now()) {
    await store.deleteSession(tokenHash);
    return null;
  }
  return { tokenHash: row.tokenHash, expiresAt: row.expiresAt, viaBearer: Boolean(bearerToken) };
}

function verifyCsrfHeaders(req) {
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

async function requireAdmin(req, res, next) {
  try {
    const cookies = parseCookies(req);
    const hasToken = Boolean(extractBearerToken(req) || cookies[SESSION_COOKIE_NAME]);
    const session = await getActiveSession(req);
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
  } catch (err) {
    next(err);
  }
}

// --- Simple Rate Limiter for Auth ---
const loginAttempts = new Map();
function checkRateLimit(ip) {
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
function recordFailedAttempt(ip) {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt < now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
  } else {
    entry.count += 1;
  }
}
function clearFailedAttempts(ip) {
  loginAttempts.delete(ip);
}

// --- File Upload Validation & Magic Bytes ---
function detectMediaMagic(filePath, expectedType, ext) {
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
      const boxType = buf.subarray(4, 8).toString('ascii');
      return boxType === 'ftyp' || boxType === 'moov' || boxType === 'mdat' || boxType === 'wide' || boxType === 'free';
    }
    return false;
  } finally {
    fs.closeSync(fd);
  }
}

function classifyUploadCandidate(originalName, mimeType) {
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

function sanitizeOriginalFilename(name) {
  const base = path.basename(name || 'file').replace(/[\u0000-\u001F\u007F<>:"/\\|?*]/g, '_').trim();
  return base.slice(0, 180) || 'uploaded_file';
}

async function replaceUrlReferencesInDb(oldUrl, newUrl) {
  if (!oldUrl || !newUrl || oldUrl === newUrl) return;
  await store.replaceUrlReferences(oldUrl, newUrl, new Date().toISOString());
}

async function compressVideoWithFfmpeg(inputPath, outputPath) {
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

function listBuiltinMediaAssets() {
  const assets = [];
  const resolveBuiltinDir = (...segments) => {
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
const activeChunkUploads = new Map();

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
export const app = express();
app.set('trust proxy', 1);

app.use(express.json({ limit: '5mb' }));

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Prevent browser/CDN caching on all dynamic API endpoints
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('CDN-Cache-Control', 'no-store');
  res.setHeader('Vercel-CDN-Cache-Control', 'no-store');
  next();
});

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

app.get('/admin', (_req, res) => {
  res.redirect('/#/admin');
});

// --- Health Check ---
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    store: store.backend,
    sharedPersistent: store.isSharedPersistent,
    vercel: IS_VERCEL,
    blobConfigured: Boolean(VERCEL_BLOB_TOKEN)
  });
});

// --- Public Portfolio Endpoint ---
app.get('/api/portfolio', async (_req, res) => {
  try {
    const data = await getAllPortfolioData(false);
    res.json(data);
  } catch (err) {
    console.error('Failed to read portfolio:', err);
    res.status(500).json({ error: 'INTERNAL_ERROR', message: '포트폴리오 데이터를 불러오지 못했습니다.' });
  }
});

// --- Authentication Endpoints ---
app.get('/api/auth/status', async (req, res) => {
  try {
    const envConfigured = isEnvPasswordConfigured();
    const claimed = await getClaimedAdminAuth();
    const setupRequired = !envConfigured && !claimed;
    const session = await getActiveSession(req);

    res.json({
      authenticated: Boolean(session),
      setupRequired,
      envConfigured,
      expiresAt: session?.expiresAt,
      storageBackend: store.backend,
      storagePersistent: store.isSharedPersistent,
      isVercel: IS_VERCEL
    });
  } catch (err) {
    console.error('Auth status error:', err);
    res.status(500).json({ error: 'INTERNAL_ERROR', message: '인증 상태를 확인하는 중 오류가 발생했습니다.' });
  }
});

app.post('/api/auth/setup', async (req, res) => {
  try {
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

    const existing = await getClaimedAdminAuth();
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

    const claimedOk = await store.setAdminAuth(hash, salt, now, true);
    if (!claimedOk) {
      res.status(409).json({
        error: 'ALREADY_CLAIMED',
        message: '관리자 비밀번호가 이미 설정되어 있습니다. 로그인 화면에서 입력해 주세요.'
      });
      return;
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(rawToken);
    const expiresAt = Date.now() + SESSION_TTL_MS;
    await store.createSession(tokenHash, expiresAt, Date.now());

    clearFailedAttempts(ip);
    const signedToken = await signSessionToken(rawToken);
    setSessionCookie(req, res, signedToken);
    res.json({ authenticated: true, expiresAt, token: signedToken });
  } catch (err) {
    console.error('Auth setup error:', err);
    res.status(500).json({ error: 'INTERNAL_ERROR', message: '초기 비밀번호 설정 중 오류가 발생했습니다.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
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
    const claimed = await getClaimedAdminAuth();
    if (!envConfigured && !claimed) {
      res.status(403).json({
        error: 'SETUP_REQUIRED',
        message: '초기 관리자 비밀번호가 아직 설정되지 않았습니다. 먼저 비밀번호를 설정해 주세요.'
      });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const valid = await verifyAdminPassword(password);
    if (!valid) {
      recordFailedAttempt(ip);
      res.status(401).json({
        error: 'INVALID_CREDENTIALS',
        message: '비밀번호가 올바르지 않습니다. 다시 확인해 주세요.'
      });
      return;
    }

    clearFailedAttempts(ip);
    await store.pruneExpiredSessions(Date.now());

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(rawToken);
    const expiresAt = Date.now() + SESSION_TTL_MS;
    await store.createSession(tokenHash, expiresAt, Date.now());

    const signedToken = await signSessionToken(rawToken);
    setSessionCookie(req, res, signedToken);
    res.json({ authenticated: true, expiresAt, token: signedToken });
  } catch (err) {
    console.error('Auth login error:', err);
    res.status(500).json({ error: 'INTERNAL_ERROR', message: '로그인 처리 중 오류가 발생했습니다.' });
  }
});

app.post('/api/auth/logout', async (req, res) => {
  try {
    if (!verifyCsrfHeaders(req)) {
      res.status(403).json({ error: 'FORBIDDEN', message: '허용되지 않은 요청 출처입니다.' });
      return;
    }
    const session = await getActiveSession(req);
    if (session) {
      await store.deleteSession(session.tokenHash);
    }
    clearSessionCookie(req, res);
    res.json({ authenticated: false });
  } catch (err) {
    console.error('Auth logout error:', err);
    res.status(500).json({ error: 'INTERNAL_ERROR', message: '로그아웃 처리 중 오류가 발생했습니다.' });
  }
});

app.post('/api/admin/change-password', requireAdmin, async (req, res) => {
  try {
    if (isEnvPasswordConfigured()) {
      res.status(400).json({
        error: 'ENV_OVERRIDE',
        message: '현재 환경 변수(ADMIN_PASSWORD)로 비밀번호가 관리되고 있습니다. 비밀번호를 바꾸려면 실행 환경의 ADMIN_PASSWORD 값을 수정해 주세요.'
      });
      return;
    }

    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    const valid = await verifyAdminPassword(currentPassword);
    if (!valid) {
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
    await store.setAdminAuth(hash, salt, now, false);

    res.json({ ok: true, message: '관리자 비밀번호가 변경되었습니다.' });
  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json({ error: 'INTERNAL_ERROR', message: '비밀번호 변경 중 오류가 발생했습니다.' });
  }
});

// --- Admin Portfolio Management ---
app.get('/api/admin/portfolio', requireAdmin, async (_req, res) => {
  try {
    const data = await getAllPortfolioData(true);
    res.json(data);
  } catch (err) {
    console.error('Failed to read admin portfolio:', err);
    res.status(500).json({ error: 'INTERNAL_ERROR', message: '관리자 데이터를 불러오는 중 오류가 발생했습니다.' });
  }
});

app.put('/api/admin/portfolio', requireAdmin, async (req, res) => {
  try {
    const body = req.body || {};
    const now = new Date().toISOString();
    const configEntries = [];

    if (body.director) {
      configEntries.push({
        key: 'director',
        value: {
          ...body.director,
          instagram: sanitizeUrl(body.director.instagram),
          youtube: sanitizeUrl(body.director.youtube),
          adPortfolio: sanitizeUrl(body.director.adPortfolio),
          profileImageUrl: sanitizeUrl(body.director.profileImageUrl)
        }
      });
    }

    if (body.hero) {
      configEntries.push({
        key: 'hero',
        value: {
          ...body.hero,
          backgroundImageUrl: sanitizeUrl(body.hero.backgroundImageUrl),
          backgroundFallbackUrl: sanitizeUrl(body.hero.backgroundFallbackUrl),
          primaryButtonLink: sanitizeUrl(body.hero.primaryButtonLink) || '/directing',
          secondaryButtonLink: sanitizeUrl(body.hero.secondaryButtonLink) || '/commercial'
        }
      });
    }

    if (body.homeSections) {
      configEntries.push({
        key: 'homeSections',
        value: {
          ...body.homeSections,
          selectedWorksButtonLink: sanitizeUrl(body.homeSections.selectedWorksButtonLink) || '/directing'
        }
      });
    }

    if (body.footer) {
      configEntries.push({
        key: 'footer',
        value: {
          ...body.footer,
          archiveLinkPath: sanitizeUrl(body.footer.archiveLinkPath) || '/directing'
        }
      });
    }

    if (body.siteSettings) {
      configEntries.push({ key: 'siteSettings', value: body.siteSettings });
    }

    if (Array.isArray(body.navItems)) {
      const sanitizedNav = body.navItems.map((item, idx) => ({
        ...item,
        path: sanitizeUrl(item.path) || '/',
        order: typeof item.order === 'number' ? item.order : idx,
        visible: item.visible !== false
      }));
      configEntries.push({ key: 'navItems', value: sanitizedNav });
    }

    if (configEntries.length > 0) {
      await store.upsertSiteConfig(configEntries, now);
    }

    const updated = await getAllPortfolioData(true);
    res.json(updated);
  } catch (err) {
    console.error('Failed to update site config:', err);
    res.status(500).json({ error: 'SAVE_FAILED', message: '설정을 저장하는 중 오류가 발생했습니다.' });
  }
});

app.post('/api/admin/projects', requireAdmin, async (req, res) => {
  try {
    const incoming = req.body || {};
    if (!incoming.title || !incoming.category) {
      res.status(400).json({ error: 'VALIDATION_ERROR', message: '작품 제목과 카테고리는 필수 항목입니다.' });
      return;
    }

    const sortOrder =
      typeof incoming.sortOrder === 'number' ? incoming.sortOrder : await store.getNextProjectSortOrder();
    const id =
      incoming.id && typeof incoming.id === 'string' && /^[a-zA-Z0-9_-]{2,40}$/.test(incoming.id)
        ? incoming.id
        : `proj_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;

    const isPublic = incoming.isPublic !== false;
    const isFeaturedOnHome = Boolean(incoming.isFeaturedOnHome);

    const project = sanitizeProjectUrls({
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

    await store.createProject(project, new Date().toISOString());

    res.status(201).json({ project, portfolio: await getAllPortfolioData(true) });
  } catch (err) {
    console.error('Failed to create project:', err);
    res.status(500).json({ error: 'CREATE_FAILED', message: '작품 추가 중 오류가 발생했습니다.' });
  }
});

app.put('/api/admin/projects/:id', requireAdmin, async (req, res) => {
  try {
    const id = String(req.params.id || '');
    const existing = await store.getProjectMeta(id);

    if (!existing) {
      res.status(404).json({ error: 'NOT_FOUND', message: '수정할 작품을 찾을 수 없습니다.' });
      return;
    }

    const incoming = req.body || {};
    if (!incoming.title || !incoming.category) {
      res.status(400).json({ error: 'VALIDATION_ERROR', message: '작품 제목과 카테고리는 필수 항목입니다.' });
      return;
    }

    const sortOrder = typeof incoming.sortOrder === 'number' ? incoming.sortOrder : existing.sortOrder;
    const isPublic = incoming.isPublic !== false;
    const isFeaturedOnHome = Boolean(incoming.isFeaturedOnHome);

    const project = sanitizeProjectUrls({
      ...incoming,
      id,
      category: incoming.category,
      title: String(incoming.title).trim(),
      titleEn: incoming.titleEn ? String(incoming.titleEn).trim() : undefined,
      year: String(incoming.year || new Date().getFullYear()).trim(),
      role: String(incoming.role || 'Director').trim(),
      isAI: Boolean(incoming.isAI),
      isFeature: Boolean(incoming.isFeature),
      isPublic,
      sortOrder,
      isFeaturedOnHome
    });

    await store.updateProject(project, new Date().toISOString());

    res.json({ project, portfolio: await getAllPortfolioData(true) });
  } catch (err) {
    console.error('Failed to update project:', err);
    res.status(500).json({ error: 'UPDATE_FAILED', message: '작품 수정 중 오류가 발생했습니다.' });
  }
});

app.delete('/api/admin/projects/:id', requireAdmin, async (req, res) => {
  try {
    const id = String(req.params.id || '');
    const deleted = await store.deleteProject(id);
    if (!deleted) {
      res.status(404).json({ error: 'NOT_FOUND', message: '삭제할 작품을 찾을 수 없습니다.' });
      return;
    }
    res.json({ ok: true, portfolio: await getAllPortfolioData(true) });
  } catch (err) {
    console.error('Failed to delete project:', err);
    res.status(500).json({ error: 'DELETE_FAILED', message: '작품 삭제 중 오류가 발생했습니다.' });
  }
});

app.put('/api/admin/projects-reorder', requireAdmin, async (req, res) => {
  try {
    const orderedIds = req.body?.orderedIds;
    if (!Array.isArray(orderedIds)) {
      res.status(400).json({ error: 'VALIDATION_ERROR', message: '정렬 순서 목록이 올바르지 않습니다.' });
      return;
    }
    const cleanIds = orderedIds.filter((id) => typeof id === 'string');
    await store.reorderProjects(cleanIds, new Date().toISOString());
    res.json({ ok: true, portfolio: await getAllPortfolioData(true) });
  } catch (err) {
    console.error('Failed to reorder projects:', err);
    res.status(500).json({ error: 'REORDER_FAILED', message: '작품 순서 저장에 실패했습니다.' });
  }
});

// --- Media Limits & Listing ---
app.get('/api/admin/media/limits', requireAdmin, (_req, res) => {
  let availableDiskBytes = null;
  try {
    const stat = fs.statfsSync(UPLOADS_DIR);
    availableDiskBytes = stat.bavail * stat.bsize;
  } catch {
    availableDiskBytes = null;
  }

  let storageNotice =
    '현재 서버의 uploads 폴더에 저장되며, 단일 HTTP 요청 프록시 제한(32MB)을 넘지 않도록 4MB 단위로 분할 업로드됩니다. 단, 컨테이너 재배포 시 로컬 파일이 초기화될 수 있는 환경에서는 대용량 영상은 YouTube/Vimeo 또는 외부 스토리지 링크 사용을 권장합니다.';

  if (IS_VERCEL) {
    if (store.backend === 'redis' && VERCEL_BLOB_TOKEN) {
      storageNotice =
        '현재 Upstash Redis(데이터베이스) 및 Vercel Blob(미디어 파일) 영구 공유 저장소가 연결되어 있어, 여러 서버리스 인스턴스에서도 수정 사항과 업로드 파일이 안정적으로 유지됩니다.';
    } else if (store.backend === 'redis') {
      storageNotice =
        '현재 Upstash Redis가 연결되어 텍스트/콘텐츠 수정 사항은 모든 서버리스 인스턴스에서 일관되게 유지됩니다. 다만 Vercel Blob이 아직 연결되지 않아 직접 업로드한 파일은 /tmp 임시 저장소에 보관되므로, 이미지/영상도 영구 보관하려면 Vercel Blob(BLOB_READ_WRITE_TOKEN)을 연결하거나 외부 URL 사용을 권장합니다.';
    } else {
      storageNotice =
        '현재 Vercel 서버리스 환경(/tmp 임시 저장소)에서 실행 중입니다. 여러 서버리스 컨테이너 간 파일과 DB가 공유되지 않아 새로고침 시 이전 내용과 수정 내용이 번갈아 보일 수 있으므로, Vercel 대시보드 Storage에서 Upstash Redis(및 미디어용 Vercel Blob)를 연결해 주세요.';
    }
  }

  res.json({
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
    storageBackend: store.backend,
    storagePersistent: store.isSharedPersistent,
    isVercel: IS_VERCEL,
    storageNotice
  });
});

app.get('/api/admin/media', requireAdmin, async (_req, res) => {
  try {
    const uploaded = await store.listMediaAssets();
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

  fs.mkdirSync(TMP_UPLOADS_DIR, { recursive: true });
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

    const magicOk = detectMediaMagic(sess.tempFilePath, sess.mediaType, sess.ext);
    if (!magicOk) {
      fs.unlinkSync(sess.tempFilePath);
      res.status(400).json({
        error: 'INVALID_FILE_SIGNATURE',
        message: '파일 내용이 확장자와 일치하지 않거나 손상되었습니다. 정상적인 이미지/영상 파일만 업로드할 수 있습니다.'
      });
      return;
    }

    let finalMime = sess.mimeType;
    let compressed = false;

    const finalId = crypto.randomUUID();
    let finalFilename = `media_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${sess.ext}`;
    let finalPath = path.resolve(UPLOADS_DIR, finalFilename);

    if (!finalPath.startsWith(UPLOADS_DIR + path.sep)) {
      fs.unlinkSync(sess.tempFilePath);
      res.status(400).json({ error: 'INVALID_PATH', message: '잘못된 저장 경로입니다.' });
      return;
    }

    if (sess.mediaType === 'video' && sess.compressVideo && ffmpegAvailable) {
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
    let newUrl = `/uploads/${finalFilename}`;
    if (VERCEL_BLOB_TOKEN) {
      const blobUrl = await uploadFileToVercelBlob(finalPath, finalFilename, finalMime);
      if (blobUrl) {
        newUrl = blobUrl;
        if (fs.existsSync(finalPath)) fs.unlinkSync(finalPath);
      }
    }
    const now = new Date().toISOString();

    if (sess.replaceId) {
      if (sess.replaceId.startsWith('builtin:')) {
        const oldUrl = sess.replaceId.slice('builtin:'.length);
        await store.insertMediaAsset({
          id: finalId,
          filename: finalFilename,
          originalName: sess.originalName,
          url: newUrl,
          mimeType: finalMime,
          mediaType: sess.mediaType,
          sizeBytes: finalStat.size,
          compressed,
          createdAt: now
        });
        await replaceUrlReferencesInDb(oldUrl, newUrl);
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
          portfolio: await getAllPortfolioData(true)
        });
        return;
      }

      const oldAsset = await store.getMediaAsset(sess.replaceId);

      if (oldAsset) {
        const oldPath = path.resolve(UPLOADS_DIR, path.basename(oldAsset.filename));
        if (oldPath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
        await deleteFileFromVercelBlob(oldAsset.url);
        await store.updateMediaAsset(oldAsset.id, {
          filename: finalFilename,
          originalName: sess.originalName,
          url: newUrl,
          mimeType: finalMime,
          mediaType: sess.mediaType,
          sizeBytes: finalStat.size,
          compressed,
          createdAt: now
        });
        await replaceUrlReferencesInDb(oldAsset.url, newUrl);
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
          portfolio: await getAllPortfolioData(true)
        });
        return;
      }
    }

    await store.insertMediaAsset({
      id: finalId,
      filename: finalFilename,
      originalName: sess.originalName,
      url: newUrl,
      mimeType: finalMime,
      mediaType: sess.mediaType,
      sizeBytes: finalStat.size,
      compressed,
      createdAt: now
    });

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

app.post('/api/admin/media/upload', requireAdmin, singleUploadMulter.single('file'), async (req, res) => {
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
    let url = `/uploads/${filename}`;
    if (VERCEL_BLOB_TOKEN) {
      const blobUrl = await uploadFileToVercelBlob(destPath, filename, req.file.mimetype);
      if (blobUrl) {
        url = blobUrl;
        if (fs.existsSync(destPath)) fs.unlinkSync(destPath);
      }
    }
    const safeName = sanitizeOriginalFilename(req.file.originalname);
    const now = new Date().toISOString();

    await store.insertMediaAsset({
      id,
      filename,
      originalName: safeName,
      url,
      mimeType: req.file.mimetype,
      mediaType: check.mediaType,
      sizeBytes: req.file.size,
      compressed: false,
      createdAt: now
    });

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
  const asset = await store.getMediaAsset(id);

  if (!asset || asset.mediaType !== 'video') {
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
    await store.updateMediaAsset(asset.id, {
      filename: newFilename,
      url: newUrl,
      mimeType: 'video/mp4',
      sizeBytes: stat.size,
      compressed: true,
      createdAt: now
    });

    await replaceUrlReferencesInDb(asset.url, newUrl);
    res.json({
      ok: true,
      newUrl,
      sizeBytes: stat.size,
      portfolio: await getAllPortfolioData(true)
    });
  } catch (err) {
    if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
    console.error('Compression failed:', err);
    res.status(500).json({ error: 'COMPRESS_FAILED', message: '영상 압축 처리에 실패했습니다.' });
  }
});

app.delete('/api/admin/media/:id', requireAdmin, async (req, res) => {
  try {
    const id = String(req.params.id || '');
    if (id.startsWith('builtin:')) {
      res.status(400).json({
        error: 'BUILTIN_READONLY',
        message: '기본 제공 에셋은 삭제할 수 없습니다. 필요 시 새 파일로 교체해 주세요.'
      });
      return;
    }

    const row = await store.getMediaAsset(id);

    if (!row) {
      res.status(404).json({ error: 'NOT_FOUND', message: '삭제할 미디어를 찾을 수 없습니다.' });
      return;
    }

    const filePath = path.resolve(UPLOADS_DIR, path.basename(row.filename));
    if (filePath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    await deleteFileFromVercelBlob(row.url);

    await store.deleteMediaAsset(id);
    res.json({ ok: true });
  } catch (err) {
    console.error('Failed to delete media:', err);
    res.status(500).json({ error: 'DELETE_FAILED', message: '미디어 삭제 중 오류가 발생했습니다.' });
  }
});

// Multer & Express error handler
app.use((err, _req, res, _next) => {
  void _next;
  if (err && typeof err === 'object' && 'code' in err) {
    if (err.code === 'LIMIT_FILE_SIZE') {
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

export default app;
