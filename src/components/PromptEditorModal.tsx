import React, {useEffect, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Copy,
  ImagePlus,
  Loader2,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {PromptEntry, PromptStatus, PromptVariation} from '../types/prompt';
import {generateId, saveImageBlob} from '../db/promptDb';
import {useStoredImages} from '../hooks/useStoredImages';
import {Translations} from '../i18n';

interface PromptEditorModalProps {
  initialPrompt: PromptEntry | null;
  ownerId: string;
  mode?: PromptStatus;
  promotingFromReview?: boolean;
  prefill?: {
    title?: string;
    promptText?: string;
  };
  t: Translations;
  onClose: () => void;
  onSave: (entry: PromptEntry) => Promise<void>;
  onDelete?: (promptId: string) => Promise<void>;
}

function createEmptyVariation(
  index: number,
  defaultLabel: string,
  initialText = '',
): PromptVariation {
  return {
    id: generateId('var'),
    label: defaultLabel || `${index}`,
    promptText: initialText,
    imageIds: [null, null, null, null, null],
  };
}

export const PromptEditorModal: React.FC<PromptEditorModalProps> = ({
  initialPrompt,
  ownerId,
  mode = 'published',
  promotingFromReview = false,
  prefill,
  t,
  onClose,
  onSave,
  onDelete,
}) => {
  const isReviewMode = mode === 'review';
  const [title, setTitle] = useState(initialPrompt?.title ?? prefill?.title ?? '');
  const [variations, setVariations] = useState<PromptVariation[]>(() =>
    initialPrompt?.variations.length
      ? initialPrompt.variations.map((v) => ({...v, imageIds: [...v.imageIds]}))
      : [createEmptyVariation(1, t.variationDefaultLabel(1), prefill?.promptText ?? '')],
  );
  const [selectedVarId, setSelectedVarId] = useState<string>(
    initialPrompt?.activeVariationId ||
      initialPrompt?.variations[0]?.id ||
      variations[0]?.id ||
      '',
  );

  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const slotInputRef = useRef<HTMLInputElement | null>(null);
  const targetSlotRef = useRef<number>(0);

  const activeVariation = variations.find((v) => v.id === selectedVarId) ?? variations[0];
  const slotUrls = useStoredImages(activeVariation?.imageIds ?? [null, null, null, null, null]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const updateActiveVariation = (updater: (v: PromptVariation) => PromptVariation) => {
    if (!activeVariation) return;
    setVariations((prev) => prev.map((v) => (v.id === activeVariation.id ? updater(v) : v)));
  };

  const handleFilesForSlots = async (files: FileList | File[], startSlot?: number) => {
    if (!activeVariation) return;
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) return;

    setErrorMsg(null);
    const nextIds = [...activeVariation.imageIds];

    if (typeof startSlot === 'number' && imageFiles.length === 1) {
      setUploadingSlot(startSlot);
      try {
        // Save exact original image Blob untouched
        const id = await saveImageBlob(imageFiles[0]);
        nextIds[startSlot] = id;
        updateActiveVariation((v) => ({...v, imageIds: nextIds}));
      } catch {
        setErrorMsg(t.errSaveImage);
      } finally {
        setUploadingSlot(null);
      }
      return;
    }

    let fileIdx = 0;
    for (let slot = 0; slot < 5 && fileIdx < imageFiles.length; slot++) {
      if (!nextIds[slot]) {
        setUploadingSlot(slot);
        try {
          const id = await saveImageBlob(imageFiles[fileIdx]);
          nextIds[slot] = id;
        } catch {
          setErrorMsg(t.errSaveImage);
        }
        fileIdx++;
      }
    }

    if (fileIdx === 0 && typeof startSlot === 'number') {
      for (let offset = 0; offset < imageFiles.length && startSlot + offset < 5; offset++) {
        const slot = startSlot + offset;
        setUploadingSlot(slot);
        nextIds[slot] = await saveImageBlob(imageFiles[offset]);
      }
    }

    setUploadingSlot(null);
    updateActiveVariation((v) => ({...v, imageIds: nextIds}));
  };

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const pastedFiles: File[] = [];
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) pastedFiles.push(file);
        }
      }
      if (pastedFiles.length > 0) {
        e.preventDefault();
        handleFilesForSlots(pastedFiles);
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  });

  const handleSwapSlots = (idxA: number, idxB: number) => {
    if (!activeVariation || idxB < 0 || idxB > 4) return;
    const next = [...activeVariation.imageIds];
    const tmp = next[idxA];
    next[idxA] = next[idxB];
    next[idxB] = tmp;
    updateActiveVariation((v) => ({...v, imageIds: next}));
  };

  const handleRemoveSlot = (idx: number) => {
    if (!activeVariation) return;
    const next = [...activeVariation.imageIds];
    next[idx] = null;
    updateActiveVariation((v) => ({...v, imageIds: next}));
  };

  const handleAddVariation = () => {
    const newVar = createEmptyVariation(
      variations.length + 1,
      t.variationDefaultLabel(variations.length + 1),
    );
    setVariations((prev) => [...prev, newVar]);
    setSelectedVarId(newVar.id);
  };

  const handleDuplicateVariation = () => {
    if (!activeVariation) return;
    const copy: PromptVariation = {
      ...activeVariation,
      id: generateId('var'),
      label: `${activeVariation.label} (Copy)`,
      imageIds: [...activeVariation.imageIds],
    };
    setVariations((prev) => [...prev, copy]);
    setSelectedVarId(copy.id);
  };

  const handleDeleteVariation = (id: string) => {
    if (variations.length <= 1) return;
    const filtered = variations.filter((v) => v.id !== id);
    setVariations(filtered);
    if (selectedVarId === id) {
      setSelectedVarId(filtered[0].id);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg(t.errTitleRequired);
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      const now = Date.now();
      const entry: PromptEntry = {
        id: initialPrompt?.id ?? generateId('prompt'),
        ownerId: initialPrompt?.ownerId ?? ownerId,
        title: title.trim(),
        status: isReviewMode ? 'review' : 'published',
        isFavorite: initialPrompt?.isFavorite ?? false,
        copyCount: initialPrompt?.copyCount ?? 0,
        activeVariationId: variations.some((v) => v.id === selectedVarId)
          ? selectedVarId
          : variations[0].id,
        variations,
        createdAt: initialPrompt?.createdAt ?? now,
        updatedAt: now,
      };

      await onSave(entry);
      onClose();
    } catch {
      setErrorMsg(t.errSavePrompt);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 dark:bg-[#020612]/80 p-3 sm:p-6 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="nova-modal flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-sky-200/60 px-6 py-4 dark:border-sky-400/15">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {isReviewMode
                ? initialPrompt
                  ? t.reviewEditorTitleEdit
                  : t.reviewEditorTitleNew
                : promotingFromReview
                  ? t.reviewPromoteBtn
                  : initialPrompt
                    ? t.editorTitleEdit
                    : t.editorTitleNew}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              {isReviewMode
                ? t.reviewEditorSubtitle
                : promotingFromReview
                  ? t.reviewPromoteSubtitle
                  : t.editorSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-sky-500/10 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 space-y-6 overflow-y-auto p-6">
          {errorMsg && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-700 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          {/* Prompt Name ONLY */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t.promptNameLabel}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.promptNamePlaceholder}
              className="nova-inset w-full rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          <div className="h-px bg-sky-200/60 dark:bg-sky-400/15" />

          {/* Variations Manager */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t.variationsHeading(variations.length)}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">{t.variationsSubheading}</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDuplicateVariation}
                  className="nova-btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>{t.duplicateVariation}</span>
                </button>
                <button
                  type="button"
                  onClick={handleAddVariation}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/12 px-3 py-1.5 text-xs font-medium text-sky-700 hover:bg-sky-500/20 dark:border-sky-400/30 dark:text-sky-300 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{t.addVariation}</span>
                </button>
              </div>
            </div>

            {/* Variation Tabs */}
            <div className="nova-inset flex flex-wrap items-center gap-1.5 rounded-xl p-1.5">
              {variations.map((v, idx) => {
                const isSelected = v.id === activeVariation?.id;
                const filledCount = v.imageIds.filter(Boolean).length;
                return (
                  <div
                    key={v.id}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs transition-all ${
                      isSelected
                        ? 'nova-btn-primary font-semibold'
                        : 'text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-sky-500/10 dark:hover:text-slate-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedVarId(v.id)}
                      className="flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <span>{v.label || t.variationDefaultLabel(idx + 1)}</span>
                      <span
                        className={`font-mono text-[10px] tabular-nums ${
                          isSelected ? 'text-white/90' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        ({filledCount}/5)
                      </span>
                    </button>
                    {variations.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteVariation(v.id)}
                        title={t.deletePrompt}
                        className={`rounded p-0.5 transition-colors cursor-pointer ${
                          isSelected
                            ? 'text-white/80 hover:bg-white/20 hover:text-white'
                            : 'text-slate-500 hover:text-red-500'
                        }`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {activeVariation && (
              <div className="nova-inset space-y-4 rounded-xl p-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t.variationNameLabel}
                  </label>
                  <input
                    type="text"
                    value={activeVariation.label}
                    onChange={(e) =>
                      updateActiveVariation((v) => ({...v, label: e.target.value}))
                    }
                    placeholder={t.variationNamePlaceholder}
                    className="nova-inset w-full rounded-xl px-3 py-2 text-sm text-slate-900 focus:border-sky-400 focus:outline-none dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t.promptTextLabel}
                  </label>
                  <textarea
                    rows={4}
                    dir="auto"
                    value={activeVariation.promptText}
                    onChange={(e) =>
                      updateActiveVariation((v) => ({...v, promptText: e.target.value}))
                    }
                    placeholder={t.promptTextPlaceholder}
                    className="nova-inset w-full rounded-xl px-3.5 py-2.5 font-mono text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-sky-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
                  />
                </div>

                {/* 5-Slot LTR Original Image Dropzone (hidden in Review mode) */}
                {!isReviewMode && (
                <div className="space-y-2.5 pt-1">
                  <div className="space-y-1">
                    <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      {t.imagesHeading}
                    </span>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{t.imagesHint}</p>
                    <p className="inline-block rounded-lg border border-sky-400/35 bg-sky-500/10 px-2.5 py-1 text-[11px] font-medium text-sky-700 dark:text-sky-300">
                      {t.imagesAspectRatioTip}
                    </p>
                  </div>

                  <div
                    dir="ltr"
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDraggingOver(true);
                    }}
                    onDragLeave={() => setIsDraggingOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDraggingOver(false);
                      if (e.dataTransfer.files.length > 0) {
                        handleFilesForSlots(e.dataTransfer.files);
                      }
                    }}
                    className={`grid grid-cols-2 gap-3 rounded-xl border-2 border-dashed p-3 transition-colors sm:grid-cols-5 ${
                      isDraggingOver
                        ? 'border-sky-400 bg-sky-500/12'
                        : 'border-sky-300/60 bg-white/55 dark:border-sky-400/20 dark:bg-[#050c1a]/70'
                    }`}
                  >
                    {[0, 1, 2, 3, 4].map((slotIdx) => {
                      const url = slotUrls[slotIdx];
                      const isBusy = uploadingSlot === slotIdx;
                      return (
                        <div
                          key={slotIdx}
                          className="nova-inset group relative flex aspect-[4/3] flex-col items-center justify-center overflow-hidden rounded-lg"
                        >
                          {url ? (
                            <>
                              <img
                                src={url}
                                alt={t.slotImageLabel(slotIdx + 1)}
                                className="h-full w-full object-cover"
                              />
                              <div className="absolute inset-0 flex flex-col justify-between bg-slate-950/60 p-1.5 opacity-0 transition-opacity group-hover:opacity-100">
                                <div className="flex items-center justify-between">
                                  <span className="rounded bg-black/70 px-1.5 py-0.5 font-mono text-[10px] text-sky-300 tabular-nums">
                                    #{slotIdx + 1}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveSlot(slotIdx)}
                                    className="rounded bg-red-500/85 p-1 text-white hover:bg-red-500 cursor-pointer"
                                    title={t.removeImage}
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </div>
                                <div className="flex items-center justify-between gap-1">
                                  <button
                                    type="button"
                                    disabled={slotIdx === 0}
                                    onClick={() => handleSwapSlots(slotIdx, slotIdx - 1)}
                                    className="rounded bg-black/70 p-1 text-slate-200 disabled:opacity-30 hover:bg-black cursor-pointer"
                                    title={t.moveLeft}
                                  >
                                    <ArrowLeft className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      targetSlotRef.current = slotIdx;
                                      slotInputRef.current?.click();
                                    }}
                                    className="rounded bg-black/70 px-2 py-0.5 text-[10px] text-slate-100 hover:bg-black cursor-pointer"
                                  >
                                    {t.changeImage}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={slotIdx === 4}
                                    onClick={() => handleSwapSlots(slotIdx, slotIdx + 1)}
                                    className="rounded bg-black/70 p-1 text-slate-200 disabled:opacity-30 hover:bg-black cursor-pointer"
                                    title={t.moveRight}
                                  >
                                    <ArrowRight className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                targetSlotRef.current = slotIdx;
                                slotInputRef.current?.click();
                              }}
                              className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-slate-500 transition-colors hover:bg-sky-500/10 hover:text-sky-600 dark:text-slate-400 dark:hover:text-sky-300 cursor-pointer"
                            >
                              {isBusy ? (
                                <Loader2 className="h-5 w-5 animate-spin text-sky-500" />
                              ) : (
                                <ImagePlus className="h-5 w-5" />
                              )}
                              <span className="font-mono text-[11px] tabular-nums">
                                {t.slotImageLabel(slotIdx + 1)}
                              </span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <input
                    ref={slotInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        handleFilesForSlots(e.target.files, targetSlotRef.current);
                      }
                      e.target.value = '';
                    }}
                  />

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        targetSlotRef.current = 0;
                        slotInputRef.current?.click();
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-600 hover:text-sky-500 dark:text-sky-400 dark:hover:text-sky-300 cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>{t.pickMultipleImages}</span>
                    </button>
                  </div>
                </div>
                )}
              </div>
            )}
          </div>
        </form>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sky-200/60 bg-sky-50/45 px-6 py-4 dark:border-sky-400/15 dark:bg-[#060d1c]/70">
          <div>
            {initialPrompt && onDelete && (
              confirmDelete ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-red-600 dark:text-red-300">
                    {t.confirmDeleteQuestion}
                  </span>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => setConfirmDelete(false)}
                    className="nova-btn-ghost rounded-xl px-3 py-1.5 text-xs font-medium cursor-pointer"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={async () => {
                      setDeleting(true);
                      try {
                        await onDelete(initialPrompt.id);
                      } finally {
                        setDeleting(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{t.confirmDeleteYes}</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs font-medium text-red-600 transition-colors hover:bg-red-500/20 dark:text-red-300 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t.deletePrompt}</span>
                </button>
              )
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="nova-btn-ghost rounded-xl px-4 py-2 text-xs font-medium transition-all cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="button"
              disabled={saving || deleting}
              onClick={handleSubmit}
              className="nova-btn-primary rounded-xl px-5 py-2 text-xs font-semibold transition-all disabled:opacity-50 cursor-pointer"
            >
              {saving ? t.saving : t.saveOffline}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
