import React, {useMemo, useState} from 'react';
import {
  Check,
  ClipboardList,
  Copy,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {Language, PromptEntry} from '../types/prompt';
import {Translations} from '../i18n';

interface ReviewPromptsViewProps {
  prompts: PromptEntry[];
  t: Translations;
  lang: Language;
  onAddNew: () => void;
  onEdit: (prompt: PromptEntry) => void;
  onPromoteToGallery: (prompt: PromptEntry) => void;
  onSelectVariation: (promptId: string, variationId: string) => void;
  onDelete: (promptId: string) => Promise<void>;
}

export const ReviewPromptsView: React.FC<ReviewPromptsViewProps> = ({
  prompts,
  t,
  lang,
  onAddNew,
  onEdit,
  onPromoteToGallery,
  onSelectVariation,
  onDelete,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = !q
      ? prompts
      : prompts.filter(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            p.variations.some(
              (v) => v.label.toLowerCase().includes(q) || v.promptText.toLowerCase().includes(q),
            ),
        );
    return [...list].sort((a, b) => b.createdAt - a.createdAt);
  }, [prompts, searchQuery]);

  const handleCopy = async (prompt: PromptEntry, text: string) => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text.trim());
      setCopiedId(prompt.id);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === prompt.id ? null : curr));
      }, 1500);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
      {/* Header & Controls Card */}
      <div className="nova-glass mb-6 rounded-2xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-500/15 text-sky-600 dark:text-sky-300">
              <ClipboardList className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {t.reviewPageTitle}
              </h1>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {t.reviewPageSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onAddNew}
            className="nova-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>{t.reviewNewBtn}</span>
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-sky-200/60 pt-4 dark:border-sky-400/15">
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
              placeholder={t.reviewSearchPlaceholder}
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

          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
            {t.reviewCountLabel(filtered.length)}
          </span>
        </div>
      </div>

      {/* Empty State or Review Cards */}
      {filtered.length === 0 ? (
        <div className="nova-glass flex flex-col items-center justify-center rounded-2xl border-dashed border-sky-300/60 px-6 py-16 text-center dark:border-sky-400/20">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-400/25 bg-sky-500/12 text-sky-600 dark:text-sky-300">
            <ClipboardList className="h-6 w-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
            {prompts.length === 0 ? t.reviewEmptyTitle : t.emptyFilteredTitle}
          </h3>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {prompts.length === 0 ? t.reviewEmptyDesc : t.emptyFilteredDesc}
          </p>
          <div className="mt-5 flex items-center gap-3">
            {prompts.length > 0 && searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="nova-btn-ghost rounded-xl px-4 py-2 text-xs font-medium cursor-pointer"
              >
                {t.clearSearch}
              </button>
            )}
            <button
              type="button"
              onClick={onAddNew}
              className="nova-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>{t.reviewNewBtn}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((prompt) => {
            const activeVar =
              prompt.variations.find((v) => v.id === prompt.activeVariationId) ??
              prompt.variations[0];
            const isCopied = copiedId === prompt.id;
            const isDeleting = confirmDeleteId === prompt.id;

            return (
              <article
                key={prompt.id}
                className="nova-glass nova-glass-hover flex flex-col rounded-2xl p-5 transition-all duration-200"
              >
                {/* Title Row */}
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="text-[15px] font-semibold leading-snug text-slate-900 dark:text-slate-100 line-clamp-1">
                    {prompt.title}
                  </h2>
                  <span className="shrink-0 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {t.variationsCount(prompt.variations.length)}
                  </span>
                </div>

                {/* Variation Switcher */}
                {prompt.variations.length > 1 && (
                  <div className="nova-inset mt-3 flex items-center gap-1 overflow-x-auto rounded-xl p-1">
                    {prompt.variations.map((v, idx) => {
                      const selected = v.id === activeVar?.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => onSelectVariation(prompt.id, v.id)}
                          className={`max-w-[140px] truncate rounded-lg px-2.5 py-1 text-[11px] font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                            selected
                              ? 'nova-btn-primary font-semibold'
                              : 'text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-sky-500/10 dark:hover:text-slate-200'
                          }`}
                          title={v.label}
                        >
                          {v.label || t.variationDefaultLabel(idx + 1)}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Prompt Text */}
                <pre
                  dir="auto"
                  className="nova-inset mt-3 max-h-36 flex-1 overflow-y-auto whitespace-pre-wrap rounded-xl p-3 font-mono text-[11.5px] leading-relaxed text-slate-700 dark:text-slate-300"
                >
                  {activeVar?.promptText || t.noPromptText}
                </pre>

                {/* Actions */}
                <div className="mt-4 space-y-2 border-t border-sky-200/60 pt-3 dark:border-sky-400/15">
                  {isDeleting ? (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-red-600 dark:text-red-300">
                        {t.confirmDeleteQuestion}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="nova-btn-ghost rounded-lg px-2.5 py-1.5 text-xs cursor-pointer"
                        >
                          {t.cancel}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await onDelete(prompt.id);
                            setConfirmDeleteId(null);
                          }}
                          className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-500 cursor-pointer"
                        >
                          {t.confirmDeleteYes}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopy(prompt, activeVar?.promptText || '')}
                          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                            isCopied
                              ? 'border border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:border-emerald-400/35 dark:bg-emerald-500/20 dark:text-emerald-300'
                              : 'nova-btn-ghost'
                          }`}
                        >
                          {isCopied ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>{isCopied ? t.copied : t.copyPrompt}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onEdit(prompt)}
                          title={t.edit}
                          aria-label={t.edit}
                          className="nova-btn-ghost inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-all cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>{t.edit}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(prompt.id)}
                          title={t.deletePrompt}
                          aria-label={t.deletePrompt}
                          className="nova-btn-ghost flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:border-red-500/35 hover:bg-red-500/10 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onPromoteToGallery(prompt)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/12 px-3 py-2 text-xs font-semibold text-sky-700 transition-colors hover:bg-sky-500/20 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25 cursor-pointer"
                      >
                        <ImagePlus className="h-3.5 w-3.5" />
                        <span>{t.reviewPromoteBtn}</span>
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
};
