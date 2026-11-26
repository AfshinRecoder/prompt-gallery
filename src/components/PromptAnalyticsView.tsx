import React, {useMemo, useState} from 'react';
import {
  BarChart3,
  CalendarPlus,
  ClipboardList,
  Copy,
  Edit3,
  Hash,
  Image as ImageIcon,
  Layers,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
} from 'lucide-react';
import {ActivityEvent, InspirationItem, Language, PromptEntry} from '../types/prompt';
import {Translations} from '../i18n';

interface PromptAnalyticsViewProps {
  prompts: PromptEntry[];
  inspirations: InspirationItem[];
  activityEvents: ActivityEvent[];
  t: Translations;
  lang: Language;
  onInspectPrompt?: (prompt: PromptEntry) => void;
}

const EN_STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'from',
  'that',
  'this',
  'into',
  'over',
  'under',
  'are',
  'was',
  'were',
  'you',
  'your',
  'his',
  'her',
  'its',
  'out',
  'off',
  'not',
  'but',
  'can',
  'all',
  'one',
  'two',
  'use',
  'using',
  'very',
  'more',
  'high',
  'ultra',
  'shot',
  'photo',
  'image',
  'style',
  'copy',
]);

const FA_STOP_WORDS = new Set([
  'است',
  'هست',
  'برای',
  'روی',
  'توی',
  'داخل',
  'کنار',
  'مثل',
  'مانند',
  'این',
  'آن',
  'یک',
  'های',
  'شده',
  'شود',
  'کند',
  'دارد',
  'حالت',
  'پرامت',
  'پرامپت',
  'عکس',
  'تصویر',
  'باید',
  'بدون',
  'همه',
  'فقط',
  'بسیار',
  'زیاد',
  'کامل',
]);

function countPromptImages(prompt: PromptEntry): number {
  let count = 0;
  for (const v of prompt.variations) {
    for (const imgId of v.imageIds) {
      if (imgId) count++;
    }
  }
  return count;
}

function getMonthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function getDayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate(),
  ).padStart(2, '0')}`;
}

export const PromptAnalyticsView: React.FC<PromptAnalyticsViewProps> = ({
  prompts,
  inspirations,
  activityEvents,
  t,
  lang,
  onInspectPrompt,
}) => {
  const [hoveredGrowthIdx, setHoveredGrowthIdx] = useState<number | null>(null);
  const locale = lang === 'fa' ? 'fa-IR' : 'en-US';

  const analytics = useMemo(() => {
    const now = new Date();
    const currentMonthKey = getMonthKey(now);

    let totalVariations = 0;
    let promptImagesCount = 0;
    let favoritesCount = 0;
    let reviewCount = 0;
    let publishedCount = 0;
    let addedThisMonth = 0;
    let editedCount = 0;
    let multiVarCount = 0;
    let withImagesCount = 0;
    let totalWords = 0;
    let totalCopies = 0;

    let mostCopiedPrompt: PromptEntry | null = null;
    let mostVarPrompt: PromptEntry | null = null;
    let mostImagesPrompt: PromptEntry | null = null;
    let mostImagesVal = -1;

    for (const p of prompts) {
      const varsCount = p.variations.length;
      const imgsCount = countPromptImages(p);
      totalVariations += varsCount;
      promptImagesCount += imgsCount;
      totalCopies += p.copyCount ?? 0;

      if (p.isFavorite) favoritesCount++;
      if (p.status === 'review') reviewCount++;
      else publishedCount++;

      if (getMonthKey(new Date(p.createdAt)) === currentMonthKey) {
        addedThisMonth++;
      }
      if (p.updatedAt - p.createdAt > 5000) {
        editedCount++;
      }
      if (varsCount > 1) multiVarCount++;
      if (imgsCount > 0) withImagesCount++;

      for (const v of p.variations) {
        const words = v.promptText.trim().split(/\s+/).filter(Boolean);
        totalWords += words.length;
      }

      if (!mostCopiedPrompt || (p.copyCount ?? 0) > (mostCopiedPrompt.copyCount ?? 0)) {
        mostCopiedPrompt = p;
      }
      if (!mostVarPrompt || varsCount > mostVarPrompt.variations.length) {
        mostVarPrompt = p;
      }
      if (imgsCount > mostImagesVal) {
        mostImagesVal = imgsCount;
        mostImagesPrompt = p;
      }
    }

    const inspirationImagesCount = inspirations.filter((it) => Boolean(it.imageId)).length;
    const totalImages = promptImagesCount + inspirationImagesCount;

    // 1. Archive Growth Over Time & Variations per Month (Last 6 months)
    const monthFmt = new Intl.DateTimeFormat(locale, {month: 'short'});
    const monthBuckets: Array<{
      key: string;
      label: string;
      addedPrompts: number;
      cumulativePrompts: number;
      variationsAdded: number;
    }> = [];

    for (let offset = 5; offset >= 0; offset--) {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      monthBuckets.push({
        key: getMonthKey(d),
        label: monthFmt.format(d),
        addedPrompts: 0,
        cumulativePrompts: 0,
        variationsAdded: 0,
      });
    }

    const bucketMap = new Map(monthBuckets.map((b) => [b.key, b]));
    const firstWindowKey = monthBuckets[0]?.key ?? '';
    let preWindowPrompts = 0;

    for (const p of prompts) {
      const mk = getMonthKey(new Date(p.createdAt));
      const b = bucketMap.get(mk);
      if (b) {
        b.addedPrompts++;
        b.variationsAdded += p.variations.length;
      } else if (mk < firstWindowKey) {
        preWindowPrompts++;
      }
    }

    let running = preWindowPrompts;
    for (const b of monthBuckets) {
      running += b.addedPrompts;
      b.cumulativePrompts = running;
    }

    // 2. Most Used Prompts (Top 6 by copyCount)
    const topUsedPrompts = [...prompts]
      .filter((p) => (p.copyCount ?? 0) > 0)
      .sort((a, b) => (b.copyCount ?? 0) - (a.copyCount ?? 0) || b.updatedAt - a.updatedAt)
      .slice(0, 6);

    // 3. Prompts per Tag / Keyword (Hashtags + recurring keywords across prompt corpus)
    const tagCounts = new Map<string, number>();
    for (const p of prompts) {
      const promptTokens = new Set<string>();
      const combinedText = `${p.title} ${p.variations.map((v) => v.promptText).join(' ')}`;

      // Extract explicit #hashtags first
      const hashMatches = combinedText.match(/#[\p{L}\p{N}_-]+/gu) ?? [];
      for (const h of hashMatches) {
        promptTokens.add(h.toLowerCase());
      }

      // Extract meaningful words
      const wordMatches = combinedText.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [];
      for (const w of wordMatches) {
        if (/^\d+$/.test(w)) continue;
        if (EN_STOP_WORDS.has(w) || FA_STOP_WORDS.has(w)) continue;
        promptTokens.add(w);
      }

      for (const token of promptTokens) {
        tagCounts.set(token, (tagCounts.get(token) ?? 0) + 1);
      }
    }

    const topTags = Array.from(tagCounts.entries())
      .sort((a, b) => {
        const aIsHash = a[0].startsWith('#') ? 1 : 0;
        const bIsHash = b[0].startsWith('#') ? 1 : 0;
        return b[1] - a[1] || bIsHash - aIsHash || a[0].localeCompare(b[0]);
      })
      .slice(0, 8)
      .map(([tag, count]) => ({tag, count}));

    // 4. Collection / Section Breakdown
    const collections = [
      {
        key: 'published',
        label: t.analyticsLegendPublished,
        count: publishedCount,
        color: '#38BDF8',
      },
      {
        key: 'favorites',
        label: t.analyticsLegendFavorites,
        count: favoritesCount,
        color: '#F43F5E',
      },
      {
        key: 'review',
        label: t.analyticsLegendReview,
        count: reviewCount,
        color: '#6366F1',
      },
      {
        key: 'inspiration',
        label: t.analyticsLegendInspiration,
        count: inspirations.length,
        color: '#10B981',
      },
    ];

    // 5. Weekly Activity (Last 7 days combining activityEvents + fallback timestamps)
    const dayFmt = new Intl.DateTimeFormat(locale, {weekday: 'short'});
    const weeklyDays: Array<{
      key: string;
      label: string;
      creates: number;
      edits: number;
      copies: number;
      inspirations: number;
      total: number;
    }> = [];

    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
      weeklyDays.push({
        key: getDayKey(d),
        label: dayFmt.format(d),
        creates: 0,
        edits: 0,
        copies: 0,
        inspirations: 0,
        total: 0,
      });
    }

    const weekMap = new Map(weeklyDays.map((d) => [d.key, d]));
    const recordedTargetDayTypes = new Set<string>();

    for (const ev of activityEvents) {
      const dk = getDayKey(new Date(ev.timestamp));
      const bucket = weekMap.get(dk);
      if (!bucket) continue;
      recordedTargetDayTypes.add(`${ev.type}:${ev.targetId}:${dk}`);
      if (ev.type === 'create') bucket.creates++;
      else if (ev.type === 'edit') bucket.edits++;
      else if (ev.type === 'copy') bucket.copies++;
      else if (ev.type === 'inspiration') bucket.inspirations++;
    }

    // Backfill creates & edits for items created/edited before activityLog existed
    for (const p of prompts) {
      const createKey = getDayKey(new Date(p.createdAt));
      const createBucket = weekMap.get(createKey);
      if (createBucket && !recordedTargetDayTypes.has(`create:${p.id}:${createKey}`)) {
        createBucket.creates++;
      }
      if (p.updatedAt - p.createdAt > 5000) {
        const editKey = getDayKey(new Date(p.updatedAt));
        const editBucket = weekMap.get(editKey);
        if (editBucket && !recordedTargetDayTypes.has(`edit:${p.id}:${editKey}`)) {
          editBucket.edits++;
        }
      }
    }
    for (const it of inspirations) {
      const inspKey = getDayKey(new Date(it.createdAt));
      const inspBucket = weekMap.get(inspKey);
      if (inspBucket && !recordedTargetDayTypes.has(`inspiration:${it.id}:${inspKey}`)) {
        inspBucket.inspirations++;
      }
    }

    for (const d of weeklyDays) {
      d.total = d.creates + d.edits + d.copies + d.inspirations;
    }

    return {
      totalPrompts: prompts.length,
      totalVariations,
      totalImages,
      favoritesCount,
      reviewCount,
      publishedCount,
      inspirationsCount: inspirations.length,
      totalCopies,
      addedThisMonth,
      editedCount,
      multiVarCount,
      withImagesCount,
      totalWords,
      mostCopiedPrompt: mostCopiedPrompt && (mostCopiedPrompt.copyCount ?? 0) > 0 ? mostCopiedPrompt : null,
      mostVarPrompt,
      mostImagesPrompt: mostImagesPrompt && mostImagesVal > 0 ? {prompt: mostImagesPrompt, count: mostImagesVal} : null,
      monthBuckets,
      topUsedPrompts,
      topTags,
      collections,
      weeklyDays,
    };
  }, [prompts, inspirations, activityEvents, locale, t]);

  // SVG Area/Line chart coordinates for Archive Growth
  const maxGrowth = Math.max(
    1,
    ...analytics.monthBuckets.map((b) => Math.max(b.cumulativePrompts, b.addedPrompts)),
  );
  const maxVariationsMonth = Math.max(1, ...analytics.monthBuckets.map((b) => b.variationsAdded));
  const maxWeeklyTotal = Math.max(1, ...analytics.weeklyDays.map((d) => d.total));
  const maxTagCount = Math.max(1, ...analytics.topTags.map((x) => x.count));
  const maxTopUsedCount = Math.max(1, ...(analytics.topUsedPrompts.map((p) => p.copyCount ?? 0)));

  const collectionSum = analytics.collections.reduce((sum, c) => sum + c.count, 0);

  return (
    <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 space-y-6">
      {/* Header Banner */}
      <div className="nova-glass rounded-2xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-500/15 text-sky-600 dark:text-sky-300">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {t.analyticsPageTitle}
              </h1>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {t.analyticsPageSubtitle}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/12 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:border-emerald-400/25 dark:text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{t.analyticsOfflineBadge}</span>
          </span>
        </div>
      </div>

      {/* Primary KPI Grid (6 metrics) */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
        <div className="nova-glass rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">{t.analyticsTotalPrompts}</span>
            <Layers className="h-4 w-4 text-sky-500 dark:text-sky-400" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
            {analytics.totalPrompts}
          </div>
        </div>

        <div className="nova-glass rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">{t.analyticsTotalVariations}</span>
            <TrendingUp className="h-4 w-4 text-indigo-500 dark:text-indigo-400" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
            {analytics.totalVariations}
          </div>
        </div>

        <div className="nova-glass rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">{t.analyticsTotalImages}</span>
            <ImageIcon className="h-4 w-4 text-cyan-500 dark:text-cyan-400" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
            {analytics.totalImages}
          </div>
        </div>

        <div className="nova-glass rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">{t.analyticsTotalFavorites}</span>
            <Star className="h-4 w-4 text-rose-500" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
            {analytics.favoritesCount}
          </div>
        </div>

        <div className="nova-glass rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">{t.analyticsReviewCount}</span>
            <ClipboardList className="h-4 w-4 text-blue-500 dark:text-blue-400" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
            {analytics.reviewCount}
          </div>
        </div>

        <div className="nova-glass rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">{t.analyticsInspCount}</span>
            <Sparkles className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
            {analytics.inspirationsCount}
          </div>
        </div>
      </div>

      {/* Highlights & Activity KPI Row */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* Most Copied */}
        <div
          onClick={() =>
            analytics.mostCopiedPrompt &&
            onInspectPrompt &&
            onInspectPrompt(analytics.mostCopiedPrompt)
          }
          className={`nova-glass rounded-2xl p-4 transition-all ${
            analytics.mostCopiedPrompt && onInspectPrompt ? 'nova-glass-hover cursor-pointer' : ''
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5 font-medium">
              <Copy className="h-3.5 w-3.5 text-sky-500 dark:text-sky-400" />
              <span>{t.analyticsMostCopied}</span>
            </span>
            {analytics.mostCopiedPrompt && (
              <span className="rounded-md border border-sky-400/25 bg-sky-500/12 px-2 py-0.5 text-[11px] font-bold text-sky-700 tabular-nums dark:text-sky-300">
                {t.analyticsCopiesUnit(analytics.mostCopiedPrompt.copyCount)}
              </span>
            )}
          </div>
          <div className="mt-2 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
            {analytics.mostCopiedPrompt ? analytics.mostCopiedPrompt.title : '—'}
          </div>
        </div>

        {/* Most Variations */}
        <div
          onClick={() =>
            analytics.mostVarPrompt && onInspectPrompt && onInspectPrompt(analytics.mostVarPrompt)
          }
          className={`nova-glass rounded-2xl p-4 transition-all ${
            analytics.mostVarPrompt && onInspectPrompt ? 'nova-glass-hover cursor-pointer' : ''
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5 font-medium">
              <Layers className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
              <span>{t.analyticsMostVariations}</span>
            </span>
            {analytics.mostVarPrompt && (
              <span className="rounded-md border border-indigo-400/25 bg-indigo-500/12 px-2 py-0.5 text-[11px] font-bold text-indigo-700 tabular-nums dark:text-indigo-300">
                {t.analyticsVarsUnit(analytics.mostVarPrompt.variations.length)}
              </span>
            )}
          </div>
          <div className="mt-2 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
            {analytics.mostVarPrompt ? analytics.mostVarPrompt.title : '—'}
          </div>
        </div>

        {/* Most Images */}
        <div
          onClick={() =>
            analytics.mostImagesPrompt &&
            onInspectPrompt &&
            onInspectPrompt(analytics.mostImagesPrompt.prompt)
          }
          className={`nova-glass rounded-2xl p-4 transition-all ${
            analytics.mostImagesPrompt && onInspectPrompt ? 'nova-glass-hover cursor-pointer' : ''
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5 font-medium">
              <ImageIcon className="h-3.5 w-3.5 text-cyan-500 dark:text-cyan-400" />
              <span>{t.analyticsMostImages}</span>
            </span>
            {analytics.mostImagesPrompt && (
              <span className="rounded-md border border-cyan-400/25 bg-cyan-500/12 px-2 py-0.5 text-[11px] font-bold text-cyan-700 tabular-nums dark:text-cyan-300">
                {t.analyticsImgsUnit(analytics.mostImagesPrompt.count)}
              </span>
            )}
          </div>
          <div className="mt-2 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
            {analytics.mostImagesPrompt ? analytics.mostImagesPrompt.prompt.title : '—'}
          </div>
        </div>

        {/* Added This Month */}
        <div className="nova-glass rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5 font-medium">
              <CalendarPlus className="h-3.5 w-3.5 text-emerald-500" />
              <span>{t.analyticsAddedThisMonth}</span>
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
              {analytics.addedThisMonth}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {t.analyticsPromptsUnit(analytics.addedThisMonth)}
            </span>
          </div>
        </div>

        {/* Edited Prompts */}
        <div className="nova-glass rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5 font-medium">
              <Edit3 className="h-3.5 w-3.5 text-sky-500 dark:text-sky-400" />
              <span>{t.analyticsEditedPrompts}</span>
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
              {analytics.editedCount}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {analytics.totalPrompts > 0
                ? `(${Math.round((analytics.editedCount / analytics.totalPrompts) * 100)}%)`
                : ''}
            </span>
          </div>
        </div>

        {/* Components / Building Blocks Used */}
        <div className="nova-glass rounded-2xl p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.analyticsComponentsTitle}
          </div>
          <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
            <div className="nova-inset rounded-xl px-2 py-1.5">
              <div className="text-sm font-bold text-slate-900 tabular-nums dark:text-slate-100">
                {analytics.multiVarCount}
              </div>
              <div className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                {t.analyticsCompMultiVar}
              </div>
            </div>
            <div className="nova-inset rounded-xl px-2 py-1.5">
              <div className="text-sm font-bold text-slate-900 tabular-nums dark:text-slate-100">
                {analytics.withImagesCount}
              </div>
              <div className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                {t.analyticsCompWithImages}
              </div>
            </div>
            <div className="nova-inset rounded-xl px-2 py-1.5">
              <div className="text-sm font-bold text-slate-900 tabular-nums dark:text-slate-100">
                {analytics.totalWords}
              </div>
              <div className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                {t.analyticsCompTextWords}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Chart 1: Archive Growth Over Time */}
        <section className="nova-glass rounded-2xl p-5">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {t.analyticsChartGrowthTitle}
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {t.analyticsChartGrowthSub}
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-sky-400" />
                <span>{t.analyticsCumulativeLabel}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-indigo-500/75" />
                <span>{t.analyticsMonthlyAddedLabel}</span>
              </span>
            </div>
          </div>

          <div className="relative h-52 w-full">
            <svg
              viewBox="0 0 600 190"
              className="h-full w-full overflow-visible"
              aria-label={t.analyticsChartGrowthTitle}
            >
              <defs>
                <linearGradient id="pvGrowthFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Horizontal guidelines */}
              {[0.25, 0.5, 0.75, 1].map((frac) => {
                const y = 150 - frac * 120;
                return (
                  <line
                    key={frac}
                    x1="28"
                    x2="580"
                    y1={y}
                    y2={y}
                    stroke="currentColor"
                    className="text-sky-200/70 dark:text-sky-400/12"
                    strokeDasharray="3 4"
                  />
                );
              })}

              {/* Area + Cumulative Line */}
              {(() => {
                const coords = analytics.monthBuckets.map((b, i) => {
                  const x = 60 + i * 96;
                  const y = 150 - (b.cumulativePrompts / maxGrowth) * 120;
                  return {x, y, ...b};
                });
                const linePath = coords
                  .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`)
                  .join(' ');
                const areaPath = `${linePath} L ${coords[coords.length - 1].x} 150 L ${
                  coords[0].x
                } 150 Z`;

                return (
                  <>
                    {/* Monthly Added Bars */}
                    {coords.map((c) => {
                      const barH = (c.addedPrompts / maxGrowth) * 120;
                      return (
                        <rect
                          key={`bar-${c.key}`}
                          x={c.x - 10}
                          y={150 - barH}
                          width="20"
                          height={Math.max(barH, c.addedPrompts > 0 ? 4 : 0)}
                          rx="4"
                          className="fill-indigo-500/45 dark:fill-indigo-400/45"
                        />
                      );
                    })}

                    <path d={areaPath} fill="url(#pvGrowthFill)" />
                    <path
                      d={linePath}
                      fill="none"
                      stroke="#38BDF8"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />

                    {coords.map((c, i) => (
                      <g
                        key={c.key}
                        onMouseEnter={() => setHoveredGrowthIdx(i)}
                        onMouseLeave={() => setHoveredGrowthIdx(null)}
                        className="cursor-pointer"
                      >
                        <circle
                          cx={c.x}
                          cy={c.y}
                          r={hoveredGrowthIdx === i ? 6 : 4}
                          fill="#38BDF8"
                          stroke="#ffffff"
                          strokeWidth="1.5"
                        />
                        <text
                          x={c.x}
                          y={c.y - 10}
                          textAnchor="middle"
                          className="fill-slate-700 text-[11px] font-bold dark:fill-slate-200"
                        >
                          {c.cumulativePrompts}
                        </text>
                        <text
                          x={c.x}
                          y="174"
                          textAnchor="middle"
                          className="fill-slate-500 text-[11px] dark:fill-slate-400"
                        >
                          {c.label}
                        </text>
                      </g>
                    ))}
                  </>
                );
              })()}
            </svg>
          </div>
        </section>

        {/* Chart 2: Most Used Prompts */}
        <section className="nova-glass rounded-2xl p-5">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t.analyticsChartTopUsedTitle}
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {t.analyticsChartTopUsedSub}
            </p>
          </div>

          {analytics.topUsedPrompts.length === 0 ? (
            <div className="nova-inset flex h-44 items-center justify-center rounded-xl border-dashed px-4 text-center text-xs text-slate-500 dark:text-slate-400">
              {t.analyticsNoCopiesYet}
            </div>
          ) : (
            <div className="space-y-3">
              {analytics.topUsedPrompts.map((p, idx) => {
                const pct = Math.max(8, Math.round(((p.copyCount ?? 0) / maxTopUsedCount) * 100));
                return (
                  <div
                    key={p.id}
                    onClick={() => onInspectPrompt && onInspectPrompt(p)}
                    className={`group space-y-1.5 ${onInspectPrompt ? 'cursor-pointer' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="truncate font-medium text-slate-800 group-hover:text-sky-600 dark:text-slate-200 dark:group-hover:text-sky-300">
                        <span className="me-1.5 text-slate-400 tabular-nums">#{idx + 1}</span>
                        {p.title}
                      </span>
                      <span className="shrink-0 font-semibold text-sky-600 tabular-nums dark:text-sky-300">
                        {t.analyticsCopiesUnit(p.copyCount)}
                      </span>
                    </div>
                    <div className="nova-inset h-2 w-full overflow-hidden rounded-full">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-400 to-blue-600 transition-all duration-300"
                        style={{width: `${pct}%`}}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Chart 3: Prompts per Tag / Keyword */}
        <section className="nova-glass rounded-2xl p-5">
          <div className="mb-4">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-slate-100">
              <Hash className="h-4 w-4 text-sky-500 dark:text-sky-400" />
              <span>{t.analyticsChartTagsTitle}</span>
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {t.analyticsChartTagsSub}
            </p>
          </div>

          {analytics.topTags.length === 0 ? (
            <div className="nova-inset flex h-44 items-center justify-center rounded-xl border-dashed px-4 text-center text-xs text-slate-500 dark:text-slate-400">
              {t.analyticsNoTagsYet}
            </div>
          ) : (
            <div className="space-y-2.5">
              {analytics.topTags.map((item) => {
                const pct = Math.max(10, Math.round((item.count / maxTagCount) * 100));
                return (
                  <div key={item.tag} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        dir="auto"
                        className="truncate font-mono text-[11.5px] font-medium text-slate-800 dark:text-slate-200"
                      >
                        {item.tag}
                      </span>
                      <span className="shrink-0 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                        {t.analyticsPromptsUnit(item.count)}
                      </span>
                    </div>
                    <div className="nova-inset h-2 w-full overflow-hidden rounded-full">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-sky-500 transition-all duration-300"
                        style={{width: `${pct}%`}}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Chart 4: Variations per Month */}
        <section className="nova-glass rounded-2xl p-5">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t.analyticsChartVarMonthTitle}
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {t.analyticsChartVarMonthSub}
            </p>
          </div>

          <div className="flex h-48 items-end justify-between gap-3 pt-4">
            {analytics.monthBuckets.map((b) => {
              const heightPct = Math.round((b.variationsAdded / maxVariationsMonth) * 100);
              return (
                <div key={b.key} className="flex flex-1 flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[11px] font-bold text-slate-700 tabular-nums dark:text-slate-200">
                    {b.variationsAdded}
                  </span>
                  <div className="nova-inset flex w-full max-w-[44px] flex-1 items-end rounded-lg p-1">
                    <div
                      className="w-full rounded-md bg-gradient-to-t from-blue-600 to-indigo-400 transition-all duration-300"
                      style={{
                        height: `${b.variationsAdded > 0 ? Math.max(heightPct, 8) : 0}%`,
                      }}
                    />
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">{b.label}</span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Chart 5: Most Popular Collection / Section Distribution */}
        <section className="nova-glass rounded-2xl p-5">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t.analyticsChartCollectionsTitle}
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {t.analyticsChartCollectionsSub}
            </p>
          </div>

          {collectionSum === 0 ? (
            <div className="nova-inset flex h-44 items-center justify-center rounded-xl border-dashed px-4 text-center text-xs text-slate-500 dark:text-slate-400">
              {t.analyticsNoDataYet}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-6 sm:flex-row">
              {/* SVG Donut */}
              <div className="relative h-40 w-40 shrink-0">
                <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                  <circle
                    cx="60"
                    cy="60"
                    r="44"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="16"
                    className="text-sky-200/60 dark:text-sky-400/10"
                  />
                  {(() => {
                    const radius = 44;
                    const circumference = 2 * Math.PI * radius;
                    let cumulativeOffset = 0;

                    return analytics.collections.map((c) => {
                      if (c.count <= 0) return null;
                      const dash = (c.count / collectionSum) * circumference;
                      const segOffset = cumulativeOffset;
                      cumulativeOffset += dash;

                      return (
                        <circle
                          key={c.key}
                          cx="60"
                          cy="60"
                          r={radius}
                          fill="none"
                          stroke={c.color}
                          strokeWidth="16"
                          strokeDasharray={`${dash} ${circumference}`}
                          strokeDashoffset={-segOffset}
                        />
                      );
                    });
                  })()}
                </svg>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
                    {collectionSum}
                  </span>
                </div>
              </div>

              {/* Legend */}
              <div className="flex-1 w-full space-y-2.5">
                {analytics.collections.map((c) => {
                  const pct = collectionSum > 0 ? Math.round((c.count / collectionSum) * 100) : 0;
                  return (
                    <div
                      key={c.key}
                      className="nova-inset flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-xs"
                    >
                      <span className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{backgroundColor: c.color}}
                        />
                        <span>{c.label}</span>
                      </span>
                      <span className="font-semibold text-slate-700 tabular-nums dark:text-slate-300">
                        {c.count} <span className="text-[10px] text-slate-400">({pct}%)</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Chart 6: Weekly Activity (Last 7 Days) */}
        <section className="nova-glass rounded-2xl p-5">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {t.analyticsChartWeeklyTitle}
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {t.analyticsChartWeeklySub}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-[10.5px] text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-sm bg-emerald-500" />
                <span>{t.analyticsWeeklyCreates}</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-sm bg-sky-500" />
                <span>{t.analyticsWeeklyEdits}</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-sm bg-indigo-500" />
                <span>{t.analyticsWeeklyCopies}</span>
              </span>
            </div>
          </div>

          <div className="flex h-48 items-end justify-between gap-2.5 pt-4">
            {analytics.weeklyDays.map((day) => {
              const totalPct = Math.round((day.total / maxWeeklyTotal) * 100);
              const createPart = day.total > 0 ? ((day.creates + day.inspirations) / day.total) * 100 : 0;
              const editPart = day.total > 0 ? (day.edits / day.total) * 100 : 0;
              const copyPart = day.total > 0 ? (day.copies / day.total) * 100 : 0;

              return (
                <div
                  key={day.key}
                  title={`${day.label}: ${day.total} (${t.analyticsWeeklyCreates}: ${
                    day.creates + day.inspirations
                  }, ${t.analyticsWeeklyEdits}: ${day.edits}, ${t.analyticsWeeklyCopies}: ${
                    day.copies
                  })`}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                >
                  <span className="text-[11px] font-bold text-slate-700 tabular-nums dark:text-slate-200">
                    {day.total}
                  </span>
                  <div className="nova-inset flex w-full max-w-[40px] flex-1 items-end rounded-lg p-1">
                    {day.total > 0 && (
                      <div
                        className="flex w-full flex-col overflow-hidden rounded-md transition-all duration-300"
                        style={{height: `${Math.max(totalPct, 10)}%`}}
                      >
                        {copyPart > 0 && (
                          <div className="w-full bg-indigo-500" style={{height: `${copyPart}%`}} />
                        )}
                        {editPart > 0 && (
                          <div className="w-full bg-sky-500" style={{height: `${editPart}%`}} />
                        )}
                        {createPart > 0 && (
                          <div className="w-full bg-emerald-500" style={{height: `${createPart}%`}} />
                        )}
                      </div>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">{day.label}</span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
};
