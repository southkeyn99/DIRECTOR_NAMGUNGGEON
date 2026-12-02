import React, { useState, useEffect } from 'react';
import {
  Project,
  ProjectCategory,
  AwardItem,
  CreditSection,
  CreditEntry
} from '../types';
import { formatImageUrl } from '../utils/imageHelper';
import { getEmbedUrl } from '../utils/videoHelper';

interface AdminProjectEditorProps {
  project: Project | null;
  isNew: boolean;
  saving: boolean;
  onSave: (project: Project) => void;
  onCancel: () => void;
  onOpenMediaPicker: (
    accept: 'image' | 'video',
    onSelect: (url: string) => void
  ) => void;
}

const CATEGORY_OPTIONS: { value: ProjectCategory; label: string }[] = [
  { value: ProjectCategory.DIRECTING, label: 'Directing (연출)' },
  { value: ProjectCategory.AI_FILM, label: 'AI Film (AI 영화)' },
  { value: ProjectCategory.CINEMATOGRAPHY, label: 'Cinematography (촬영)' },
  { value: ProjectCategory.COMMERCIAL, label: 'Commercial (광고·커머셜)' },
  { value: ProjectCategory.PRODUCING, label: 'AD & Producing (조연출·프로듀싱)' }
];

const normalizeAwardItem = (item: string | AwardItem): AwardItem => {
  if (typeof item === 'string') {
    return { text: item, isFestival: false, isAward: false };
  }
  return {
    text: item.text || '',
    link: item.link || '',
    suffixText: item.suffixText || '',
    suffixLink: item.suffixLink || '',
    isFestival: Boolean(item.isFestival),
    isAward: Boolean(item.isAward)
  };
};

