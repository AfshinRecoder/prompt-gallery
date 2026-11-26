import React, {useEffect, useRef, useState} from 'react';
import {ImagePlus, Link2, Loader2, Sparkles, Trash2, Upload, X} from 'lucide-react';
import {InspirationItem} from '../types/prompt';
import {generateId, saveImageBlob} from '../db/promptDb';
import {useStoredImages} from '../hooks/useStoredImages';
import {Translations} from '../i18n';

interface InspirationEditorModalProps {
  initialItem: InspirationItem | null;
  ownerId: string;
  t: Translations;
  onClose: () => void;
  onSave: (item: InspirationItem) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

export const InspirationEditorModal: React.FC<InspirationEditorModalProps> = ({
  initialItem,
  ownerId,
  t,
  onClose,
  onSave,
  onDelete,
}) => {
  const [imageId, setImageId] = useState<string | null>(initialItem?.imageId ?? null);
  const [caption, setCaption] = useState<string>(initialItem?.caption ?? '');
  const [rawIdea, setRawIdea] = useState<string>(initialItem?.rawIdea ?? '');
  const [sourceLink, setSourceLink] = useState<string>(initialItem?.sourceLink ?? '');

  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl] = useStoredImages([imageId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleImageFile = async (files: FileList | File[]) => {
    const imgFile = Array.from(files).find((f) => f.type.startsWith('image/'));
    if (!imgFile) return;

    setErrorMsg(null);
    setUploadingImage(true);
    try {
      const savedId = await saveImageBlob(imgFile);
      setImageId(savedId);
    } catch {
      setErrorMsg(t.errSaveImage);
    } finally {
      setUploadingImage(false);
    }
  };

  const handlePaste = async (e: React.ClipboardEvent) => {
    const items = Array.from(e.clipboardData.items);
    const imageFiles: File[] = [];
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const f = item.getAsFile();
        if (f) imageFiles.push(f);
      }
    }
    if (imageFiles.length > 0) {
      e.preventDefault();
      await handleImageFile(imageFiles);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageId && !caption.trim() && !rawIdea.trim()) {
      setErrorMsg(t.inspErrEmptyItem);
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      const now = Date.now();
      const entry: InspirationItem = {
        id: initialItem?.id ?? generateId('insp'),
        ownerId: initialItem?.ownerId ?? ownerId,
        imageId,
        caption: caption.trim(),
        rawIdea: rawIdea.trim(),
        sourceLink: sourceLink.trim(),
        createdAt: initialItem?.createdAt ?? now,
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

  const handleDeleteCurrent = async () => {
    if (!initialItem || !onDelete) return;
    setDeleting(true);
    try {
      await onDelete(initialItem.id);
      onClose();
    } catch {
      setErrorMsg(t.errSavePrompt);
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 dark:bg-[#020612]/80 p-4 backdrop-blur-md"
      onClick={onClose}
      onPaste={handlePaste}
    >
      <div
        className="nova-modal flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-sky-200/60 px-6 py-4 dark:border-sky-400/15">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-500/15 text-sky-600 dark:text-sky-300">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {initialItem ? t.inspEditorTitleEdit : t.inspEditorTitleNew}
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                {t.inspEditorSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-sky-500/10 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-5">
          {errorMsg && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-700 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          {/* Reference Image Upload */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t.inspImageLabel}
              </label>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {t.inspImageDropHint}
              </span>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingOver(true);
              }}
              onDragLeave={() => setIsDraggingOver(false)}
              onDrop={async (e) => {
                e.preventDefault();
                setIsDraggingOver(false);
                await handleImageFile(e.dataTransfer.files);
              }}
              className={`relative overflow-hidden rounded-xl border-2 border-dashed transition-colors ${
                isDraggingOver
                  ? 'border-sky-400 bg-sky-500/12'
                  : 'border-sky-300/60 bg-white/50 dark:border-sky-400/20 dark:bg-[#050c1a]/70'
              }`}
            >
              {previewUrl ? (
                <div className="relative flex flex-col sm:flex-row items-center gap-4 p-3">
                  <div className="relative aspect-[4/3] w-full sm:w-56 shrink-0 overflow-hidden rounded-lg bg-sky-100/60 dark:bg-black/40">
                    <img
                      src={previewUrl}
                      alt={caption || 'Inspiration'}
                      className="h-full w-full object-cover"
                    />
                    {uploadingImage && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                        <Loader2 className="h-5 w-5 animate-spin text-sky-400" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="nova-btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>{t.changeImage}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setImageId(null)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-500/20 dark:text-red-300 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>{t.removeImage}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full flex-col items-center justify-center gap-2 px-4 py-8 text-slate-500 transition-colors hover:text-sky-600 dark:text-slate-400 dark:hover:text-sky-300 cursor-pointer"
                >
                  {uploadingImage ? (
                    <Loader2 className="h-6 w-6 animate-spin text-sky-500" />
                  ) : (
                    <ImagePlus className="h-6 w-6 text-sky-500" />
                  )}
                  <span className="text-xs font-medium">{t.inspSelectImageBtn}</span>
                </button>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  if (e.target.files?.length) {
                    await handleImageFile(e.target.files);
                    e.target.value = '';
                  }
                }}
              />
            </div>
          </div>

          {/* Short Caption */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.inspCaptionLabel}
            </label>
            <input
              type="text"
              dir="auto"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder={t.inspCaptionPlaceholder}
              className="nova-inset w-full rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          {/* Raw Idea */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.inspRawIdeaLabel}
            </label>
            <textarea
              dir="auto"
              rows={4}
              value={rawIdea}
              onChange={(e) => setRawIdea(e.target.value)}
              placeholder={t.inspRawIdeaPlaceholder}
              className="nova-inset w-full rounded-xl px-3.5 py-2.5 text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-sky-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          {/* Source / Link */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <Link2 className="h-3.5 w-3.5 text-sky-500 dark:text-sky-400" />
              <span>{t.inspSourceLabel}</span>
            </label>
            <input
              type="text"
              dir="ltr"
              value={sourceLink}
              onChange={(e) => setSourceLink(e.target.value)}
              placeholder={t.inspSourcePlaceholder}
              className="nova-inset w-full rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sky-200/60 pt-4 dark:border-sky-400/15">
            <div>
              {initialItem && onDelete && (
                confirmDelete ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-red-600 dark:text-red-300">
                      {t.inspConfirmDeleteQuestion}
                    </span>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      disabled={deleting}
                      className="nova-btn-ghost rounded-xl px-2.5 py-1.5 text-xs cursor-pointer"
                    >
                      {t.cancel}
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteCurrent}
                      disabled={deleting}
                      className="inline-flex items-center gap-1 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50 cursor-pointer"
                    >
                      {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      <span>{t.confirmDeleteYes}</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs font-medium text-red-700 transition-colors hover:bg-red-500/20 dark:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{t.deletePrompt}</span>
                  </button>
                )
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="nova-btn-ghost rounded-xl px-4 py-2 text-xs font-medium cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={saving || deleting}
                className="nova-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2 text-xs font-semibold transition-all disabled:opacity-50 cursor-pointer"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{saving ? t.saving : t.saveOffline}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
