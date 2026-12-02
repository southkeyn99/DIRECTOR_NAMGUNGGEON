import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  PortfolioData,
  Project,
  ProjectCategory,
  MediaAsset,
  UploadLimits,
  NavMenuItem
} from '../types';
import { DEFAULT_PORTFOLIO_DATA } from '../data';
import {
  AuthStatus,
  ApiError,
  fetchAuthStatus,
  setupAdminPassword,
  loginAdmin,
  logoutAdmin,
  changeAdminPassword,
  fetchAdminPortfolio,
  saveAdminPortfolioConfig,
  createProject,
  updateProject,
  deleteProject,
  reorderProjects,
  fetchMediaAssets,
  fetchUploadLimits,
  uploadMediaChunked,
  deleteMediaAsset,
  compressVideoAsset
} from '../utils/api';
import { formatImageUrl } from '../utils/imageHelper';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Home from './Home';
import ConfirmModal from '../components/ConfirmModal';
import MediaPickerModal from '../components/MediaPickerModal';
import AdminProjectEditor from '../components/AdminProjectEditor';

type AdminTab = 'content' | 'media' | 'menu' | 'settings';
type ContentSubTab = 'projects' | 'sections';

interface AdminDashboardProps {
  onPortfolioUpdated?: () => Promise<void> | void;
}

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
};

const CATEGORY_LABELS: Record<ProjectCategory, string> = {
  [ProjectCategory.DIRECTING]: 'Directing (연출)',
  [ProjectCategory.AI_FILM]: 'AI Film (AI 영화)',
  [ProjectCategory.CINEMATOGRAPHY]: 'Cinematography (촬영)',
  [ProjectCategory.COMMERCIAL]: 'Commercial (광고·커머셜)',
  [ProjectCategory.PRODUCING]: 'AD & Producing (조연출·프로듀싱)'
};

