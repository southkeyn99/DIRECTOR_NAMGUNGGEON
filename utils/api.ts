import type {
  PortfolioData,
  Project,
  MediaAsset,
  UploadLimits
} from '../types';

export interface AuthStatus {
  authenticated: boolean;
  setupRequired: boolean;
  envConfigured: boolean;
  expiresAt?: number;
  token?: string;
  storageBackend?: string;
  storagePersistent?: boolean;
  isVercel?: boolean;
}

// 메모리에만 보관 (localStorage / sessionStorage 미사용)
let inMemoryToken: string | null = null;

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }

  if (!res.ok) {
    if (res.status === 401) {
      inMemoryToken = null;
    }
    const errObj = (payload && typeof payload === 'object' ? payload : {}) as {
      error?: string;
      message?: string;
    };
    throw new ApiError(
      res.status,
      errObj.error || 'REQUEST_FAILED',
      errObj.message || `요청 처리 중 오류가 발생했습니다. (HTTP ${res.status})`
    );
  }
  return payload as T;
}

function adminHeaders(isJson = true): HeadersInit {
  const headers: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest'
  };
  if (isJson) {
    headers['Content-Type'] = 'application/json';
  }
  if (inMemoryToken) {
    headers['Authorization'] = `Bearer ${inMemoryToken}`;
  }
  return headers;
}

export async function fetchPublicPortfolio(): Promise<PortfolioData> {
  const res = await fetch(`/api/portfolio?_t=${Date.now()}`, {
    credentials: 'include',
    cache: 'no-store'
  });
  return parseJsonResponse<PortfolioData>(res);
}

export async function fetchAuthStatus(): Promise<AuthStatus> {
  const res = await fetch(`/api/auth/status?_t=${Date.now()}`, {
    credentials: 'include',
    cache: 'no-store',
    headers: adminHeaders(false)
  });
  return parseJsonResponse<AuthStatus>(res);
}

export async function setupAdminPassword(password: string): Promise<AuthStatus> {
  const res = await fetch('/api/auth/setup', {
    method: 'POST',
    credentials: 'include',
    headers: adminHeaders(true),
    body: JSON.stringify({ password })
  });
  const data = await parseJsonResponse<AuthStatus>(res);
  if (data.token) {
    inMemoryToken = data.token;
  }
  return data;
}

export async function loginAdmin(password: string): Promise<AuthStatus> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    credentials: 'include',
    headers: adminHeaders(true),
    body: JSON.stringify({ password })
  });
  const data = await parseJsonResponse<AuthStatus>(res);
  if (data.token) {
    inMemoryToken = data.token;
  }
  return data;
}

export async function logoutAdmin(): Promise<void> {
  try {
    const res = await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
      headers: adminHeaders(true)
    });
    await parseJsonResponse<{ authenticated: boolean }>(res);
  } finally {
    inMemoryToken = null;
  }
}

export async function changeAdminPassword(
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean; message: string }> {
  const res = await fetch('/api/admin/change-password', {
    method: 'POST',
    credentials: 'include',
    headers: adminHeaders(true),
    body: JSON.stringify({ currentPassword, newPassword })
  });
  return parseJsonResponse<{ ok: boolean; message: string }>(res);
}

export async function fetchAdminPortfolio(): Promise<PortfolioData> {
  const res = await fetch(`/api/admin/portfolio?_t=${Date.now()}`, {
    credentials: 'include',
    cache: 'no-store',
    headers: adminHeaders(false)
  });
  return parseJsonResponse<PortfolioData>(res);
}

export async function saveAdminPortfolioConfig(
  patch: Partial<PortfolioData>
): Promise<PortfolioData> {
  const res = await fetch('/api/admin/portfolio', {
    method: 'PUT',
    credentials: 'include',
    headers: adminHeaders(true),
    body: JSON.stringify(patch)
  });
  return parseJsonResponse<PortfolioData>(res);
}

export async function createProject(
  project: Partial<Project>
): Promise<{ project: Project; portfolio: PortfolioData }> {
  const res = await fetch('/api/admin/projects', {
    method: 'POST',
    credentials: 'include',
    headers: adminHeaders(true),
    body: JSON.stringify(project)
  });
  return parseJsonResponse<{ project: Project; portfolio: PortfolioData }>(res);
}

export async function updateProject(
  id: string,
  project: Partial<Project>
): Promise<{ project: Project; portfolio: PortfolioData }> {
  const res = await fetch(`/api/admin/projects/${encodeURIComponent(id)}`, {
    method: 'PUT',
    credentials: 'include',
    headers: adminHeaders(true),
    body: JSON.stringify(project)
  });
  return parseJsonResponse<{ project: Project; portfolio: PortfolioData }>(res);
}

