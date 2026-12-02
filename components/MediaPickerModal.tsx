import React, { useState, useEffect } from 'react';
import { MediaAsset, UploadLimits } from '../types';
import { fetchMediaAssets, fetchUploadLimits, uploadMediaChunked, ApiError } from '../utils/api';
import { formatImageUrl } from '../utils/imageHelper';

interface MediaPickerModalProps {
  isOpen: boolean;
  acceptType: 'image' | 'video' | 'all';
  onSelect: (url: string) => void;
  onClose: () => void;
  onSessionExpired: (msg: string) => void;
}

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const MediaPickerModal: React.FC<MediaPickerModalProps> = ({
  isOpen,
  acceptType,
  onSelect,
  onClose,
  onSessionExpired
}) => {
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [limits, setLimits] = useState<UploadLimits | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stageText, setStageText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'image' | 'video'>(acceptType);

  useEffect(() => {
    setFilter(acceptType);
  }, [acceptType]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const load = async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const [loadedAssets, loadedLimits] = await Promise.all([
          fetchMediaAssets(),
          fetchUploadLimits()
        ]);
        if (!active) return;
        setAssets(loadedAssets);
        setLimits(loadedLimits);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          onSessionExpired(err.message);
          return;
        }
        setErrorMsg(err instanceof Error ? err.message : '미디어 목록을 불러오지 못했습니다.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [isOpen, onSessionExpired]);

  if (!isOpen) return null;

  const handleQuickUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    const ext = `.${file.name.split('.').pop()?.toLowerCase() || ''}`;
    const isImg = limits?.allowedImageExtensions.includes(ext);
    const isVid = limits?.allowedVideoExtensions.includes(ext);

    if (!isImg && !isVid) {
      setErrorMsg('지원하지 않는 파일 형식입니다. 이미지(JPG, PNG, WEBP, GIF) 또는 영상(MP4, MOV, M4V, WEBM)을 선택해 주세요.');
      return;
    }
    if (acceptType === 'image' && !isImg) {
      setErrorMsg('이미지 파일(JPG, PNG, WEBP, GIF)만 선택할 수 있습니다.');
      return;
    }
    if (acceptType === 'video' && !isVid) {
      setErrorMsg('영상 파일(MP4, MOV, M4V, WEBM)만 선택할 수 있습니다.');
      return;
    }

    const maxBytes = isImg ? limits?.imageMaxBytes : limits?.videoMaxBytes;
    if (maxBytes && file.size > maxBytes) {
      setErrorMsg(`파일 크기가 허용 최대 용량(${formatBytes(maxBytes)})을 초과했습니다.`);
      return;
    }

    setUploading(true);
    setProgress(0);
    setStageText('업로드 준비 중...');
    try {
      const result = await uploadMediaChunked(file, {
        onProgress: (pct, stage) => {
          setProgress(pct);
          setStageText(stage);
        }
      });
      setAssets((prev) => [result.asset, ...prev]);
      onSelect(result.asset.url);
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired(err.message);
        return;
      }
      setErrorMsg(err instanceof Error ? err.message : '파일 업로드에 실패했습니다.');
    } finally {
      setUploading(false);
    }
  };

  const filteredAssets = assets.filter((a) => (filter === 'all' ? true : a.mediaType === filter));

  return (
    <div className="fixed inset-0 z-[150] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-neutral-950 border border-neutral-800 rounded-xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-800">
          <div>
            <h3 className="text-base font-bold text-white">미디어 보관함에서 선택</h3>
            <p className="text-xs text-neutral-400 mt-0.5">
              이미 업로드된 파일을 선택하거나 새 파일을 바로 올릴 수 있습니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-neutral-400 hover:text-white px-2.5 py-1.5 rounded-lg border border-neutral-800 text-xs"
          >
            닫기
          </button>
        </div>

        <div className="px-5 py-3 bg-neutral-900/60 border-b border-neutral-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {(['all', 'image', 'video'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilter(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  filter === t
                    ? 'bg-yellow-500 text-black'
                    : 'bg-neutral-900 text-neutral-300 border border-neutral-800 hover:border-neutral-700'
                }`}
              >
                {t === 'all' ? '전체' : t === 'image' ? '이미지' : '영상'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-yellow-500 hover:bg-yellow-400 text-black text-xs font-bold transition-colors">
              <i className="fas fa-upload"></i>
              <span>{uploading ? '업로드 중...' : '새 파일 바로 업로드'}</span>
              <input
                type="file"
                className="hidden"
                disabled={uploading}
                accept={
                  acceptType === 'image'
                    ? '.jpg,.jpeg,.png,.webp,.gif'
                    : acceptType === 'video'
                    ? '.mp4,.mov,.m4v,.webm'
                    : '.jpg,.jpeg,.png,.webp,.gif,.mp4,.mov,.m4v,.webm'
                }
                onChange={handleQuickUpload}
              />
            </label>
          </div>
        </div>

        {limits && (
          <div className="px-5 py-2 bg-neutral-900/30 border-b border-neutral-800/70 text-[11px] text-neutral-400">
            허용 형식: 이미지(JPG, PNG, WEBP, GIF · 최대 {limits.imageMaxBytes ? formatBytes(limits.imageMaxBytes) : '설정 필요'}) /
            영상(MP4, MOV, M4V, WEBM · 최대 {limits.videoMaxBytes ? formatBytes(limits.videoMaxBytes) : '설정 필요'})
          </div>
        )}

        {uploading && (
          <div className="px-5 py-3 bg-yellow-500/10 border-b border-yellow-500/30">
            <div className="flex justify-between text-xs text-yellow-400 mb-1.5">
              <span>{stageText}</span>
              <span>{progress}%</span>
            </div>
            <div className="w-full h-2 bg-neutral-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-yellow-500 transition-all duration-200"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="mx-5 mt-3 p-3 rounded-lg bg-red-950/70 border border-red-700/60 text-red-200 text-xs">
            {errorMsg}
          </div>
        )}

        <div className="p-5 overflow-y-auto flex-1">
          {loading ? (
            <div className="py-16 text-center text-neutral-400 text-sm">미디어 목록을 불러오는 중입니다...</div>
          ) : filteredAssets.length === 0 ? (
            <div className="py-16 text-center text-neutral-500 text-sm">표시할 미디어 파일이 없습니다.</div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {filteredAssets.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    onSelect(asset.url);
                    onClose();
                  }}
                  className="group text-left bg-neutral-900 border border-neutral-800 hover:border-yellow-500 rounded-lg overflow-hidden transition-all flex flex-col"
                >
                  <div className="aspect-video bg-black relative overflow-hidden w-full">
                    {asset.mediaType === 'image' ? (
                      <img
                        src={formatImageUrl(asset.url)}
                        alt={asset.originalName}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <video
                        src={asset.url}
                        muted
                        preload="metadata"
                        className="w-full h-full object-cover"
                      />
                    )}
                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 text-[10px] text-neutral-200">
                      {asset.mediaType === 'image' ? '사진' : '영상'}
                    </span>
                    <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/75 text-[10px] text-neutral-400">
                      {asset.source === 'builtin' ? '기본' : '업로드'}
                    </span>
                  </div>
                  <div className="p-2.5 w-full">
                    <p className="text-xs text-white truncate font-medium">{asset.originalName}</p>
                    <p className="text-[11px] text-neutral-500 mt-0.5">{formatBytes(asset.sizeBytes)}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MediaPickerModal;
