import React, {useEffect, useMemo, useState} from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  Files,
  Image as ImageIcon,
  Pencil,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {PromptEntry} from '../types/prompt';
import {useStoredImages} from '../hooks/useStoredImages';
import {Translations} from '../i18n';

interface PromptLightboxModalProps {
  prompt: PromptEntry;
  initialSlotIndex: number;
  t: Translations;
  onClose: () => void;
  onSelectVariation: (promptId: string, variationId: string) => void;
  onToggleFavorite: (promptId: string) => void;
  onCopyPrompt: (promptId: string) => void;
  onEdit: (prompt: PromptEntry) => void;
  onDuplicate: (prompt: PromptEntry) => void;
  onDelete: (promptId: string) => void;
}

export const PromptLightboxModal: React.FC<PromptLightboxModalProps> = ({
  prompt,
  initialSlotIndex,
  t,
  onClose,
  onSelectVariation,
  onToggleFavorite,
  onCopyPrompt,
  onEdit,
  onDuplicate,
  onDelete,
}) => {
  const activeVariation = useMemo(() => {
    return (
      prompt.variations.find((v) => v.id === prompt.activeVariationId) ?? prompt.variations[0]
    );
  }, [prompt.variations, prompt.activeVariationId]);

  const imageUrls = useStoredImages(activeVariation?.imageIds ?? [null, null, null, null, null]);

  const populatedIndices = useMemo(() => {
    const arr: number[] = [];
    imageUrls.forEach((url, idx) => {
      if (url) arr.push(idx);
    });
    return arr;
  }, [imageUrls]);

  const [slotIndex, setSlotIndex] = useState<number>(initialSlotIndex);
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (populatedIndices.length > 0 && !imageUrls[slotIndex]) {
      setSlotIndex(populatedIndices[0]);
    }
  }, [activeVariation?.id, imageUrls]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (populatedIndices.length > 1) {
        const currentPos = populatedIndices.indexOf(slotIndex);
        if (e.key === 'ArrowRight') {
          const nextPos = (currentPos + 1) % populatedIndices.length;
          setSlotIndex(populatedIndices[nextPos]);
        } else if (e.key === 'ArrowLeft') {
          const prevPos = (currentPos - 1 + populatedIndices.length) % populatedIndices.length;
          setSlotIndex(populatedIndices[prevPos]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, populatedIndices, slotIndex]);

  const copyText = async (text: string) => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onCopyPrompt(prompt.id);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore
    }
  };

  const activeUrl = imageUrls[slotIndex];

  const stepImage = (dir: 1 | -1) => {
    if (populatedIndices.length <= 1) return;
    const pos = populatedIndices.indexOf(slotIndex);
    const nextPos = (pos + dir + populatedIndices.length) % populatedIndices.length;
    setSlotIndex(populatedIndices[nextPos]);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 dark:bg-[#020612]/85 p-3 sm:p-6 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="nova-modal flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl lg:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Visual Gallery Stage */}
        <div className="flex flex-1 flex-col justify-between bg-[#040916] p-4 sm:p-6">
          <div className="flex items-center justify-between gap-2 pb-3">
            <div className="font-mono text-xs text-slate-400 tabular-nums">
              {t.imageCounter(slotIndex + 1, 5)}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-slate-200 hover:bg-sky-500/25 hover:text-white lg:hidden cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Main Image Viewport */}
          <div
            dir="ltr"
            className="relative flex min-h-[280px] flex-1 items-center justify-center overflow-hidden rounded-xl border border-sky-400/15 bg-[#060d1f]"
          >
            {activeUrl ? (
              <img
                src={activeUrl}
                alt={`${prompt.title} - ${slotIndex + 1}`}
                referrerPolicy="no-referrer"
                className="max-h-[58vh] w-auto max-w-full rounded-lg object-contain"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 text-slate-500">
                <ImageIcon className="h-10 w-10" />
                <span className="text-xs">{t.emptySlot}</span>
              </div>
            )}

            {populatedIndices.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => stepImage(-1)}
                  aria-label={t.prevImage}
                  className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-sky-400/25 bg-slate-950/65 text-white backdrop-blur-md transition hover:bg-sky-600/75 cursor-pointer"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => stepImage(1)}
                  aria-label={t.nextImage}
                  className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-sky-400/25 bg-slate-950/65 text-white backdrop-blur-md transition hover:bg-sky-600/75 cursor-pointer"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>

          {/* 5-Slot Thumbnail Strip (LTR 1 -> 5) */}
          <div dir="ltr" className="mt-4 grid grid-cols-5 gap-2.5">
            {[0, 1, 2, 3, 4].map((idx) => {
              const url = imageUrls[idx];
              const isSelected = idx === slotIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!url}
                  onClick={() => setSlotIndex(idx)}
                  className={`relative aspect-[4/3] overflow-hidden rounded-lg border transition-all cursor-pointer disabled:cursor-default ${
                    isSelected
                      ? 'border-sky-400 ring-2 ring-sky-400/40'
                      : url
                        ? 'border-white/15 opacity-75 hover:opacity-100'
                        : 'border-white/5 bg-[#0a1326] opacity-40'
                  }`}
                >
                  {url ? (
                    <img
                      src={url}
                      alt={t.slotImageLabel(idx + 1)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center font-mono text-[11px] text-slate-500 tabular-nums">
                      {idx + 1}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Side Inspector */}
        <div className="flex w-full flex-col border-t border-sky-200/60 dark:border-sky-400/15 lg:w-[400px] lg:border-t-0 lg:border-s">
          <div className="flex items-start justify-between gap-3 border-b border-sky-200/60 p-5 dark:border-sky-400/15">
            <div>
              <h2 className="text-base font-semibold leading-snug text-slate-900 dark:text-slate-100">
                {prompt.title}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                <span>{t.variationsCount(prompt.variations.length)}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                  <Eye className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                  <span>{t.copyCountLabel(prompt.copyCount ?? 0)}</span>
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-sky-500/10 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white lg:flex cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto p-5">
            {/* Variation Switcher */}
            <div>
              <span className="mb-2 block text-xs font-medium text-slate-500 dark:text-slate-400">
                {t.savedVariations(prompt.variations.length)}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {prompt.variations.map((v, idx) => {
                  const active = v.id === activeVariation?.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => onSelectVariation(prompt.id, v.id)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                        active ? 'nova-btn-primary font-semibold' : 'nova-btn-ghost'
                      }`}
                    >
                      {v.label || t.variationDefaultLabel(idx + 1)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Prompt Text Box ONLY */}
            {activeVariation && (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t.promptTextLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(activeVariation.promptText.trim())}
                    className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:text-sky-500 dark:text-sky-400 dark:hover:text-sky-300 cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                        <span className="text-emerald-600 dark:text-emerald-400">{t.copied}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>{t.copyFull}</span>
                      </>
                    )}
                  </button>
                </div>
                <pre
                  dir="auto"
                  className="nova-inset whitespace-pre-wrap rounded-xl p-3.5 font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200"
                >
                  {activeVariation.promptText || '—'}
                </pre>
              </div>
            )}
          </div>

          {/* Actions Footer */}
          <div className="border-t border-sky-200/60 bg-sky-50/45 p-4 dark:border-sky-400/15 dark:bg-[#060d1c]/70">
            {confirmDelete ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-red-600 dark:text-red-300">
                  {t.confirmDeleteQuestion}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="nova-btn-ghost rounded-xl px-3 py-1.5 text-xs cursor-pointer"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(prompt.id)}
                    className="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-500 cursor-pointer"
                  >
                    {t.confirmDeleteYes}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(prompt)}
                    className="nova-btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>{t.edit}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicate(prompt)}
                    className="nova-btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium cursor-pointer"
                  >
                    <Files className="h-3.5 w-3.5" />
                    <span>{t.duplicateCard}</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(prompt.id)}
                    className={`flex h-9 w-9 items-center justify-center rounded-xl transition-all cursor-pointer ${
                      prompt.isFavorite
                        ? 'nova-btn-primary'
                        : 'nova-btn-ghost text-slate-500 dark:text-slate-400'
                    }`}
                    title={prompt.isFavorite ? t.favoriteRemove : t.favoriteAdd}
                  >
                    <Star className={`h-4 w-4 ${prompt.isFavorite ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="nova-btn-ghost flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:border-red-500/35 hover:bg-red-500/10 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 cursor-pointer"
                    title={t.deletePrompt}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
