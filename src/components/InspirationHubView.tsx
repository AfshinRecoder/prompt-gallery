import React, {useEffect, useMemo, useState} from 'react';
import {
  Check,
  ClipboardPlus,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Lightbulb,
  Link2,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {InspirationItem, Language} from '../types/prompt';
import {useStoredImages} from '../hooks/useStoredImages';
import {Translations} from '../i18n';

interface InspirationHubViewProps {
  items: InspirationItem[];
  t: Translations;
  lang: Language;
  onAddNew: () => void;
  onEdit: (item: InspirationItem) => void;
  onDelete: (id: string) => Promise<void>;
  onSendToReview: (item: InspirationItem) => void;
}

type InspFilter = 'all' | 'withImage' | 'textOnly';

function getSafeExternalUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

interface InspirationCardProps {
  item: InspirationItem;
  t: Translations;
  isCopiedIdea: boolean;
  isCopiedSource: boolean;
  isConfirmDeleting: boolean;
  onPreviewImage: (item: InspirationItem) => void;
  onCopyIdea: (item: InspirationItem) => void;
  onCopySource: (item: InspirationItem) => void;
  onEdit: (item: InspirationItem) => void;
  onSendToReview: (item: InspirationItem) => void;
  onRequestDelete: (id: string) => void;
  onCancelDelete: () => void;
  onConfirmDelete: (id: string) => Promise<void>;
}

const InspirationCard: React.FC<InspirationCardProps> = ({
  item,
  t,
  isCopiedIdea,
  isCopiedSource,
  isConfirmDeleting,
  onPreviewImage,
  onCopyIdea,
  onCopySource,
  onEdit,
  onSendToReview,
  onRequestDelete,
  onCancelDelete,
  onConfirmDelete,
}) => {
  const [imageUrl] = useStoredImages([item.imageId]);
  const safeHref = getSafeExternalUrl(item.sourceLink);
  const copyableText = item.rawIdea.trim() || item.caption.trim();

  return (
    <article className="nova-glass nova-glass-hover group flex flex-col overflow-hidden rounded-2xl transition-all duration-200">
      {/* Reference Image Area (if uploaded) */}
      {item.imageId ? (
        <div
          onClick={() => onPreviewImage(item)}
          className="relative aspect-[4/3] w-full overflow-hidden bg-sky-100/60 dark:bg-[#050b18] cursor-pointer"
        >
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={item.caption || 'Inspiration'}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-slate-400 dark:text-slate-600">
              <ImageIcon className="h-8 w-8 animate-pulse" />
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-between border-b border-sky-200/60 bg-sky-500/[0.08] px-4 py-2.5 dark:border-sky-400/15 dark:bg-sky-500/[0.1]">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
            <Lightbulb className="h-3.5 w-3.5" />
            <span>{t.inspRawIdeaBadge}</span>
          </span>
        </div>
      )}

      {/* Body */}
      <div className="flex flex-1 flex-col p-4">
        {/* Short Caption right next to / below the image */}
        {item.caption && (
          <h2
            dir="auto"
            className="text-sm font-semibold leading-snug text-slate-900 dark:text-slate-100"
          >
            {item.caption}
          </h2>
        )}

        {/* Raw Idea Box */}
        {item.rawIdea && (
          <div
            dir="auto"
            className={`${
              item.caption ? 'mt-2.5' : ''
            } nova-inset max-h-36 flex-1 overflow-y-auto whitespace-pre-wrap rounded-xl p-3 text-xs leading-relaxed text-slate-700 dark:text-slate-300`}
          >
            {item.rawIdea}
          </div>
        )}

        {!item.rawIdea && <div className="flex-1" />}

        {/* Source / Link Row */}
        {item.sourceLink && (
          <div className="nova-inset mt-3 flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-[11px]">
            <div className="flex min-w-0 flex-1 items-center gap-1.5 text-slate-600 dark:text-slate-400">
              <Link2 className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
              {safeHref ? (
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  dir="ltr"
                  title={t.inspOpenSource}
                  className="inline-flex min-w-0 items-center gap-1 truncate font-medium text-sky-700 hover:underline dark:text-sky-300"
                >
                  <span className="truncate">{item.sourceLink}</span>
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </a>
              ) : (
                <span dir="auto" className="truncate text-slate-700 dark:text-slate-300">
                  {item.sourceLink}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => onCopySource(item)}
              title={t.inspCopySource}
              aria-label={t.inspCopySource}
              className="shrink-0 rounded-lg p-1 text-slate-500 transition-colors hover:bg-sky-500/10 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-sky-500/15 dark:hover:text-slate-100 cursor-pointer"
            >
              {isCopiedSource ? (
                <Check className="h-3 w-3 text-emerald-500" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
            </button>
          </div>
        )}

        {/* Actions Footer */}
        <div className="mt-3.5 space-y-2 border-t border-sky-200/60 pt-3 dark:border-sky-400/15">
          {isConfirmDeleting ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-red-600 dark:text-red-300">
                {t.inspConfirmDeleteQuestion}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onCancelDelete}
                  className="nova-btn-ghost rounded-lg px-2.5 py-1.5 text-xs cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="button"
                  onClick={() => onConfirmDelete(item.id)}
                  className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-500 cursor-pointer"
                >
                  {t.confirmDeleteYes}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2">
                {copyableText && (
                  <button
                    type="button"
                    onClick={() => onCopyIdea(item)}
                    className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                      isCopiedIdea
                        ? 'border border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:border-emerald-400/35 dark:bg-emerald-500/20 dark:text-emerald-300'
                        : 'nova-btn-ghost'
                    }`}
                  >
                    {isCopiedIdea ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{isCopiedIdea ? t.copied : t.inspCopyIdea}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onEdit(item)}
                  title={t.edit}
                  aria-label={t.edit}
                  className={`nova-btn-ghost inline-flex ${
                    !copyableText ? 'flex-1' : ''
                  } items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-all cursor-pointer`}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>{t.edit}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onRequestDelete(item.id)}
                  title={t.deletePrompt}
                  aria-label={t.deletePrompt}
                  className="nova-btn-ghost flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:border-red-500/35 hover:bg-red-500/10 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => onSendToReview(item)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/12 px-3 py-2 text-xs font-semibold text-sky-700 transition-colors hover:bg-sky-500/20 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25 cursor-pointer"
              >
                <ClipboardPlus className="h-3.5 w-3.5" />
                <span>{t.inspSendToReview}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
};

interface InspirationImageLightboxProps {
  item: InspirationItem;
  t: Translations;
  onClose: () => void;
  onEdit: (item: InspirationItem) => void;
}

const InspirationImageLightbox: React.FC<InspirationImageLightboxProps> = ({
  item,
  t,
  onClose,
  onEdit,
}) => {
  const [imageUrl] = useStoredImages([item.imageId]);
  const safeHref = getSafeExternalUrl(item.sourceLink);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 dark:bg-[#020612]/82 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="nova-modal flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl lg:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Image Frame */}
        <div className="relative flex min-h-[300px] flex-1 items-center justify-center bg-[#040916] p-4">
          {imageUrl && (
            <img
              src={imageUrl}
              alt={item.caption || 'Inspiration'}
              className="max-h-[80vh] w-auto max-w-full rounded-lg object-contain"
            />
          )}
        </div>

        {/* Side Details */}
        <div className="flex w-full shrink-0 flex-col justify-between border-t border-sky-200/60 p-5 dark:border-sky-400/15 lg:w-80 lg:border-t-0 lg:border-s">
          <div className="space-y-4 overflow-y-auto">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-600 dark:text-sky-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{t.navInspiration}</span>
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.close}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-sky-500/10 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {item.caption && (
              <div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {t.inspCaptionLabel}
                </div>
                <p dir="auto" className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {item.caption}
                </p>
              </div>
            )}

            {item.rawIdea && (
              <div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {t.inspRawIdeaLabel}
                </div>
                <p
                  dir="auto"
                  className="nova-inset mt-1 whitespace-pre-wrap rounded-xl p-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200"
                >
                  {item.rawIdea}
                </p>
              </div>
            )}

            {item.sourceLink && (
              <div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {t.inspSourceLabel}
                </div>
                {safeHref ? (
                  <a
                    href={safeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    dir="ltr"
                    className="mt-1 inline-flex max-w-full items-center gap-1.5 break-all text-xs font-medium text-sky-600 hover:underline dark:text-sky-300"
                  >
                    <span>{item.sourceLink}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                ) : (
                  <p dir="auto" className="mt-1 break-words text-xs text-slate-700 dark:text-slate-200">
                    {item.sourceLink}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="mt-5 flex items-center gap-2 border-t border-sky-200/60 pt-4 dark:border-sky-400/15">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(item);
              }}
              className="nova-btn-primary inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>{t.edit}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const InspirationHubView: React.FC<InspirationHubViewProps> = ({
  items,
  t,
  lang,
  onAddNew,
  onEdit,
  onDelete,
  onSendToReview,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<InspFilter>('all');
  const [copiedIdeaId, setCopiedIdeaId] = useState<string | null>(null);
  const [copiedSourceId, setCopiedSourceId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<InspirationItem | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items
      .filter((it) => {
        if (filter === 'withImage' && !it.imageId) return false;
        if (filter === 'textOnly' && it.imageId) return false;
        if (!q) return true;
        return (
          it.caption.toLowerCase().includes(q) ||
          it.rawIdea.toLowerCase().includes(q) ||
          it.sourceLink.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [items, searchQuery, filter]);

  const handleCopyIdea = async (item: InspirationItem) => {
    const text = item.rawIdea.trim() || item.caption.trim();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdeaId(item.id);
      window.setTimeout(() => {
        setCopiedIdeaId((curr) => (curr === item.id ? null : curr));
      }, 1500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleCopySource = async (item: InspirationItem) => {
    if (!item.sourceLink.trim()) return;
    try {
      await navigator.clipboard.writeText(item.sourceLink.trim());
      setCopiedSourceId(item.id);
      window.setTimeout(() => {
        setCopiedSourceId((curr) => (curr === item.id ? null : curr));
      }, 1500);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
      {/* Header & Search/Filter Toolbar */}
      <div className="nova-glass mb-6 rounded-2xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-500/15 text-sky-600 dark:text-sky-300">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {t.inspPageTitle}
              </h1>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {t.inspPageSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onAddNew}
            className="nova-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>{t.inspNewBtn}</span>
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-sky-200/60 pt-4 dark:border-sky-400/15">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative min-w-[220px] flex-1 max-w-md">
              <Search
                className={`pointer-events-none absolute ${
                  lang === 'fa' ? 'right-3' : 'left-3'
                } top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500`}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.inspSearchPlaceholder}
                className={`nova-inset w-full rounded-xl py-2 ${
                  lang === 'fa' ? 'pr-9 pl-8' : 'pl-9 pr-8'
                } text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={t.clearSearch}
                  className={`absolute ${
                    lang === 'fa' ? 'left-2.5' : 'right-2.5'
                  } top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200 cursor-pointer`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="nova-inset flex flex-wrap items-center gap-1 rounded-xl p-1">
              {(
                [
                  {key: 'all', label: t.inspFilterAll},
                  {key: 'withImage', label: t.inspFilterWithImage},
                  {key: 'textOnly', label: t.inspFilterTextOnly},
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                    filter === tab.key
                      ? 'nova-btn-primary font-semibold'
                      : 'text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-sky-500/10 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
            {t.inspCountLabel(filtered.length)}
          </span>
        </div>
      </div>

      {/* Empty State or Cards Grid */}
      {filtered.length === 0 ? (
        <div className="nova-glass flex flex-col items-center justify-center rounded-2xl border-dashed border-sky-300/60 px-6 py-16 text-center dark:border-sky-400/20">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-400/25 bg-sky-500/12 text-sky-600 dark:text-sky-300">
            <Sparkles className="h-6 w-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
            {items.length === 0 ? t.inspEmptyTitle : t.emptyFilteredTitle}
          </h3>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {items.length === 0 ? t.inspEmptyDesc : t.emptyFilteredDesc}
          </p>
          <div className="mt-5 flex items-center gap-3">
            {items.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setFilter('all');
                }}
                className="nova-btn-ghost rounded-xl px-4 py-2 text-xs font-medium cursor-pointer"
              >
                {t.inspFilterAll}
              </button>
            )}
            <button
              type="button"
              onClick={onAddNew}
              className="nova-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>{t.inspNewBtn}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <InspirationCard
              key={item.id}
              item={item}
              t={t}
              isCopiedIdea={copiedIdeaId === item.id}
              isCopiedSource={copiedSourceId === item.id}
              isConfirmDeleting={confirmDeleteId === item.id}
              onPreviewImage={(it) => setPreviewItem(it)}
              onCopyIdea={handleCopyIdea}
              onCopySource={handleCopySource}
              onEdit={onEdit}
              onSendToReview={onSendToReview}
              onRequestDelete={(id) => setConfirmDeleteId(id)}
              onCancelDelete={() => setConfirmDeleteId(null)}
              onConfirmDelete={async (id) => {
                await onDelete(id);
                setConfirmDeleteId(null);
              }}
            />
          ))}
        </div>
      )}

      {previewItem && (
        <InspirationImageLightbox
          item={previewItem}
          t={t}
          onClose={() => setPreviewItem(null)}
          onEdit={onEdit}
        />
      )}
    </main>
  );
};