const AdminProjectEditor: React.FC<AdminProjectEditorProps> = ({
  project,
  isNew,
  saving,
  onSave,
  onCancel,
  onOpenMediaPicker
}) => {
  const [draft, setDraft] = useState<Project>(() =>
    project
      ? { ...project }
      : {
          id: '',
          category: ProjectCategory.DIRECTING,
          title: '',
          titleEn: '',
          year: String(new Date().getFullYear()),
          role: 'Director / Writer',
          genre: 'Drama',
          runtime: '',
          aspectRatio: '',
          posterUrl: '',
          videoUrl: '',
          videoPosterUrl: '',
          link: '',
          synopsis: '',
          description: '',
          stillPhotos: [],
          awardsList: [],
          credits: [],
          isAI: false,
          isFeature: false,
          isPublic: true,
          isFeaturedOnHome: false
        }
  );
  const [newStillUrl, setNewStillUrl] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (project) {
      setDraft({ ...project });
    }
  }, [project]);

  const awards: AwardItem[] = (draft.awardsList || []).map(normalizeAwardItem);
  const stillPhotos: string[] = draft.stillPhotos || [];
  const credits: CreditSection[] = draft.credits || [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim()) {
      setValidationError('작품 제목을 입력해 주세요.');
      return;
    }
    if (!draft.year.trim()) {
      setValidationError('제작 연도를 입력해 주세요.');
      return;
    }
    if (!draft.role.trim()) {
      setValidationError('참여 역할을 입력해 주세요.');
      return;
    }
    setValidationError(null);

    const cleanedAwards = awards
      .filter((a) => a.text.trim() !== '')
      .map((a) => {
        const cleaned: AwardItem = { text: a.text.trim() };
        if (a.link?.trim()) cleaned.link = a.link.trim();
        if (a.suffixText?.trim()) cleaned.suffixText = a.suffixText.trim();
        if (a.suffixLink?.trim()) cleaned.suffixLink = a.suffixLink.trim();
        if (a.isFestival) cleaned.isFestival = true;
        if (a.isAward) cleaned.isAward = true;
        return cleaned;
      });

    const cleanedCredits = credits
      .filter((sec) => sec.title.trim() !== '' || sec.groups.length > 0)
      .map((sec) => ({
        title: sec.title.trim() || '크레딧',
        groups: sec.groups
          .map((grp) => grp.filter((entry) => entry.names.trim() !== '' || (entry.role || '').trim() !== ''))
          .filter((grp) => grp.length > 0)
      }))
      .filter((sec) => sec.groups.length > 0);

    onSave({
      ...draft,
      title: draft.title.trim(),
      titleEn: draft.titleEn?.trim() || undefined,
      year: draft.year.trim(),
      role: draft.role.trim(),
      genre: draft.genre?.trim() || undefined,
      runtime: draft.runtime?.trim() || undefined,
      aspectRatio: draft.aspectRatio?.trim() || undefined,
      posterUrl: draft.posterUrl?.trim() || undefined,
      videoUrl: draft.videoUrl?.trim() || undefined,
      videoPosterUrl: draft.videoPosterUrl?.trim() || undefined,
      link: draft.link?.trim() || undefined,
      synopsis: draft.synopsis?.trim() || undefined,
      description: draft.description?.trim() || undefined,
      stillPhotos: stillPhotos.map((s) => s.trim()).filter(Boolean),
      awardsList: cleanedAwards,
      credits: cleanedCredits
    });
  };

  const updateAward = (idx: number, patch: Partial<AwardItem>) => {
    const next = awards.map((item, i) => (i === idx ? { ...item, ...patch } : item));
    setDraft({ ...draft, awardsList: next });
  };

  const addAward = () => {
    setDraft({
      ...draft,
      awardsList: [...awards, { text: '', isFestival: true, isAward: false }]
    });
  };

  const removeAward = (idx: number) => {
    setDraft({
      ...draft,
      awardsList: awards.filter((_, i) => i !== idx)
    });
  };

  const addStillUrl = (url: string) => {
    const trimmed = url.trim();
    if (!trimmed) return;
    setDraft({ ...draft, stillPhotos: [...stillPhotos, trimmed] });
  };

  const removeStill = (idx: number) => {
    setDraft({
      ...draft,
      stillPhotos: stillPhotos.filter((_, i) => i !== idx)
    });
  };

  const moveStill = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= stillPhotos.length) return;
    const copy = [...stillPhotos];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setDraft({ ...draft, stillPhotos: copy });
  };

  const addCreditSection = () => {
    setDraft({
      ...draft,
      credits: [...credits, { title: '만든 사람들', groups: [[{ role: '', names: '' }]] }]
    });
  };

  const removeCreditSection = (sIdx: number) => {
    setDraft({
      ...draft,
      credits: credits.filter((_, i) => i !== sIdx)
    });
  };

  const updateCreditSectionTitle = (sIdx: number, title: string) => {
    const next = credits.map((sec, i) => (i === sIdx ? { ...sec, title } : sec));
    setDraft({ ...draft, credits: next });
  };

  const addCreditGroup = (sIdx: number) => {
    const next = credits.map((sec, i) =>
      i === sIdx ? { ...sec, groups: [...sec.groups, [{ role: '', names: '' }]] } : sec
    );
    setDraft({ ...draft, credits: next });
  };

  const addCreditEntry = (sIdx: number, gIdx: number) => {
    const next = credits.map((sec, i) =>
      i === sIdx
        ? {
            ...sec,
            groups: sec.groups.map((grp, gi) =>
              gi === gIdx ? [...grp, { role: '', names: '' }] : grp
            )
          }
        : sec
    );
    setDraft({ ...draft, credits: next });
  };

  const updateCreditEntry = (
    sIdx: number,
    gIdx: number,
    eIdx: number,
    patch: Partial<CreditEntry>
  ) => {
    const next = credits.map((sec, i) =>
      i === sIdx
        ? {
            ...sec,
            groups: sec.groups.map((grp, gi) =>
              gi === gIdx
                ? grp.map((entry, ei) => (ei === eIdx ? { ...entry, ...patch } : entry))
                : grp
            )
          }
        : sec
    );
    setDraft({ ...draft, credits: next });
  };

  const removeCreditEntry = (sIdx: number, gIdx: number, eIdx: number) => {
    const next = credits.map((sec, i) =>
      i === sIdx
        ? {
            ...sec,
            groups: sec.groups
              .map((grp, gi) =>
                gi === gIdx ? grp.filter((_, ei) => ei !== eIdx) : grp
              )
              .filter((grp) => grp.length > 0)
          }
        : sec
    );
    setDraft({ ...draft, credits: next });
  };

  return (
    <div className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <form
        onSubmit={handleSubmit}
        className="bg-neutral-950 border border-neutral-800 rounded-xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
      >
        <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-white">
              {isNew ? '새 작품 추가' : `작품 수정: ${project?.title}`}
            </h3>
            <p className="text-xs text-neutral-400 mt-0.5">
              입력한 내용은 저장 즉시 홈페이지와 작품 상세 화면에 반영됩니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="text-neutral-400 hover:text-white px-3 py-1.5 rounded-lg border border-neutral-800 text-xs"
          >
            닫기
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-8 flex-1">
          {validationError && (
            <div className="p-3.5 rounded-lg bg-red-950/70 border border-red-700/60 text-red-200 text-sm">
              {validationError}
            </div>
          )}

          {/* 공개 및 노출 설정 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-neutral-900/60 p-4 rounded-xl border border-neutral-800">
            <label className="flex items-center gap-2.5 text-sm text-neutral-200 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.isPublic !== false}
                onChange={(e) => setDraft({ ...draft, isPublic: e.target.checked })}
                className="w-4 h-4 accent-yellow-500"
              />
              <span>홈페이지 공개</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-neutral-200 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(draft.isFeaturedOnHome)}
                onChange={(e) => setDraft({ ...draft, isFeaturedOnHome: e.target.checked })}
                className="w-4 h-4 accent-yellow-500"
              />
              <span>홈 대표작품 노출</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-neutral-200 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(draft.isAI)}
                onChange={(e) => setDraft({ ...draft, isAI: e.target.checked })}
                className="w-4 h-4 accent-yellow-500"
              />
              <span>AI 영화 배지</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-neutral-200 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(draft.isFeature)}
                onChange={(e) => setDraft({ ...draft, isFeature: e.target.checked })}
                className="w-4 h-4 accent-yellow-500"
              />
              <span>장편 영화 표시</span>
            </label>
          </div>

          {/* 기본 정보 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">카테고리 *</label>
              <select
                value={draft.category}
                onChange={(e) => setDraft({ ...draft, category: e.target.value as ProjectCategory })}
                className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2.5 text-sm text-white focus:border-yellow-500 focus:outline-none"
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">제작 연도 *</label>
              <input
                type="text"
                value={draft.year}
                onChange={(e) => setDraft({ ...draft, year: e.target.value })}
                placeholder="예: 2026 또는 2023-2025"
                className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2.5 text-sm text-white focus:border-yellow-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">작품 제목 (국문) *</label>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="예: 유서 파이널 최종"
                className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2.5 text-sm text-white focus:border-yellow-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">작품 제목 (영문)</label>
              <input
                type="text"
                value={draft.titleEn || ''}
                onChange={(e) => setDraft({ ...draft, titleEn: e.target.value })}
                placeholder="예: The Last Letter : final final"
                className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2.5 text-sm text-white focus:border-yellow-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">참여 역할 *</label>
              <input
                type="text"
                value={draft.role}
                onChange={(e) => setDraft({ ...draft, role: e.target.value })}
                placeholder="예: Director / Writer"
                className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2.5 text-sm text-white focus:border-yellow-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">장르</label>
              <input
                type="text"
                value={draft.genre || ''}
                onChange={(e) => setDraft({ ...draft, genre: e.target.value })}
                placeholder="예: Black Comedy"
                className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2.5 text-sm text-white focus:border-yellow-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">러닝타임</label>
              <input
                type="text"
                value={draft.runtime || ''}
                onChange={(e) => setDraft({ ...draft, runtime: e.target.value })}
                placeholder="예: 12min 51sec"
                className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2.5 text-sm text-white focus:border-yellow-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">화면비</label>
              <input
                type="text"
                value={draft.aspectRatio || ''}
                onChange={(e) => setDraft({ ...draft, aspectRatio: e.target.value })}
                placeholder="예: 2.35:1"
                className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2.5 text-sm text-white focus:border-yellow-500 focus:outline-none"
              />
            </div>
          </div>

          {/* 포스터 및 영상 */}
          <div className="space-y-4 border-t border-neutral-800 pt-6">
            <h4 className="text-sm font-bold text-yellow-500">포스터 및 영상 설정</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-xs font-medium text-neutral-300">포스터 이미지 주소</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={draft.posterUrl || ''}
                    onChange={(e) => setDraft({ ...draft, posterUrl: e.target.value })}
                    placeholder="이미지 URL 또는 Google Drive 링크"
                    className="flex-1 bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white focus:border-yellow-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => onOpenMediaPicker('image', (url) => setDraft((prev) => ({ ...prev, posterUrl: url })))}
                    className="px-3 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-white shrink-0"
                  >
                    사진 선택
                  </button>
                </div>
                {draft.posterUrl && (
                  <img
                    src={formatImageUrl(draft.posterUrl)}
                    alt="포스터 미리보기"
                    className="h-32 w-24 object-cover rounded border border-neutral-800"
                  />
                )}
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-neutral-300">
                  작품 영상 주소 (직접 업로드 / YouTube / Vimeo)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={draft.videoUrl || ''}
                    onChange={(e) => setDraft({ ...draft, videoUrl: e.target.value })}
                    placeholder="/uploads/... 또는 유튜브·비메오 링크"
                    className="flex-1 bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white focus:border-yellow-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => onOpenMediaPicker('video', (url) => setDraft((prev) => ({ ...prev, videoUrl: url })))}
                    className="px-3 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-white shrink-0"
                  >
                    영상 선택
                  </button>
                </div>
                {draft.videoUrl && (
                  <div className="aspect-video w-48 bg-black rounded border border-neutral-800 overflow-hidden">
                    {getEmbedUrl(draft.videoUrl) ? (
                      <iframe
                        src={getEmbedUrl(draft.videoUrl)!}
                        className="w-full h-full"
                        title="영상 미리보기"
                      />
                    ) : (
                      <video src={draft.videoUrl} controls preload="metadata" className="w-full h-full object-cover" />
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-neutral-300">영상 썸네일 이미지 (선택)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={draft.videoPosterUrl || ''}
                    onChange={(e) => setDraft({ ...draft, videoPosterUrl: e.target.value })}
                    placeholder="영상 재생 전 표시될 이미지 주소"
                    className="flex-1 bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white focus:border-yellow-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => onOpenMediaPicker('image', (url) => setDraft((prev) => ({ ...prev, videoPosterUrl: url })))}
                    className="px-3 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-white shrink-0"
                  >
                    사진 선택
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-neutral-300">외부 참고 링크 (선택)</label>
                <input
                  type="text"
                  value={draft.link || ''}
                  onChange={(e) => setDraft({ ...draft, link: e.target.value })}
                  placeholder="예: https://www.youtube.com/..."
                  className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white focus:border-yellow-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* 줄거리 및 기획의도 */}
          <div className="space-y-4 border-t border-neutral-800 pt-6">
            <h4 className="text-sm font-bold text-yellow-500">작품 설명</h4>
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">시놉시스 (줄거리)</label>
              <textarea
                rows={4}
                value={draft.synopsis || ''}
                onChange={(e) => setDraft({ ...draft, synopsis: e.target.value })}
                placeholder="작품 줄거리를 입력해 주세요."
                className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2.5 text-sm text-white focus:border-yellow-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">기획 의도 / 인용 문구 (선택)</label>
              <textarea
                rows={3}
                value={draft.description || ''}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                placeholder="상세 페이지에 별도 표시할 기획 의도나 문구를 입력해 주세요."
                className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2.5 text-sm text-white focus:border-yellow-500 focus:outline-none"
              />
            </div>
          </div>

          {/* 영화제 및 수상 이력 */}
          <div className="space-y-4 border-t border-neutral-800 pt-6">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-yellow-500">영화제 및 수상 이력</h4>
              <button
                type="button"
                onClick={addAward}
                className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-white font-medium"
              >
                + 이력 추가
              </button>
            </div>
            {awards.length === 0 ? (
              <p className="text-xs text-neutral-500">등록된 수상/영화제 이력이 없습니다.</p>
            ) : (
              <div className="space-y-3">
                {awards.map((award, idx) => (
                  <div key={idx} className="p-3.5 bg-neutral-900/70 border border-neutral-800 rounded-lg space-y-2.5">
                    <div className="flex flex-wrap gap-2 items-center">
                      <input
                        type="text"
                        value={award.text}
                        onChange={(e) => updateAward(idx, { text: e.target.value })}
                        placeholder="예: 제 16회 충무로단편독립영화제 편집상"
                        className="flex-1 min-w-[200px] bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-white"
                      />
                      <button
                        type="button"
                        onClick={() => removeAward(idx)}
                        className="px-2.5 py-2 rounded bg-red-950/60 hover:bg-red-900/80 text-red-300 text-xs"
                      >
                        삭제
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={award.link || ''}
                        onChange={(e) => updateAward(idx, { link: e.target.value })}
                        placeholder="연결 링크 (선택)"
                        className="bg-neutral-950 border border-neutral-800 rounded px-3 py-1.5 text-xs text-neutral-200"
                      />
                      <div className="flex items-center gap-4 text-xs text-neutral-300 px-1">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(award.isFestival)}
                            onChange={(e) => updateAward(idx, { isFestival: e.target.checked })}
                            className="accent-yellow-500"
                          />
                          <span>월계관 표시</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(award.isAward)}
                            onChange={(e) => updateAward(idx, { isAward: e.target.checked })}
                            className="accent-yellow-500"
                          />
                          <span>수상 강조(노란색)</span>
                        </label>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 스틸컷 사진 */}
          <div className="space-y-4 border-t border-neutral-800 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-yellow-500">스틸컷 사진 ({stillPhotos.length}장)</h4>
              <button
                type="button"
                onClick={() => onOpenMediaPicker('image', (url) => addStillUrl(url))}
                className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-white font-medium"
              >
                + 보관함에서 스틸컷 추가
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newStillUrl}
                onChange={(e) => setNewStillUrl(e.target.value)}
                placeholder="이미지 URL 직접 붙여넣기"
                className="flex-1 bg-neutral-900 border border-neutral-800 rounded-lg px-3.5 py-2 text-sm text-white"
              />
              <button
                type="button"
                onClick={() => {
                  addStillUrl(newStillUrl);
                  setNewStillUrl('');
                }}
                className="px-4 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-white font-medium"
              >
                추가
              </button>
            </div>
            {stillPhotos.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {stillPhotos.map((url, idx) => (
                  <div key={idx} className="bg-neutral-900 border border-neutral-800 rounded-lg overflow-hidden">
                    <img
                      src={formatImageUrl(url)}
                      alt={`스틸컷 ${idx + 1}`}
                      className="aspect-video w-full object-cover"
                    />
                    <div className="p-2 flex items-center justify-between gap-1 text-[11px]">
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => moveStill(idx, -1)}
                          disabled={idx === 0}
                          className="px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-300 disabled:opacity-30"
                        >
                          ◀
                        </button>
                        <button
                          type="button"
                          onClick={() => moveStill(idx, 1)}
                          disabled={idx === stillPhotos.length - 1}
                          className="px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-300 disabled:opacity-30"
                        >
                          ▶
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeStill(idx)}
                        className="px-2 py-0.5 rounded bg-red-950/70 text-red-300 hover:bg-red-900"
                      >
                        제거
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 크레딧 */}
          <div className="space-y-4 border-t border-neutral-800 pt-6">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-yellow-500">크레딧 (출연·제작진)</h4>
              <button
                type="button"
                onClick={addCreditSection}
                className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-white font-medium"
              >
                + 크레딧 섹션 추가
              </button>
            </div>
            {credits.map((sec, sIdx) => (
              <div key={sIdx} className="p-4 bg-neutral-900/60 border border-neutral-800 rounded-xl space-y-3">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={sec.title}
                    onChange={(e) => updateCreditSectionTitle(sIdx, e.target.value)}
                    placeholder="섹션 제목 (예: 나온 사람들 / 만든 사람들)"
                    className="flex-1 bg-neutral-950 border border-neutral-800 rounded px-3 py-1.5 text-sm text-white font-semibold"
                  />
                  <button
                    type="button"
                    onClick={() => addCreditGroup(sIdx)}
                    className="px-2.5 py-1.5 rounded bg-neutral-800 text-xs text-neutral-200"
                  >
                    + 줄 추가
                  </button>
                  <button
                    type="button"
                    onClick={() => removeCreditSection(sIdx)}
                    className="px-2.5 py-1.5 rounded bg-red-950/60 text-xs text-red-300"
                  >
                    섹션 삭제
                  </button>
                </div>
                <div className="space-y-2">
                  {sec.groups.map((grp, gIdx) => (
                    <div key={gIdx} className="p-2.5 bg-neutral-950 border border-neutral-800/80 rounded-lg space-y-2">
                      {grp.map((entry, eIdx) => (
                        <div key={eIdx} className="flex flex-wrap gap-2 items-center">
                          <input
                            type="text"
                            value={entry.role || ''}
                            onChange={(e) => updateCreditEntry(sIdx, gIdx, eIdx, { role: e.target.value })}
                            placeholder="역할 (예: 각본/감독)"
                            className="w-36 bg-neutral-900 border border-neutral-800 rounded px-2.5 py-1.5 text-xs text-neutral-200"
                          />
                          <input
                            type="text"
                            value={entry.names}
                            onChange={(e) => updateCreditEntry(sIdx, gIdx, eIdx, { names: e.target.value })}
                            placeholder="이름"
                            className="flex-1 min-w-[160px] bg-neutral-900 border border-neutral-800 rounded px-2.5 py-1.5 text-xs text-white"
                          />
                          <button
                            type="button"
                            onClick={() => removeCreditEntry(sIdx, gIdx, eIdx)}
                            className="px-2 py-1 rounded bg-neutral-800 text-neutral-400 hover:text-red-300 text-xs"
                          >
                            삭제
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => addCreditEntry(sIdx, gIdx)}
                        className="text-[11px] text-yellow-500 hover:underline"
                      >
                        + 같은 줄에 항목 추가
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-neutral-800 bg-neutral-950 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-neutral-700 text-neutral-300 hover:text-white text-sm"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-lg bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-sm disabled:opacity-50"
          >
            {saving ? '저장 중...' : '작품 저장하기'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AdminProjectEditor;