const AdminDashboard: React.FC<AdminDashboardProps> = ({ onPortfolioUpdated }) => {
  // Authentication state
  const [authLoading, setAuthLoading] = useState(true);
  const [authStatus, setAuthStatus] = useState<AuthStatus>({
    authenticated: false,
    setupRequired: false,
    envConfigured: false
  });
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Dashboard state
  const [activeTab, setActiveTab] = useState<AdminTab>('content');
  const [contentSubTab, setContentSubTab] = useState<ContentSubTab>('projects');
  const [portfolio, setPortfolio] = useState<PortfolioData | null>(null);
  const [draft, setDraft] = useState<PortfolioData>(DEFAULT_PORTFOLIO_DATA);
  const [hasUnsavedDraft, setHasUnsavedDraft] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [saving, setSaving] = useState(false);

  // Feedback banner
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Project editing state
  const [projectFilterCategory, setProjectFilterCategory] = useState<'ALL' | ProjectCategory>('ALL');
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [isCreatingProject, setIsCreatingProject] = useState(false);

  // Media management state
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);
  const [uploadLimits, setUploadLimits] = useState<UploadLimits | null>(null);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStage, setUploadStage] = useState('');
  const [compressOnUpload, setCompressOnUpload] = useState(false);
  const [replacingAssetId, setReplacingAssetId] = useState<string | null>(null);
  const [compressingAssetId, setCompressingAssetId] = useState<string | null>(null);

  // Modals
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewIncludePrivate, setPreviewIncludePrivate] = useState(true);
  const [mediaPickerState, setMediaPickerState] = useState<{
    isOpen: boolean;
    accept: 'image' | 'video' | 'all';
    onSelect: (url: string) => void;
  }>({
    isOpen: false,
    accept: 'all',
    onSelect: () => {}
  });
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    confirmLabel?: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    description: '',
    onConfirm: () => {}
  });

  // Password change state
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [newPwConfirm, setNewPwConfirm] = useState('');

  const handleSessionExpired = useCallback((message: string) => {
    setAuthStatus((prev) => ({ ...prev, authenticated: false }));
    setPortfolio(null);
    setAuthError(message || '로그인 세션이 만료되었습니다. 다시 로그인해 주세요.');
  }, []);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
  }, []);

  const loadAdminData = useCallback(async () => {
    setLoadingData(true);
    try {
      const data = await fetchAdminPortfolio();
      setPortfolio(data);
      setDraft(data);
      setHasUnsavedDraft(false);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleSessionExpired(err.message);
        return;
      }
      showToast('error', err instanceof Error ? err.message : '데이터를 불러오지 못했습니다.');
    } finally {
      setLoadingData(false);
    }
  }, [handleSessionExpired, showToast]);

  const loadMediaData = useCallback(async () => {
    setMediaLoading(true);
    try {
      const [assets, limits] = await Promise.all([fetchMediaAssets(), fetchUploadLimits()]);
      setMediaAssets(assets);
      setUploadLimits(limits);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleSessionExpired(err.message);
        return;
      }
      showToast('error', err instanceof Error ? err.message : '미디어 정보를 불러오지 못했습니다.');
    } finally {
      setMediaLoading(false);
    }
  }, [handleSessionExpired, showToast]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      setAuthLoading(true);
      try {
        const status = await fetchAuthStatus();
        if (!active) return;
        setAuthStatus(status);
        if (status.authenticated) {
          await loadAdminData();
        }
      } catch (err) {
        if (!active) return;
        setAuthError(err instanceof Error ? err.message : '인증 상태를 확인하지 못했습니다.');
      } finally {
        if (active) setAuthLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [loadAdminData]);

  useEffect(() => {
    if (authStatus.authenticated && activeTab === 'media') {
      loadMediaData();
    }
  }, [authStatus.authenticated, activeTab, loadMediaData]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!passwordInput.trim()) {
      setAuthError('비밀번호를 입력해 주세요.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await loginAdmin(passwordInput);
      setAuthStatus((prev) => ({
        ...prev,
        authenticated: res.authenticated,
        expiresAt: res.expiresAt
      }));
      setPasswordInput('');
      await loadAdminData();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : '로그인에 실패했습니다.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (passwordInput.length < 4) {
      setAuthError('관리자 비밀번호는 최소 4자 이상이어야 합니다.');
      return;
    }
    if (passwordInput !== confirmPasswordInput) {
      setAuthError('비밀번호 확인이 일치하지 않습니다.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await setupAdminPassword(passwordInput);
      setAuthStatus((prev) => ({
        ...prev,
        authenticated: res.authenticated,
        setupRequired: false,
        envConfigured: false,
        expiresAt: res.expiresAt
      }));
      setPasswordInput('');
      setConfirmPasswordInput('');
      await loadAdminData();
      showToast('success', '초기 관리자 비밀번호가 안전하게 설정되었습니다.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : '초기 비밀번호 설정에 실패했습니다.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutAdmin();
    } catch {
      // ignore
    }
    setAuthStatus((prev) => ({ ...prev, authenticated: false }));
    setPortfolio(null);
    setPasswordInput('');
    setAuthError(null);
  };

  const updateDraft = (updater: (prev: PortfolioData) => PortfolioData) => {
    setDraft((prev) => updater(prev));
    setHasUnsavedDraft(true);
  };

  const handleSaveSiteConfig = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const updated = await saveAdminPortfolioConfig({
        director: draft.director,
        hero: draft.hero,
        homeSections: draft.homeSections,
        footer: draft.footer,
        siteSettings: draft.siteSettings,
        navItems: draft.navItems
      });
      setPortfolio(updated);
      setDraft(updated);
      setHasUnsavedDraft(false);
      await onPortfolioUpdated?.();
      showToast('success', '변경 사항이 저장되어 홈페이지에 반영되었습니다.');
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleSessionExpired(err.message);
        return;
      }
      showToast('error', err instanceof Error ? err.message : '저장 중 오류가 발생했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProject = async (proj: Project) => {
    setSaving(true);
    setFeedback(null);
    try {
      const result = isCreatingProject
        ? await createProject(proj)
        : await updateProject(proj.id, proj);
      setPortfolio(result.portfolio);
      setDraft((prev) => ({ ...prev, projects: result.portfolio.projects }));
      setEditingProject(null);
      setIsCreatingProject(false);
      await onPortfolioUpdated?.();
      showToast('success', isCreatingProject ? '새 작품이 추가되었습니다.' : '작품 정보가 저장되었습니다.');
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleSessionExpired(err.message);
        return;
      }
      showToast('error', err instanceof Error ? err.message : '작품 저장에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleProjectFlag = async (proj: Project, field: 'isPublic' | 'isFeaturedOnHome') => {
    const nextVal = field === 'isPublic' ? !(proj.isPublic !== false) : !Boolean(proj.isFeaturedOnHome);
    try {
      const result = await updateProject(proj.id, { ...proj, [field]: nextVal });
      setPortfolio(result.portfolio);
      setDraft((prev) => ({ ...prev, projects: result.portfolio.projects }));
      await onPortfolioUpdated?.();
      showToast(
        'success',
        field === 'isPublic'
          ? nextVal
            ? `'${proj.title}' 작품이 공개로 전환되었습니다.`
            : `'${proj.title}' 작품이 비공개로 전환되었습니다.`
          : nextVal
          ? `'${proj.title}' 작품이 홈 대표작품으로 지정되었습니다.`
          : `'${proj.title}' 작품이 홈 대표작품에서 해제되었습니다.`
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleSessionExpired(err.message);
        return;
      }
      showToast('error', err instanceof Error ? err.message : '상태 변경에 실패했습니다.');
    }
  };

  const handleDeleteProjectConfirm = (proj: Project) => {
    setConfirmDialog({
      isOpen: true,
      title: '작품 삭제 확인',
      description: `'${proj.title}' 작품을 정말 삭제하시겠습니까?\n삭제된 작품 정보는 되돌릴 수 없습니다.`,
      confirmLabel: '삭제하기',
      onConfirm: async () => {
        setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
        try {
          const result = await deleteProject(proj.id);
          setPortfolio(result.portfolio);
          setDraft((prev) => ({ ...prev, projects: result.portfolio.projects }));
          await onPortfolioUpdated?.();
          showToast('success', `'${proj.title}' 작품이 삭제되었습니다.`);
        } catch (err) {
          if (err instanceof ApiError && err.status === 401) {
            handleSessionExpired(err.message);
            return;
          }
          showToast('error', err instanceof Error ? err.message : '작품 삭제에 실패했습니다.');
        }
      }
    });
  };

  const handleMoveProject = async (indexInAll: number, direction: -1 | 1) => {
    const list = [...draft.projects];
    const targetIdx = indexInAll + direction;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    [list[indexInAll], list[targetIdx]] = [list[targetIdx], list[indexInAll]];
    const orderedIds = list.map((p) => p.id);
    setDraft((prev) => ({ ...prev, projects: list }));
    try {
      const res = await reorderProjects(orderedIds);
      setPortfolio(res.portfolio);
      setDraft((prev) => ({ ...prev, projects: res.portfolio.projects }));
      await onPortfolioUpdated?.();
      showToast('success', '작품 표시 순서가 변경되었습니다.');
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleSessionExpired(err.message);
        return;
      }
      showToast('error', err instanceof Error ? err.message : '순서 변경에 실패했습니다.');
    }
  };

  const handleMediaUpload = async (file: File, replaceId?: string) => {
    const ext = `.${file.name.split('.').pop()?.toLowerCase() || ''}`;
    const isImg = uploadLimits?.allowedImageExtensions.includes(ext) ?? ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext);
    const isVid = uploadLimits?.allowedVideoExtensions.includes(ext) ?? ['.mp4', '.mov', '.m4v', '.webm'].includes(ext);

    if (!isImg && !isVid) {
      showToast(
        'error',
        `허용되지 않는 파일 형식입니다(${ext || '확장자 없음'}). 이미지(JPG, PNG, WEBP, GIF) 또는 영상(MP4, MOV, M4V, WEBM)만 업로드해 주세요.`
      );
      return;
    }

    const maxBytes = isImg ? uploadLimits?.imageMaxBytes : uploadLimits?.videoMaxBytes;
    if (maxBytes && file.size > maxBytes) {
      showToast(
        'error',
        `파일 크기(${formatBytes(file.size)})가 서버 허용 최대 용량(${formatBytes(maxBytes)})을 초과했습니다.`
      );
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setUploadStage('업로드 준비 중...');
    setFeedback(null);

    try {
      const result = await uploadMediaChunked(file, {
        replaceId,
        compressVideo: isVid && compressOnUpload,
        onProgress: (pct, stage) => {
          setUploadProgress(pct);
          setUploadStage(stage);
        }
      });

      if (result.portfolio) {
        setPortfolio(result.portfolio);
        setDraft(result.portfolio);
        await onPortfolioUpdated?.();
      }
      await loadMediaData();
      showToast(
        'success',
        replaceId
          ? `파일이 성공적으로 교체되었습니다. (${result.asset.originalName})`
          : `파일이 업로드되었습니다. (${result.asset.originalName})`
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleSessionExpired(err.message);
        return;
      }
      showToast('error', err instanceof Error ? err.message : '파일 업로드에 실패했습니다.');
    } finally {
      setUploading(false);
      setReplacingAssetId(null);
    }
  };

  const handleDeleteMediaConfirm = (asset: MediaAsset) => {
    setConfirmDialog({
      isOpen: true,
      title: '미디어 파일 삭제 확인',
      description: `'${asset.originalName}' 파일을 삭제하시겠습니까?\n삭제 후에는 이 파일을 참조하는 작품이나 배경 이미지가 보이지 않을 수 있습니다.`,
      confirmLabel: '삭제하기',
      onConfirm: async () => {
        setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
        try {
          await deleteMediaAsset(asset.id);
          await loadMediaData();
          showToast('success', `'${asset.originalName}' 파일이 삭제되었습니다.`);
        } catch (err) {
          if (err instanceof ApiError && err.status === 401) {
            handleSessionExpired(err.message);
            return;
          }
          showToast('error', err instanceof Error ? err.message : '파일 삭제에 실패했습니다.');
        }
      }
    });
  };

  const handleCompressVideo = async (asset: MediaAsset) => {
    setCompressingAssetId(asset.id);
    setFeedback(null);
    try {
      const res = await compressVideoAsset(asset.id);
      if (res.portfolio) {
        setPortfolio(res.portfolio);
        setDraft(res.portfolio);
        await onPortfolioUpdated?.();
      }
      await loadMediaData();
      showToast('success', `영상 최적화가 완료되었습니다. (최종 크기: ${formatBytes(res.sizeBytes)})`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleSessionExpired(err.message);
        return;
      }
      showToast('error', err instanceof Error ? err.message : '영상 압축 처리에 실패했습니다.');
    } finally {
      setCompressingAssetId(null);
    }
  };

  const handleCopyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      showToast('success', `주소가 복사되었습니다: ${url}`);
    } catch {
      showToast('error', '클립보드 복사에 실패했습니다.');
    }
  };

  const openPicker = (accept: 'image' | 'video' | 'all', onSelect: (url: string) => void) => {
    setMediaPickerState({ isOpen: true, accept, onSelect });
  };

  // --- Menu Handlers ---
  const moveNavItem = (idx: number, dir: -1 | 1) => {
    const sorted = [...draft.navItems].sort((a, b) => a.order - b.order);
    const target = idx + dir;
    if (target < 0 || target >= sorted.length) return;
    [sorted[idx], sorted[target]] = [sorted[target], sorted[idx]];
    const reindexed = sorted.map((item, i) => ({ ...item, order: i }));
    updateDraft((prev) => ({ ...prev, navItems: reindexed }));
  };

  const updateNavItem = (id: string, patch: Partial<NavMenuItem>) => {
    updateDraft((prev) => ({
      ...prev,
      navItems: prev.navItems.map((item) => (item.id === id ? { ...item, ...patch } : item))
    }));
  };

  const addNavItem = () => {
    const newItem: NavMenuItem = {
      id: `nav_${Date.now().toString(36)}`,
      name: '새 메뉴',
      path: '/',
      order: draft.navItems.length,
      visible: true
    };
    updateDraft((prev) => ({ ...prev, navItems: [...prev.navItems, newItem] }));
  };

  const removeNavItemConfirm = (item: NavMenuItem) => {
    setConfirmDialog({
      isOpen: true,
      title: '메뉴 삭제 확인',
      description: `'${item.name}' 메뉴 항목을 삭제하시겠습니까?\n삭제 후 상단 저장 버튼을 눌러야 홈페이지에 반영됩니다.`,
      confirmLabel: '삭제',
      onConfirm: () => {
        setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
        updateDraft((prev) => ({
          ...prev,
          navItems: prev.navItems
            .filter((n) => n.id !== item.id)
            .map((n, i) => ({ ...n, order: i }))
        }));
      }
    });
  };

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw.length < 4) {
      showToast('error', '새 비밀번호는 최소 4자 이상이어야 합니다.');
      return;
    }
    if (newPw !== newPwConfirm) {
      showToast('error', '새 비밀번호 확인이 일치하지 않습니다.');
      return;
    }
    try {
      const res = await changeAdminPassword(currentPw, newPw);
      setCurrentPw('');
      setNewPw('');
      setNewPwConfirm('');
      showToast('success', res.message);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401 && err.code !== 'INVALID_CREDENTIALS') {
        handleSessionExpired(err.message);
        return;
      }
      showToast('error', err instanceof Error ? err.message : '비밀번호 변경에 실패했습니다.');
    }
  };

  // --- Auth Gate Screens ---
  if (authLoading) {
    return (
      <div className="min-h-screen bg-black text-neutral-300 flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-yellow-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-sm text-neutral-400">관리자 인증 상태를 확인하고 있습니다...</p>
        </div>
      </div>
    );
  }

  if (!authStatus.authenticated) {
    return (
      <div className="min-h-screen bg-black text-neutral-200 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md bg-neutral-950 border border-neutral-800 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="space-y-2 text-center">
            <p className="text-[11px] uppercase tracking-[0.35em] text-yellow-500 font-bold">
              Portfolio Admin
            </p>
            <h1 className="text-2xl font-serif font-bold text-white">
              {authStatus.setupRequired ? '초기 관리자 비밀번호 설정' : '관리자 로그인'}
            </h1>
            <p className="text-xs text-neutral-400 leading-relaxed">
              {authStatus.setupRequired
                ? '아직 관리자 비밀번호가 설정되지 않았습니다. 앞으로 사용할 관리자 비밀번호를 설정해 주세요.'
                : '홈페이지 콘텐츠와 미디어를 관리하려면 비밀번호 인증이 필요합니다.'}
            </p>
          </div>

          {authError && (
            <div className="p-3.5 rounded-xl bg-red-950/70 border border-red-700/60 text-red-200 text-xs leading-relaxed">
              <i className="fas fa-exclamation-circle mr-1.5"></i>
              {authError}
            </div>
          )}

          {authStatus.setupRequired ? (
            <form onSubmit={handleSetupSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                  새 관리자 비밀번호 (4자 이상)
                </label>
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  autoComplete="new-password"
                  placeholder="4자 이상의 비밀번호를 입력하세요"
                  className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-3 text-sm text-white focus:border-yellow-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                  비밀번호 확인
                </label>
                <input
                  type="password"
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  autoComplete="new-password"
                  placeholder="비밀번호를 한 번 더 입력하세요"
                  className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-3 text-sm text-white focus:border-yellow-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-3 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-sm transition-colors disabled:opacity-50"
              >
                {authSubmitting ? '설정 중...' : '비밀번호 설정 및 관리자 입장'}
              </button>
              <div className="p-3 rounded-xl bg-neutral-900/70 border border-neutral-800 text-[11px] text-neutral-400 leading-relaxed">
                배포 환경에서는 실행 환경 설정의 <code className="text-yellow-400">ADMIN_PASSWORD</code> 비밀 변수로 비밀번호를 관리하는 것을 권장합니다.
              </div>
            </form>
          ) : (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                  관리자 비밀번호
                </label>
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  autoComplete="current-password"
                  placeholder="비밀번호를 입력하세요"
                  className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-3 text-sm text-white focus:border-yellow-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-3 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-sm transition-colors disabled:opacity-50"
              >
                {authSubmitting ? '확인 중...' : '로그인'}
              </button>
            </form>
          )}

          <div className="pt-3 border-t border-neutral-900 text-center">
            <Link to="/" className="text-xs text-neutral-400 hover:text-yellow-500 transition-colors">
              ← 홈페이지로 돌아가기
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const filteredProjects = draft.projects.filter((p) =>
    projectFilterCategory === 'ALL' ? true : p.category === projectFilterCategory
  );

  return (
    <div className="min-h-screen bg-black text-neutral-200 flex flex-col">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-40 bg-neutral-950/95 backdrop-blur-md border-b border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-500"></span>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-white leading-tight">
                포트폴리오 관리자
              </h1>
              <p className="text-[11px] text-neutral-400">
                홈페이지의 모든 글, 이미지, 영상, 메뉴를 수정할 수 있습니다.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasUnsavedDraft && (
              <span className="text-[11px] px-2.5 py-1 rounded-md bg-yellow-500/15 border border-yellow-500/40 text-yellow-400 font-medium">
                저장되지 않은 변경 있음
              </span>
            )}
            <button
              type="button"
              onClick={() => setShowPreviewModal(true)}
              className="px-3.5 py-2 rounded-lg border border-neutral-700 hover:border-yellow-500 text-xs font-medium text-neutral-200 hover:text-white transition-colors"
            >
              <i className="fas fa-eye mr-1.5"></i>
              저장 전 미리보기
            </button>
            <Link
              to="/"
              className="px-3.5 py-2 rounded-lg border border-neutral-700 hover:border-neutral-500 text-xs font-medium text-neutral-300 hover:text-white transition-colors"
            >
              홈페이지 보기
            </Link>
            <button
              type="button"
              onClick={() => {
                setActiveTab('settings');
                setTimeout(() => {
                  document.getElementById('admin-password-section')?.scrollIntoView({ behavior: 'smooth' });
                }, 50);
              }}
              className="px-3.5 py-2 rounded-lg border border-neutral-700 hover:border-yellow-500 text-xs font-medium text-neutral-300 hover:text-white transition-colors"
            >
              <i className="fas fa-key mr-1.5"></i>
              비밀번호 변경
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3.5 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-xs font-medium text-red-300 transition-colors"
            >
              로그아웃
            </button>
          </div>
        </div>

        {/* 4 Main Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex overflow-x-auto gap-1 border-t border-neutral-900">
          {[
            { id: 'content' as AdminTab, label: '콘텐츠 관리', icon: 'fa-film' },
            { id: 'media' as AdminTab, label: '이미지·영상 관리', icon: 'fa-photo-video' },
            { id: 'menu' as AdminTab, label: '메뉴 관리', icon: 'fa-bars' },
            { id: 'settings' as AdminTab, label: '사이트 설정', icon: 'fa-cog' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-3 text-xs sm:text-sm font-semibold whitespace-nowrap border-b-2 transition-colors flex items-center gap-2 ${
                activeTab === tab.id
                  ? 'border-yellow-500 text-yellow-400'
                  : 'border-transparent text-neutral-400 hover:text-white'
              }`}
            >
              <i className={`fas ${tab.icon}`}></i>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {authStatus.isVercel && authStatus.storagePersistent === false && (
          <div className="p-4 rounded-xl border border-amber-500/50 bg-amber-950/40 text-amber-100 text-xs sm:text-sm leading-relaxed space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-amber-300">
              <i className="fas fa-exclamation-triangle"></i>
              <span>임시 저장소(/tmp) 모드로 동작 중 — 새로고침 시 수정 반영이 번갈아 나타날 수 있습니다</span>
            </div>
            <p className="text-amber-100/90 text-xs">
              현재 Vercel 환경에서 외부 공용 데이터베이스가 연결되지 않아 각 서버리스 컨테이너의 임시 저장소(<code>/tmp</code>)를 사용하고 있습니다.
              한 컨테이너에 저장한 수정 사항이 다른 컨테이너와 공유되지 않아 새로고침마다 이전 내용과 수정 내용이 번갈아 보일 수 있습니다.
            </p>
            <p className="text-amber-200/90 text-xs">
              해결 방법: Vercel 프로젝트 → <strong>Storage</strong> → <strong>Upstash Redis</strong> (또는 Vercel KV)를 생성하여 연결(<code>UPSTASH_REDIS_REST_URL</code>, <code>UPSTASH_REDIS_REST_TOKEN</code>)한 뒤 재배포해 주세요.
              직접 업로드하는 이미지/영상도 영구 보관하려면 <strong>Vercel Blob</strong>(<code>BLOB_READ_WRITE_TOKEN</code>)을 함께 연결해 주세요.
            </p>
          </div>
        )}

        {feedback && (
          <div
            className={`p-4 rounded-xl border flex items-center justify-between gap-4 text-sm ${
              feedback.type === 'success'
                ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-200'
                : 'bg-red-950/60 border-red-700/60 text-red-200'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <i
                className={`fas ${
                  feedback.type === 'success' ? 'fa-check-circle' : 'fa-exclamation-triangle'
                }`}
              ></i>
              <span>{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs opacity-70 hover:opacity-100"
            >
              닫기
            </button>
          </div>
        )}

        {loadingData && !portfolio ? (
          <div className="py-24 text-center text-neutral-400 text-sm">
            관리자 데이터를 불러오는 중입니다...
          </div>
        ) : (
          <>
            {/* TAB 1: 콘텐츠 관리 */}
            {activeTab === 'content' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setContentSubTab('projects')}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                        contentSubTab === 'projects'
                          ? 'bg-yellow-500 text-black'
                          : 'bg-neutral-900 text-neutral-300 border border-neutral-800'
                      }`}
                    >
                      작품 목록 관리 ({draft.projects.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setContentSubTab('sections')}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                        contentSubTab === 'sections'
                          ? 'bg-yellow-500 text-black'
                          : 'bg-neutral-900 text-neutral-300 border border-neutral-800'
                      }`}
                    >
                      홈 화면·감독 소개·푸터 문구
                    </button>
                  </div>

                  {contentSubTab === 'sections' && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSaveSiteConfig}
                      className="px-5 py-2.5 rounded-lg bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-sm disabled:opacity-50"
                    >
                      {saving ? '저장 중...' : '변경 사항 저장하기'}
                    </button>
                  )}
                </div>

                {/* Sub-tab A: 작품 목록 관리 */}
                {contentSubTab === 'projects' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 bg-neutral-950 border border-neutral-800 rounded-xl p-4">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setProjectFilterCategory('ALL')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                            projectFilterCategory === 'ALL'
                              ? 'bg-white text-black font-bold'
                              : 'bg-neutral-900 text-neutral-300 border border-neutral-800'
                          }`}
                        >
                          전체 ({draft.projects.length})
                        </button>
                        {(Object.keys(CATEGORY_LABELS) as ProjectCategory[]).map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setProjectFilterCategory(cat)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                              projectFilterCategory === cat
                                ? 'bg-white text-black font-bold'
                                : 'bg-neutral-900 text-neutral-300 border border-neutral-800'
                            }`}
                          >
                            {cat} ({draft.projects.filter((p) => p.category === cat).length})
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setIsCreatingProject(true);
                          setEditingProject({
                            id: '',
                            category:
                              projectFilterCategory === 'ALL'
                                ? ProjectCategory.DIRECTING
                                : projectFilterCategory,
                            title: '',
                            year: String(new Date().getFullYear()),
                            role: 'Director / Writer',
                            isPublic: true,
                            isFeaturedOnHome: false
                          });
                        }}
                        className="px-4 py-2 rounded-lg bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-xs sm:text-sm"
                      >
                        + 새 작품 추가
                      </button>
                    </div>

                    <div className="space-y-3">
                      {filteredProjects.map((project) => {
                        const globalIndex = draft.projects.findIndex((p) => p.id === project.id);
                        const isPublic = project.isPublic !== false;
                        return (
                          <div
                            key={project.id}
                            className="bg-neutral-950 border border-neutral-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                          >
                            <div className="flex items-start gap-4 min-w-0">
                              <div className="w-16 h-24 bg-neutral-900 border border-neutral-800 rounded overflow-hidden shrink-0">
                                {project.posterUrl ? (
                                  <img
                                    src={formatImageUrl(project.posterUrl)}
                                    alt={project.title}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-[10px] text-neutral-600">
                                    포스터 없음
                                  </div>
                                )}
                              </div>
                              <div className="space-y-1.5 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="px-2 py-0.5 rounded bg-neutral-900 border border-neutral-700 text-[11px] text-neutral-300">
                                    {project.category}
                                  </span>
                                  <span className="text-xs text-yellow-500 font-bold">{project.year}</span>
                                  <span
                                    className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                                      isPublic
                                        ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-700/50'
                                        : 'bg-neutral-800 text-neutral-400 border border-neutral-700'
                                    }`}
                                  >
                                    {isPublic ? '공개' : '비공개'}
                                  </span>
                                  {project.isFeaturedOnHome && (
                                    <span className="px-2 py-0.5 rounded bg-yellow-500/15 border border-yellow-500/40 text-yellow-400 text-[11px] font-semibold">
                                      홈 대표작품
                                    </span>
                                  )}
                                </div>
                                <h3 className="text-base font-bold text-white truncate">
                                  {project.title}
                                  {project.titleEn && (
                                    <span className="text-neutral-500 font-normal text-xs ml-2">
                                      {project.titleEn}
                                    </span>
                                  )}
                                </h3>
                                <p className="text-xs text-neutral-400">{project.role}</p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleMoveProject(globalIndex, -1)}
                                disabled={globalIndex <= 0}
                                title="위로 이동"
                                className="px-2.5 py-1.5 rounded-lg border border-neutral-800 text-xs text-neutral-300 hover:text-white disabled:opacity-30"
                              >
                                ▲
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveProject(globalIndex, 1)}
                                disabled={globalIndex === draft.projects.length - 1}
                                title="아래로 이동"
                                className="px-2.5 py-1.5 rounded-lg border border-neutral-800 text-xs text-neutral-300 hover:text-white disabled:opacity-30"
                              >
                                ▼
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleProjectFlag(project, 'isPublic')}
                                className="px-3 py-1.5 rounded-lg border border-neutral-800 hover:border-neutral-600 text-xs text-neutral-200"
                              >
                                {isPublic ? '비공개로 전환' : '공개로 전환'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleProjectFlag(project, 'isFeaturedOnHome')}
                                className={`px-3 py-1.5 rounded-lg border text-xs ${
                                  project.isFeaturedOnHome
                                    ? 'border-yellow-500/50 text-yellow-400 bg-yellow-500/10'
                                    : 'border-neutral-800 text-neutral-300 hover:border-neutral-600'
                                }`}
                              >
                                {project.isFeaturedOnHome ? '대표 해제' : '대표 지정'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setIsCreatingProject(false);
                                  setEditingProject(project);
                                }}
                                className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-white font-semibold"
                              >
                                수정
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteProjectConfirm(project)}
                                className="px-3 py-1.5 rounded-lg bg-red-950/60 hover:bg-red-900/80 text-xs text-red-300"
                              >
                                삭제
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Sub-tab B: 홈·감독 소개·푸터 문구 편집 */}
                {contentSubTab === 'sections' && (
                  <div className="space-y-6">
                    {/* 1. 첫 화면(히어로) */}
                    <section className="bg-neutral-950 border border-neutral-800 rounded-xl p-5 space-y-4">
                      <h2 className="text-base font-bold text-yellow-500">1. 첫 화면 (히어로 영역)</h2>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="block text-xs font-medium text-neutral-300">배경 이미지 주소</label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={draft.hero.backgroundImageUrl}
                              onChange={(e) =>
                                updateDraft((prev) => ({
                                  ...prev,
                                  hero: { ...prev.hero, backgroundImageUrl: e.target.value }
                                }))
                              }
                              className="flex-1 bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                openPicker('image', (url) =>
                                  updateDraft((prev) => ({
                                    ...prev,
                                    hero: { ...prev.hero, backgroundImageUrl: url }
                                  }))
                                )
                              }
                              className="px-3 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-white shrink-0"
                            >
                              사진 선택
                            </button>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label className="block text-xs font-medium text-neutral-300">대체 이미지 주소 (로딩 실패 시)</label>
                          <input
                            type="text"
                            value={draft.hero.backgroundFallbackUrl}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                hero: { ...prev.hero, backgroundFallbackUrl: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">상단 직함 문구</label>
                          <input
                            type="text"
                            value={draft.director.title}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                director: { ...prev.director, title: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">메인 아래 부제 문구</label>
                          <input
                            type="text"
                            value={draft.hero.subtitle}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                hero: { ...prev.hero, subtitle: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">첫 번째 버튼 문구</label>
                          <input
                            type="text"
                            value={draft.hero.primaryButtonText}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                hero: { ...prev.hero, primaryButtonText: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">첫 번째 버튼 이동 경로</label>
                          <input
                            type="text"
                            value={draft.hero.primaryButtonLink}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                hero: { ...prev.hero, primaryButtonLink: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">두 번째 버튼 문구</label>
                          <input
                            type="text"
                            value={draft.hero.secondaryButtonText}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                hero: { ...prev.hero, secondaryButtonText: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">두 번째 버튼 이동 경로</label>
                          <input
                            type="text"
                            value={draft.hero.secondaryButtonLink}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                hero: { ...prev.hero, secondaryButtonLink: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">스크롤 안내 문구</label>
                          <input
                            type="text"
                            value={draft.hero.scrollText}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                hero: { ...prev.hero, scrollText: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                      </div>
                    </section>

                    {/* 2. 대표 작품 섹션 */}
                    <section className="bg-neutral-950 border border-neutral-800 rounded-xl p-5 space-y-4">
                      <h2 className="text-base font-bold text-yellow-500">2. 홈 대표 작품 섹션 문구</h2>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">상단 소제목</label>
                          <input
                            type="text"
                            value={draft.homeSections.selectedWorksEyebrow}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                homeSections: { ...prev.homeSections, selectedWorksEyebrow: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">섹션 큰 제목</label>
                          <input
                            type="text"
                            value={draft.homeSections.selectedWorksTitle}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                homeSections: { ...prev.homeSections, selectedWorksTitle: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">우측 상단 링크 문구</label>
                          <input
                            type="text"
                            value={draft.homeSections.selectedWorksMoreText}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                homeSections: { ...prev.homeSections, selectedWorksMoreText: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">하단 버튼 문구</label>
                          <input
                            type="text"
                            value={draft.homeSections.selectedWorksButtonText}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                homeSections: { ...prev.homeSections, selectedWorksButtonText: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">버튼 이동 경로</label>
                          <input
                            type="text"
                            value={draft.homeSections.selectedWorksButtonLink}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                homeSections: { ...prev.homeSections, selectedWorksButtonLink: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                      </div>
                    </section>

                    {/* 3. 감독 프로필 및 연락처 */}
                    <section className="bg-neutral-950 border border-neutral-800 rounded-xl p-5 space-y-4">
                      <h2 className="text-base font-bold text-yellow-500">3. 감독 소개 및 연락처</h2>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">감독 이름 (국문)</label>
                          <input
                            type="text"
                            value={draft.director.name}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                director: { ...prev.director, name: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">감독 이름 (영문)</label>
                          <input
                            type="text"
                            value={draft.director.nameEn}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                director: { ...prev.director, nameEn: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div className="space-y-2 md:col-span-2">
                          <label className="block text-xs font-medium text-neutral-300">프로필 사진 주소</label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={draft.director.profileImageUrl}
                              onChange={(e) =>
                                updateDraft((prev) => ({
                                  ...prev,
                                  director: { ...prev.director, profileImageUrl: e.target.value }
                                }))
                              }
                              className="flex-1 bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                openPicker('image', (url) =>
                                  updateDraft((prev) => ({
                                    ...prev,
                                    director: { ...prev.director, profileImageUrl: url }
                                  }))
                                )
                              }
                              className="px-3 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-white shrink-0"
                            >
                              사진 선택
                            </button>
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">프로필 배지 문구</label>
                          <input
                            type="text"
                            value={draft.homeSections.aboutBadgeText}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                homeSections: { ...prev.homeSections, aboutBadgeText: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">프로필 상단 소제목</label>
                          <input
                            type="text"
                            value={draft.homeSections.aboutEyebrow}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                homeSections: { ...prev.homeSections, aboutEyebrow: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">전화번호</label>
                          <input
                            type="text"
                            value={draft.director.phone}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                director: { ...prev.director, phone: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">이메일</label>
                          <input
                            type="email"
                            value={draft.director.email}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                director: { ...prev.director, email: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">인스타그램 링크</label>
                          <input
                            type="text"
                            value={draft.director.instagram}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                director: { ...prev.director, instagram: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">유튜브 채널 링크</label>
                          <input
                            type="text"
                            value={draft.director.youtube}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                director: { ...prev.director, youtube: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-xs font-medium text-neutral-300 mb-1">광고 포트폴리오 링크</label>
                          <input
                            type="text"
                            value={draft.director.adPortfolio}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                director: { ...prev.director, adPortfolio: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-xs font-medium text-neutral-300 mb-1">감독 소개 본문</label>
                          <textarea
                            rows={8}
                            value={draft.director.bio}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                director: { ...prev.director, bio: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2.5 text-sm text-white leading-relaxed"
                          />
                        </div>
                      </div>
                    </section>

                    {/* 4. 필모그래피(CV) 섹션 */}
                    <section className="bg-neutral-950 border border-neutral-800 rounded-xl p-5 space-y-4">
                      <h2 className="text-base font-bold text-yellow-500">4. 필모그래피(CV) 섹션 문구</h2>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">섹션 제목</label>
                          <input
                            type="text"
                            value={draft.homeSections.cvTitle}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                homeSections: { ...prev.homeSections, cvTitle: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">섹션 부제목</label>
                          <input
                            type="text"
                            value={draft.homeSections.cvSubtitle}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                homeSections: { ...prev.homeSections, cvSubtitle: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">연출 카테고리 제목</label>
                          <input
                            type="text"
                            value={draft.homeSections.cvCategoryTitles[ProjectCategory.DIRECTING]}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                homeSections: {
                                  ...prev.homeSections,
                                  cvCategoryTitles: {
                                    ...prev.homeSections.cvCategoryTitles,
                                    [ProjectCategory.DIRECTING]: e.target.value
                                  }
                                }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">광고 카테고리 제목</label>
                          <input
                            type="text"
                            value={draft.homeSections.cvCategoryTitles[ProjectCategory.COMMERCIAL]}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                homeSections: {
                                  ...prev.homeSections,
                                  cvCategoryTitles: {
                                    ...prev.homeSections.cvCategoryTitles,
                                    [ProjectCategory.COMMERCIAL]: e.target.value
                                  }
                                }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">촬영 카테고리 제목</label>
                          <input
                            type="text"
                            value={draft.homeSections.cvCategoryTitles[ProjectCategory.CINEMATOGRAPHY]}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                homeSections: {
                                  ...prev.homeSections,
                                  cvCategoryTitles: {
                                    ...prev.homeSections.cvCategoryTitles,
                                    [ProjectCategory.CINEMATOGRAPHY]: e.target.value
                                  }
                                }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">조연출/프로듀싱 카테고리 제목</label>
                          <input
                            type="text"
                            value={draft.homeSections.cvCategoryTitles[ProjectCategory.PRODUCING]}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                homeSections: {
                                  ...prev.homeSections,
                                  cvCategoryTitles: {
                                    ...prev.homeSections.cvCategoryTitles,
                                    [ProjectCategory.PRODUCING]: e.target.value
                                  }
                                }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">하단 문구</label>
                          <input
                            type="text"
                            value={draft.homeSections.cvFooterQuote}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                homeSections: { ...prev.homeSections, cvFooterQuote: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">광고 포트폴리오 버튼 문구</label>
                          <input
                            type="text"
                            value={draft.homeSections.adPortfolioLabel}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                homeSections: { ...prev.homeSections, adPortfolioLabel: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">개인 채널 버튼 문구</label>
                          <input
                            type="text"
                            value={draft.homeSections.personalChannelLabel}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                homeSections: { ...prev.homeSections, personalChannelLabel: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                      </div>
                    </section>

                    {/* 5. 하단 푸터 문구 */}
                    <section className="bg-neutral-950 border border-neutral-800 rounded-xl p-5 space-y-4">
                      <h2 className="text-base font-bold text-yellow-500">5. 하단 푸터(Footer) 문구</h2>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">푸터 브랜드 이름</label>
                          <input
                            type="text"
                            value={draft.footer.brandTitle}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                footer: { ...prev.footer, brandTitle: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">위치 표기 문구</label>
                          <input
                            type="text"
                            value={draft.footer.locationText}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                footer: { ...prev.footer, locationText: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-xs font-medium text-neutral-300 mb-1">푸터 소개 문구</label>
                          <textarea
                            rows={2}
                            value={draft.footer.description}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                footer: { ...prev.footer, description: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">연락처 컬럼 제목</label>
                          <input
                            type="text"
                            value={draft.footer.contactHeading}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                footer: { ...prev.footer, contactHeading: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">포트폴리오 컬럼 제목</label>
                          <input
                            type="text"
                            value={draft.footer.portfoliosHeading}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                footer: { ...prev.footer, portfoliosHeading: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">광고 포트폴리오 문구</label>
                          <input
                            type="text"
                            value={draft.footer.adPortfolioLabel}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                footer: { ...prev.footer, adPortfolioLabel: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">개인 채널 문구</label>
                          <input
                            type="text"
                            value={draft.footer.personalChannelLabel}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                footer: { ...prev.footer, personalChannelLabel: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">아카이브 링크 문구</label>
                          <input
                            type="text"
                            value={draft.footer.archiveLinkLabel}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                footer: { ...prev.footer, archiveLinkLabel: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">아카이브 이동 경로</label>
                          <input
                            type="text"
                            value={draft.footer.archiveLinkPath}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                footer: { ...prev.footer, archiveLinkPath: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">저작권 문구</label>
                          <input
                            type="text"
                            value={draft.footer.copyrightText}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                footer: { ...prev.footer, copyrightText: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">우측 하단 문구</label>
                          <input
                            type="text"
                            value={draft.footer.tagline}
                            onChange={(e) =>
                              updateDraft((prev) => ({
                                ...prev,
                                footer: { ...prev.footer, tagline: e.target.value }
                              }))
                            }
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                      </div>
                    </section>

                    <div className="flex justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => setShowPreviewModal(true)}
                        className="px-4 py-2.5 rounded-lg border border-neutral-700 text-neutral-200 hover:text-white text-sm font-medium"
                      >
                        저장 전 미리보기
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleSaveSiteConfig}
                        className="px-6 py-2.5 rounded-lg bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-sm disabled:opacity-50"
                      >
                        {saving ? '저장 중...' : '변경 사항 저장하기'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: 이미지·영상 관리 */}
            {activeTab === 'media' && (
              <div className="space-y-6">
                <section className="bg-neutral-950 border border-neutral-800 rounded-xl p-5 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h2 className="text-base font-bold text-yellow-500">사진 및 영상 업로드</h2>
                      <p className="text-xs text-neutral-400 mt-1">
                        포스터, 스틸컷, 프로필 사진, 작품 영상을 올리고 기존 파일을 교체하거나 삭제할 수 있습니다.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      {uploadLimits?.ffmpegAvailable && (
                        <label className="flex items-center gap-2 text-xs text-neutral-300 bg-neutral-900 border border-neutral-800 px-3 py-2 rounded-lg cursor-pointer">
                          <input
                            type="checkbox"
                            checked={compressOnUpload}
                            onChange={(e) => setCompressOnUpload(e.target.checked)}
                            className="accent-yellow-500"
                          />
                          <span>영상 업로드 시 웹 최적화 압축(H.264)</span>
                        </label>
                      )}
                      <label className="cursor-pointer inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-sm transition-colors">
                        <i className="fas fa-cloud-upload-alt"></i>
                        <span>{uploading ? '업로드 진행 중...' : '사진 / 영상 선택하기'}</span>
                        <input
                          type="file"
                          className="hidden"
                          disabled={uploading}
                          accept=".jpg,.jpeg,.png,.webp,.gif,.mp4,.mov,.m4v,.webm"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (file) handleMediaUpload(file);
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  {/* 실제 서버 제한 및 안내 표시 */}
                  {uploadLimits ? (
                    <div className="p-4 rounded-xl bg-neutral-900/70 border border-neutral-800 text-xs text-neutral-300 space-y-1.5 leading-relaxed">
                      <p>
                        <strong className="text-white">허용 파일 형식:</strong>{' '}
                        이미지(JPG, JPEG, PNG, WEBP, GIF) / 영상(MP4, MOV, M4V, WEBM)
                      </p>
                      <p>
                        <strong className="text-white">최대 업로드 용량:</strong>{' '}
                        이미지{' '}
                        {uploadLimits.imageMaxBytes
                          ? `${formatBytes(uploadLimits.imageMaxBytes)} (${uploadLimits.imageMaxConfigured ? '환경 변수 설정값' : '서버 기본 설정, MAX_IMAGE_UPLOAD_MB로 조정 가능'})`
                          : '설정이 필요한 값 (MAX_IMAGE_UPLOAD_MB)'}
                        {' · '}
                        영상{' '}
                        {uploadLimits.videoMaxBytes
                          ? `${formatBytes(uploadLimits.videoMaxBytes)} (${uploadLimits.videoMaxConfigured ? '환경 변수 설정값' : '서버 기본 설정, MAX_VIDEO_UPLOAD_MB로 조정 가능'})`
                          : '설정이 필요한 값 (MAX_VIDEO_UPLOAD_MB)'}
                      </p>
                      <p>
                        <strong className="text-white">전송 방식 및 저장 공간:</strong>{' '}
                        단일 요청 크기 제한을 넘지 않도록 {formatBytes(uploadLimits.chunkSizeBytes)} 단위로 분할 전송됩니다.
                        {uploadLimits.availableDiskBytes !== null &&
                          ` (현재 서버 디스크 여유 공간: ${formatBytes(uploadLimits.availableDiskBytes)})`}
                      </p>
                      <p className="text-neutral-400">{uploadLimits.storageNotice}</p>
                    </div>
                  ) : (
                    <div className="p-3 rounded-lg bg-neutral-900 border border-neutral-800 text-xs text-neutral-400">
                      서버 업로드 제한 정보를 불러오는 중입니다...
                    </div>
                  )}

                  {uploading && (
                    <div className="p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/30 space-y-2">
                      <div className="flex justify-between text-xs text-yellow-400 font-semibold">
                        <span>{replacingAssetId ? '파일 교체 업로드 중: ' : ''}{uploadStage}</span>
                        <span>{uploadProgress}%</span>
                      </div>
                      <div className="w-full h-2.5 bg-neutral-900 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-yellow-500 transition-all duration-200"
                          style={{ width: `${uploadProgress}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                </section>

                {/* 미디어 목록 */}
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white">
                      보관된 미디어 목록 ({mediaAssets.length}개)
                    </h3>
                    <button
                      type="button"
                      onClick={loadMediaData}
                      className="px-3 py-1.5 rounded-lg border border-neutral-800 text-xs text-neutral-300 hover:text-white"
                    >
                      새로고침
                    </button>
                  </div>

                  {mediaLoading ? (
                    <div className="py-16 text-center text-neutral-400 text-sm">
                      미디어 목록을 불러오는 중입니다...
                    </div>
                  ) : mediaAssets.length === 0 ? (
                    <div className="py-16 text-center text-neutral-500 text-sm">
                      업로드된 파일이 없습니다.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {mediaAssets.map((asset) => (
                        <div
                          key={asset.id}
                          className="bg-neutral-950 border border-neutral-800 rounded-xl overflow-hidden flex flex-col"
                        >
                          <div className="aspect-video bg-black relative overflow-hidden">
                            {asset.mediaType === 'image' ? (
                              <img
                                src={formatImageUrl(asset.url)}
                                alt={asset.originalName}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <video
                                src={asset.url}
                                controls
                                preload="metadata"
                                className="w-full h-full object-contain bg-black"
                              />
                            )}
                            <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/80 text-[11px] text-white">
                              {asset.mediaType === 'image' ? '사진' : '영상'}
                            </span>
                            <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/80 text-[11px] text-neutral-300">
                              {asset.source === 'builtin' ? '기본 내장' : '업로드'}
                            </span>
                          </div>

                          <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                            <div>
                              <p className="text-sm font-semibold text-white truncate" title={asset.originalName}>
                                {asset.originalName}
                              </p>
                              <p className="text-xs text-neutral-400 mt-0.5">
                                {formatBytes(asset.sizeBytes)}
                                {asset.compressed ? ' · 웹 최적화됨' : ''}
                              </p>
                              <p className="text-[11px] text-neutral-500 truncate mt-1" title={asset.url}>
                                {asset.url}
                              </p>
                            </div>

                            <div className="flex flex-wrap gap-2 pt-2 border-t border-neutral-900">
                              <button
                                type="button"
                                onClick={() => handleCopyUrl(asset.url)}
                                className="px-2.5 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-xs text-neutral-200"
                              >
                                주소 복사
                              </button>
                              <label className="cursor-pointer px-2.5 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-xs text-yellow-400">
                                <span>파일 교체</span>
                                <input
                                  type="file"
                                  className="hidden"
                                  disabled={uploading}
                                  accept=".jpg,.jpeg,.png,.webp,.gif,.mp4,.mov,.m4v,.webm"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    e.target.value = '';
                                    if (file) {
                                      setReplacingAssetId(asset.id);
                                      handleMediaUpload(file, asset.id);
                                    }
                                  }}
                                />
                              </label>
                              {asset.source === 'upload' &&
                                asset.mediaType === 'video' &&
                                uploadLimits?.ffmpegAvailable && (
                                  <button
                                    type="button"
                                    disabled={compressingAssetId === asset.id}
                                    onClick={() => handleCompressVideo(asset)}
                                    className="px-2.5 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-xs text-neutral-200 disabled:opacity-50"
                                  >
                                    {compressingAssetId === asset.id ? '압축 중...' : '용량 압축'}
                                  </button>
                                )}
                              {asset.source === 'upload' && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteMediaConfirm(asset)}
                                  className="px-2.5 py-1.5 rounded-lg bg-red-950/60 hover:bg-red-900/80 text-xs text-red-300"
                                >
                                  삭제
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* TAB 3: 메뉴 관리 */}
            {activeTab === 'menu' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 bg-neutral-950 border border-neutral-800 rounded-xl p-5">
                  <div>
                    <h2 className="text-base font-bold text-yellow-500">상단 메뉴 관리</h2>
                    <p className="text-xs text-neutral-400 mt-1">
                      상단 내비게이션에 표시되는 메뉴 이름, 이동 주소, 순서, 노출 여부를 설정합니다.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={addNavItem}
                      className="px-4 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs sm:text-sm text-white font-semibold"
                    >
                      + 메뉴 추가
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSaveSiteConfig}
                      className="px-5 py-2 rounded-lg bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-xs sm:text-sm disabled:opacity-50"
                    >
                      {saving ? '저장 중...' : '메뉴 저장하기'}
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {[...draft.navItems]
                    .sort((a, b) => a.order - b.order)
                    .map((item, idx, arr) => (
                      <div
                        key={item.id}
                        className="bg-neutral-950 border border-neutral-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center gap-4"
                      >
                        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] text-neutral-400 mb-1">메뉴 이름</label>
                            <input
                              type="text"
                              value={item.name}
                              onChange={(e) => updateNavItem(item.id, { name: e.target.value })}
                              className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-neutral-400 mb-1">
                              이동 경로 (예: /directing 또는 외부 URL)
                            </label>
                            <input
                              type="text"
                              value={item.path}
                              onChange={(e) => updateNavItem(item.id, { path: e.target.value })}
                              className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm text-white"
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-neutral-900 border border-neutral-800 text-xs text-neutral-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={item.visible !== false}
                              onChange={(e) => updateNavItem(item.id, { visible: e.target.checked })}
                              className="accent-yellow-500"
                            />
                            <span>{item.visible !== false ? '노출 중' : '숨김'}</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => moveNavItem(idx, -1)}
                            disabled={idx === 0}
                            className="px-2.5 py-2 rounded-lg border border-neutral-800 text-xs text-neutral-300 hover:text-white disabled:opacity-30"
                          >
                            ▲
                          </button>
                          <button
                            type="button"
                            onClick={() => moveNavItem(idx, 1)}
                            disabled={idx === arr.length - 1}
                            className="px-2.5 py-2 rounded-lg border border-neutral-800 text-xs text-neutral-300 hover:text-white disabled:opacity-30"
                          >
                            ▼
                          </button>
                          <button
                            type="button"
                            onClick={() => removeNavItemConfirm(item)}
                            className="px-3 py-2 rounded-lg bg-red-950/60 hover:bg-red-900/80 text-xs text-red-300"
                          >
                            삭제
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* TAB 4: 사이트 설정 */}
            {activeTab === 'settings' && (
              <div className="space-y-6 max-w-3xl">
                <section className="bg-neutral-950 border border-neutral-800 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-yellow-500">기본 사이트 정보</h2>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSaveSiteConfig}
                      className="px-5 py-2 rounded-lg bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-xs sm:text-sm disabled:opacity-50"
                    >
                      {saving ? '저장 중...' : '설정 저장하기'}
                    </button>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-neutral-300 mb-1">
                        상단 브랜드 로고 문구
                      </label>
                      <input
                        type="text"
                        value={draft.siteSettings.brandLogoText}
                        onChange={(e) =>
                          updateDraft((prev) => ({
                            ...prev,
                            siteSettings: { ...prev.siteSettings, brandLogoText: e.target.value }
                          }))
                        }
                        className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-300 mb-1">
                        브라우저 탭 제목 (페이지 타이틀)
                      </label>
                      <input
                        type="text"
                        value={draft.siteSettings.siteTitle}
                        onChange={(e) =>
                          updateDraft((prev) => ({
                            ...prev,
                            siteSettings: { ...prev.siteSettings, siteTitle: e.target.value }
                          }))
                        }
                        className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-300 mb-1">
                        사이트 설명 (검색·공유용 설명 문구)
                      </label>
                      <textarea
                        rows={3}
                        value={draft.siteSettings.siteDescription}
                        onChange={(e) =>
                          updateDraft((prev) => ({
                            ...prev,
                            siteSettings: { ...prev.siteSettings, siteDescription: e.target.value }
                          }))
                        }
                        className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                      />
                    </div>
                  </div>
                </section>

                <section id="admin-password-section" className="bg-neutral-950 border border-neutral-800 rounded-xl p-5 space-y-4">
                  <h2 className="text-base font-bold text-yellow-500">관리자 비밀번호 및 보안 설정</h2>
                  {authStatus.envConfigured ? (
                    <div className="p-4 rounded-xl bg-neutral-900 border border-neutral-800 text-xs text-neutral-300 space-y-2 leading-relaxed">
                      <p>
                        현재 관리자 비밀번호는 서버 환경 변수 <code className="text-yellow-400">ADMIN_PASSWORD</code>로 안전하게 관리되고 있습니다.
                      </p>
                      <p className="text-neutral-400">
                        비밀번호를 변경하려면 배포 또는 실행 환경의 비밀 설정(Secrets / Environment Variables)에서 <code className="text-yellow-400">ADMIN_PASSWORD</code> 값을 수정한 뒤 서버를 재시작해 주세요.
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleChangePasswordSubmit} className="space-y-4">
                      <div className="p-3.5 rounded-xl bg-neutral-900/70 border border-neutral-800 text-xs text-neutral-400 leading-relaxed">
                        현재 서버 DB에 암호화되어 저장된 관리자 비밀번호를 사용 중입니다. 아래에서 언제든 새 비밀번호로 수정할 수 있으며, 환경 변수 <code className="text-yellow-400">ADMIN_PASSWORD</code>가 설정된 경우에는 환경 변수 값이 우선 적용됩니다.
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-neutral-300 mb-1">현재 비밀번호</label>
                        <input
                          type="password"
                          value={currentPw}
                          onChange={(e) => setCurrentPw(e.target.value)}
                          autoComplete="current-password"
                          className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">새 비밀번호 (4자 이상, 8자 이상 권장)</label>
                          <input
                            type="password"
                            value={newPw}
                            onChange={(e) => setNewPw(e.target.value)}
                            autoComplete="new-password"
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">새 비밀번호 확인</label>
                          <input
                            type="password"
                            value={newPwConfirm}
                            onChange={(e) => setNewPwConfirm(e.target.value)}
                            autoComplete="new-password"
                            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
                          />
                        </div>
                      </div>
                      <button
                        type="submit"
                        className="px-5 py-2.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white text-sm font-semibold"
                      >
                        비밀번호 변경하기
                      </button>
                    </form>
                  )}
                </section>
              </div>
            )}
          </>
        )}
      </main>

      {/* Modals */}
      {editingProject && (
        <AdminProjectEditor
          project={editingProject}
          isNew={isCreatingProject}
          saving={saving}
          onSave={handleSaveProject}
          onCancel={() => {
            setEditingProject(null);
            setIsCreatingProject(false);
          }}
          onOpenMediaPicker={(accept, onSelect) => openPicker(accept, onSelect)}
        />
      )}

      <MediaPickerModal
        isOpen={mediaPickerState.isOpen}
        acceptType={mediaPickerState.accept}
        onSelect={mediaPickerState.onSelect}
        onClose={() => setMediaPickerState((prev) => ({ ...prev, isOpen: false }))}
        onSessionExpired={handleSessionExpired}
      />

      <ConfirmModal
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        description={confirmDialog.description}
        confirmLabel={confirmDialog.confirmLabel}
        onConfirm={confirmDialog.onConfirm}
        onCancel={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* 저장 전 미리보기 모달 */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-[140] bg-black flex flex-col">
          <div className="bg-neutral-950 border-b border-yellow-500/40 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3">
              <span className="px-2.5 py-1 rounded bg-yellow-500 text-black text-xs font-bold">
                저장 전 미리보기
              </span>
              <label className="flex items-center gap-2 text-xs text-neutral-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={previewIncludePrivate}
                  onChange={(e) => setPreviewIncludePrivate(e.target.checked)}
                  className="accent-yellow-500"
                />
                <span>비공개 작품 포함해서 보기</span>
              </label>
            </div>
            <div className="flex items-center gap-2">
              {hasUnsavedDraft && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={async () => {
                    await handleSaveSiteConfig();
                    setShowPreviewModal(false);
                  }}
                  className="px-4 py-1.5 rounded-lg bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-xs"
                >
                  이대로 저장하기
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="px-4 py-1.5 rounded-lg border border-neutral-700 text-white text-xs hover:border-neutral-500"
              >
                미리보기 닫기
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto relative bg-black">
            <Navbar navItems={draft.navItems} brandLogoText={draft.siteSettings.brandLogoText} embedded />
            <Home
              projects={draft.projects}
              director={draft.director}
              hero={draft.hero}
              homeSections={draft.homeSections}
              previewMode={previewIncludePrivate}
            />
            <Footer director={draft.director} footer={draft.footer} />
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
