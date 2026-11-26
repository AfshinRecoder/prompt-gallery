import React, {useEffect, useMemo, useRef, useState} from 'react';
import {Check, Copy, Eye, Image as ImageIcon, Pencil, Star} from 'lucide-react';
import {Language, PromptEntry} from '../types/prompt';
import {useStoredImages} from '../hooks/useStoredImages';
import {Translations} from '../i18n';

interface PromptCardProps {
  prompt: PromptEntry;
  t: Translations;
  lang: Language;
  slideshowEnabled: boolean;
  slideshowTick: number;
  onSelectVariation: (promptId: string, variationId: string) => void;
  onToggleFavorite: (promptId: string) => void;
  onCopyPrompt: (promptId: string) => void;
  onOpenLightbox: (prompt: PromptEntry, initialImageSlotIndex: number) => void;
  onEdit: (prompt: PromptEntry) => void;
}

export const PromptCard: React.FC<PromptCardProps> = ({
  prompt,
  t,
  lang,
  slideshowEnabled,
  slideshowTick,
  onSelectVariation,
  onToggleFavorite,
  onCopyPrompt,
  onOpenLightbox,
  onEdit,
}) => {
  const activeVariation = useMemo(() => {
    return (
      prompt.variations.find((v) => v.id === prompt.activeVariationId) ?? prompt.variations[0]
    );
  }, [prompt.variations, prompt.activeVariationId]);

  const flatImageIds = useMemo(
    () => prompt.variations.flatMap((v) => v.imageIds),
    [prompt.variations],
  );
  const flatImageUrls = useStoredImages(flatImageIds);

  const variationImageUrls = useMemo(() => {
    const map = new Map<string, (string | null)[]>();
    let offset = 0;
    for (const v of prompt.variations) {
      const len = v.imageIds.length;
      map.set(v.id, flatImageUrls.slice(offset, offset + len));
      offset += len;
    }
    return map;
  }, [prompt.variations, flatImageUrls]);

  const slideshowSequence = useMemo(() => {
    const seq: {variationId: string; slotIndex: number; url: string}[] = [];
    for (const v of prompt.variations) {
      const urls = variationImageUrls.get(v.id) ?? [];
      urls.forEach((url, slotIndex) => {
        if (url) {
          seq.push({variationId: v.id, slotIndex, url});
        }
      });
    }
    return seq;
  }, [prompt.variations, variationImageUrls]);

  const [isHovering, setIsHovering] = useState(false);
  const [hoveredVariationId, setHoveredVariationId] = useState<string | null>(null);
  const [hoverStep, setHoverStep] = useState(0);
  const [manualTickShift, setManualTickShift] = useState(0);
  const [copied, setCopied] = useState(false);
  const mediaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setManualTickShift(0);
  }, [slideshowEnabled]);

  const currentSlide = useMemo(() => {
    if (!slideshowEnabled || slideshowSequence.length === 0) return null;
    const idx = (slideshowTick + manualTickShift) % slideshowSequence.length;
    return slideshowSequence[idx];
  }, [slideshowEnabled, slideshowSequence, slideshowTick, manualTickShift]);

  const displayedVariation = useMemo(() => {
    if (isHovering && hoveredVariationId) {
      return prompt.variations.find((v) => v.id === hoveredVariationId) ?? activeVariation;
    }
    if (slideshowEnabled && currentSlide) {
      return prompt.variations.find((v) => v.id === currentSlide.variationId) ?? activeVariation;
    }
    return activeVariation;
  }, [isHovering, hoveredVariationId, slideshowEnabled, currentSlide, prompt.variations, activeVariation]);

  const imageUrls = useMemo(() => {
    return (
      variationImageUrls.get(displayedVariation?.id ?? '') ?? [null, null, null, null, null]
    );
  }, [variationImageUrls, displayedVariation?.id]);

  const populatedSlots = useMemo(() => {
    const list: {slotIndex: number; url: string}[] = [];
    imageUrls.forEach((url, idx) => {
      if (url) list.push({slotIndex: idx, url});
    });
    return list;
  }, [imageUrls]);

  const activeSlotNumber = useMemo(() => {
    if (populatedSlots.length === 0) return 0;
    if (isHovering) {
      const idx = Math.min(hoverStep, populatedSlots.length - 1);
      return populatedSlots[idx]?.slotIndex ?? 0;
    }
    if (slideshowEnabled && currentSlide && currentSlide.variationId === displayedVariation?.id) {
      return currentSlide.slotIndex;
    }
    return populatedSlots[0]?.slotIndex ?? 0;
  }, [
    populatedSlots,
    isHovering,
    hoverStep,
    slideshowEnabled,
    currentSlide,
    displayedVariation?.id,
  ]);

  const renderedSlides = useMemo(() => {
    if (slideshowEnabled && slideshowSequence.length > 0) {
      return slideshowSequence;
    }
    const vid = displayedVariation?.id ?? '';
    return populatedSlots.map((item) => ({
      variationId: vid,
      slotIndex: item.slotIndex,
      url: item.url,
    }));
  }, [slideshowEnabled, slideshowSequence, displayedVariation?.id, populatedSlots]);

  const updateScrubFromClientX = (clientX: number) => {
    const el = mediaRef.current;
    if (!el || populatedSlots.length <= 1) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(0.9999, (clientX - rect.left) / rect.width));
    const idx = Math.floor(ratio * populatedSlots.length);
    setHoverStep(idx);
  };

  const handleOpenLightboxClick = () => {
    if (displayedVariation && displayedVariation.id !== activeVariation?.id) {
      onSelectVariation(prompt.id, displayedVariation.id);
    }
    onOpenLightbox(prompt, activeSlotNumber);
  };

  const handleVariationTabClick = (variationId: string) => {
    if (slideshowEnabled && slideshowSequence.length > 0) {
      const targetIdx = slideshowSequence.findIndex((item) => item.variationId === variationId);
      if (targetIdx !== -1) {
        const currentMod = slideshowTick % slideshowSequence.length;
        const nextShift =
          (targetIdx - currentMod + slideshowSequence.length) % slideshowSequence.length;
        setManualTickShift(nextShift);
      }
    }
    onSelectVariation(prompt.id, variationId);
  };

  const handleCopyPrompt = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!displayedVariation) return;
    try {
      await navigator.clipboard.writeText(displayedVariation.promptText.trim());
      setCopied(true);
      onCopyPrompt(prompt.id);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore
    }
  };

  return (
    <article className="nova-glass nova-glass-hover group flex flex-col overflow-hidden rounded-2xl transition-all duration-200">
      {/* 5-Image Left-to-Right Scrubbable Media Frame */}
      <div
        ref={mediaRef}
        dir="ltr"
        onMouseEnter={(e) => {
          setHoveredVariationId(displayedVariation?.id ?? null);
          setIsHovering(true);
          updateScrubFromClientX(e.clientX);
        }}
        onMouseMove={(e) => updateScrubFromClientX(e.clientX)}
        onMouseLeave={() => {
          setIsHovering(false);
          setHoveredVariationId(null);
          setHoverStep(0);
        }}
        onTouchStart={(e) => {
          setHoveredVariationId(displayedVariation?.id ?? null);
          setIsHovering(true);
          if (e.touches.length > 0) updateScrubFromClientX(e.touches[0].clientX);
        }}
        onTouchMove={(e) => {
          if (e.touches.length > 0) updateScrubFromClientX(e.touches[0].clientX);
        }}
        onTouchEnd={() => {
          setIsHovering(false);
          setHoveredVariationId(null);
        }}
        onClick={handleOpenLightboxClick}
        className="relative aspect-[4/3] w-full cursor-pointer overflow-hidden bg-sky-50/80 dark:bg-[#050B18] select-none"
      >
        {renderedSlides.length > 0 && populatedSlots.length > 0 ? (
          renderedSlides.map((item) => {
            const isActive =
              item.variationId === displayedVariation?.id && item.slotIndex === activeSlotNumber;
            return (
              <img
                key={`${item.variationId}-${item.slotIndex}`}
                src={item.url}
                alt={`${prompt.title} - ${item.slotIndex + 1}`}
                referrerPolicy="no-referrer"
                loading={slideshowEnabled ? 'eager' : 'lazy'}
                className={`absolute inset-0 h-full w-full object-cover transition-opacity ${
                  isHovering ? 'duration-100 ease-out' : 'duration-700 ease-in-out'
                } ${isActive ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
              />
            );
          })
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-sky-50 to-indigo-100/70 text-slate-500 dark:from-[#0A162B] dark:to-[#040914] dark:text-slate-400">
            <ImageIcon className="h-8 w-8 stroke-[1.5]" />
            <span className="text-xs">{t.noPreviewImage}</span>
          </div>
        )}

        {/* Measured bottom contrast scrim for 5-slot LTR scrub bar */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent" />

        {/* Quick actions inside image */}
        <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(prompt.id);
            }}
            aria-label={prompt.isFavorite ? t.favoriteRemove : t.favoriteAdd}
            className={`flex h-8 w-8 items-center justify-center rounded-lg backdrop-blur-md transition-all cursor-pointer ${
              prompt.isFavorite
                ? 'nova-btn-primary'
                : 'bg-slate-950/55 text-slate-100 opacity-0 group-hover:opacity-100 hover:bg-slate-950/80 hover:text-white'
            }`}
          >
            <Star className={`h-4 w-4 ${prompt.isFavorite ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(prompt);
            }}
            aria-label={t.editPrompt}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-black/55 text-zinc-200 opacity-0 backdrop-blur-md transition-all group-hover:opacity-100 hover:bg-black/80 hover:text-white cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Frame indicator counter */}
        {populatedSlots.length > 0 && (
          <div className="pointer-events-none absolute top-3 right-3 z-10 rounded-md bg-black/60 px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-100 backdrop-blur-md tabular-nums">
            {activeSlotNumber + 1} / 5
          </div>
        )}

        {/* Strictly Left-to-Right 5-Segment Scrub Bar */}
        <div
          dir="ltr"
          className="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex items-center gap-1.5"
        >
          {[0, 1, 2, 3, 4].map((slotIdx) => {
            const hasImage = Boolean(imageUrls[slotIdx]);
            const isActive = slotIdx === activeSlotNumber && populatedSlots.length > 0;
            return (
              <div
                key={slotIdx}
                className={`h-1 flex-1 rounded-full transition-all duration-150 ${
                  isActive
                    ? 'bg-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.85)]'
                    : hasImage
                      ? 'bg-white/55'
                      : 'bg-white/20'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-baseline justify-between gap-2">
          <button
            type="button"
            onClick={handleOpenLightboxClick}
            className={`${
              lang === 'fa' ? 'text-right' : 'text-left'
            } text-[15px] font-semibold leading-snug text-slate-900 transition-colors hover:text-sky-600 dark:text-slate-100 dark:hover:text-sky-400 line-clamp-1 cursor-pointer`}
          >
            {prompt.title}
          </button>
          <div className="flex shrink-0 items-center gap-2">
            <span
              title={t.copyCountTitle}
              className="nova-inset inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-600 dark:text-slate-300 tabular-nums"
            >
              <Eye className="h-3 w-3 text-sky-600 dark:text-sky-400" />
              <span>{prompt.copyCount ?? 0}</span>
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {t.variationsCount(prompt.variations.length)}
            </span>
          </div>
        </div>

        {/* Variation Switcher Tabs */}
        {prompt.variations.length > 1 && (
          <div className="nova-inset flex items-center gap-1 overflow-x-auto rounded-xl p-1">
            {prompt.variations.map((variation, idx) => {
              const isSelected = variation.id === displayedVariation?.id;
              return (
                <button
                  key={variation.id}
                  type="button"
                  onClick={() => handleVariationTabClick(variation.id)}
                  className={`max-w-[140px] truncate rounded-lg px-2.5 py-1 text-[11px] font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'nova-btn-primary font-semibold'
                      : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-slate-200'
                  }`}
                  title={variation.label}
                >
                  {variation.label || t.variationDefaultLabel(idx + 1)}
                </button>
              );
            })}
          </div>
        )}

        {/* Prompt Snippet */}
        <p
          dir="auto"
          onClick={handleOpenLightboxClick}
          className="nova-inset cursor-pointer rounded-xl px-3 py-2 font-mono text-[11.5px] leading-relaxed text-slate-700 line-clamp-2 dark:text-slate-300"
        >
          {displayedVariation?.promptText || t.noPromptText}
        </p>

        {/* Bottom Action Row */}
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={handleCopyPrompt}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              copied
                ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:border-emerald-400/35 dark:bg-emerald-500/20 dark:text-emerald-300'
                : 'nova-btn-ghost'
            }`}
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? t.copied : t.copyPrompt}</span>
          </button>

          <button
            type="button"
            onClick={handleOpenLightboxClick}
            className="nova-btn-ghost inline-flex items-center justify-center rounded-xl px-3 py-2 text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.viewDetails}
          </button>
        </div>
      </div>
    </article>
  );
};