export async function deleteProject(
  id: string
): Promise<{ ok: boolean; portfolio: PortfolioData }> {
  const res = await fetch(`/api/admin/projects/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: adminHeaders(false)
  });
  return parseJsonResponse<{ ok: boolean; portfolio: PortfolioData }>(res);
}

export async function reorderProjects(
  orderedIds: string[]
): Promise<{ ok: boolean; portfolio: PortfolioData }> {
  const res = await fetch('/api/admin/projects-reorder', {
    method: 'PUT',
    credentials: 'include',
    headers: adminHeaders(true),
    body: JSON.stringify({ orderedIds })
  });
  return parseJsonResponse<{ ok: boolean; portfolio: PortfolioData }>(res);
}

export async function fetchUploadLimits(): Promise<UploadLimits> {
  const res = await fetch('/api/admin/media/limits', {
    credentials: 'include',
    cache: 'no-store',
    headers: adminHeaders(false)
  });
  return parseJsonResponse<UploadLimits>(res);
}

export async function fetchMediaAssets(): Promise<MediaAsset[]> {
  const res = await fetch('/api/admin/media', {
    credentials: 'include',
    cache: 'no-store',
    headers: adminHeaders(false)
  });
  const data = await parseJsonResponse<{ assets: MediaAsset[] }>(res);
  return data.assets;
}

export async function deleteMediaAsset(id: string): Promise<void> {
  const res = await fetch(`/api/admin/media/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: adminHeaders(false)
  });
  await parseJsonResponse<{ ok: boolean }>(res);
}

export async function compressVideoAsset(
  id: string
): Promise<{ ok: boolean; newUrl: string; sizeBytes: number; portfolio: PortfolioData }> {
  const res = await fetch(`/api/admin/media/${encodeURIComponent(id)}/compress`, {
    method: 'POST',
    credentials: 'include',
    headers: adminHeaders(true)
  });
  return parseJsonResponse<{ ok: boolean; newUrl: string; sizeBytes: number; portfolio: PortfolioData }>(res);
}

function uploadChunkWithXhr(
  uploadId: string,
  chunkBlob: Blob,
  onChunkProgress: (loadedBytes: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/admin/media/upload-chunk');
    xhr.withCredentials = true;
    xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
    if (inMemoryToken) {
      xhr.setRequestHeader('Authorization', `Bearer ${inMemoryToken}`);
    }

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable) {
        onChunkProgress(evt.loaded);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        try {
          const parsed = JSON.parse(xhr.responseText) as { error?: string; message?: string };
          reject(new ApiError(xhr.status, parsed.error || 'CHUNK_FAILED', parsed.message || '파일 전송 중 오류가 발생했습니다.'));
        } catch {
          reject(new ApiError(xhr.status, 'CHUNK_FAILED', `파일 전송 실패 (HTTP ${xhr.status})`));
        }
      }
    };

    xhr.onerror = () => {
      reject(new ApiError(0, 'NETWORK_ERROR', '네트워크 연결 오류로 업로드에 실패했습니다.'));
    };

    const formData = new FormData();
    formData.append('uploadId', uploadId);
    formData.append('chunk', chunkBlob, 'chunk.bin');
    xhr.send(formData);
  });
}

export async function uploadMediaChunked(
  file: File,
  options: {
    replaceId?: string;
    compressVideo?: boolean;
    onProgress?: (percent: number, stageText: string) => void;
  } = {}
): Promise<{ asset: MediaAsset; replacedUrl?: string; portfolio?: PortfolioData }> {
  const { replaceId, compressVideo, onProgress } = options;

  onProgress?.(0, '업로드 준비 중...');

  const initRes = await fetch('/api/admin/media/upload-init', {
    method: 'POST',
    credentials: 'include',
    headers: adminHeaders(true),
    body: JSON.stringify({
      filename: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
      replaceId,
      compressVideo
    })
  });

  const { uploadId, chunkSizeBytes } = await parseJsonResponse<{
    uploadId: string;
    chunkSizeBytes: number;
  }>(initRes);

  const totalBytes = file.size;
  let offset = 0;
  let chunkIdx = 0;
  const totalChunks = Math.max(1, Math.ceil(totalBytes / chunkSizeBytes));

  while (offset < totalBytes) {
    const end = Math.min(offset + chunkSizeBytes, totalBytes);
    const slice = file.slice(offset, end);
    const baseOffset = offset;
    chunkIdx += 1;

    await uploadChunkWithXhr(uploadId, slice, (loadedInChunk) => {
      const uploadedSoFar = Math.min(totalBytes, baseOffset + loadedInChunk);
      const pct = Math.min(95, Math.round((uploadedSoFar / totalBytes) * 95));
      onProgress?.(pct, `전송 중 (${chunkIdx}/${totalChunks} 조각)...`);
    });

    offset = end;
  }

  onProgress?.(97, compressVideo ? '파일 검증 및 영상 압축 처리 중...' : '파일 검증 및 저장 중...');

  const completeRes = await fetch('/api/admin/media/upload-complete', {
    method: 'POST',
    credentials: 'include',
    headers: adminHeaders(true),
    body: JSON.stringify({ uploadId })
  });

  const result = await parseJsonResponse<{
    asset: MediaAsset;
    replacedUrl?: string;
    portfolio?: PortfolioData;
  }>(completeRes);

  onProgress?.(100, '업로드 완료');
  return result;
}
