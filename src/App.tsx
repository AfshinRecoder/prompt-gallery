import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowUpDown,
  BarChart3,
  ChevronDown,
  ClipboardList,
  Grid2X2,
  Images,
  LayoutGrid,
  Lock,
  Menu,
  Play,
  Plus,
  Search,
  Settings,
  Sparkles,
  Square,
  Star,
  User,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import {
  deleteInspirationItem,
  deletePromptEntry,
  generateId,
  getAllActivityEvents,
  getAllInspirations,
  getAllPrompts,
  getAllUsers,
  getStorageStats,
  incrementPromptCopyCount,
  logActivityEvent,
  saveInspirationItem,
  savePromptEntry,
  seedStarterDataIfNeeded,
} from './db/promptDb';
import {
  ActivityEvent,
  AppView,
  GridDensity,
  GUEST_USER_ID,
  InspirationItem,
  Language,
  PromptEntry,
  PromptStatus,
  SortMode,
  StorageStats,
  ThemeMode,
  UserProfile,
} from './types/prompt';
import {TRANSLATIONS} from './i18n';
import {PromptCard} from './components/PromptCard';
import {PromptEditorModal} from './components/PromptEditorModal';
import {PromptLightboxModal} from './components/PromptLightboxModal';
import {BackupStoragePanel} from './components/BackupStoragePanel';
import {LiquidGlassLogin} from './components/LiquidGlassLogin';
import {UserManagementModal} from './components/UserManagementModal';
import {ReviewPromptsView} from './components/ReviewPromptsView';
import {HeroSection} from './components/HeroSection';
import {InspirationHubView} from './components/InspirationHubView';
import {InspirationEditorModal} from './components/InspirationEditorModal';
import {PromptAnalyticsView} from './components/PromptAnalyticsView';
import {useOnlineStatus} from './hooks/useOnlineStatus';

const THEME_STORAGE_KEY = 'pv_theme';
const LANG_STORAGE_KEY = 'pv_lang';
const GRID_STORAGE_KEY = 'pv_grid';
const SORT_STORAGE_KEY = 'pv_sort';

function readInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function readInitialLang(): Language {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    return saved === 'en' ? 'en' : 'fa';
  } catch {
    return 'fa';
  }
}

function readInitialGrid(): GridDensity {
  try {
    const saved = localStorage.getItem(GRID_STORAGE_KEY);
    if (saved === '2' || saved === '3' || saved === '4') return saved;
    return '3';
  } catch {
    return '3';
  }
}

function readInitialSort(): SortMode {
  try {
    const saved = localStorage.getItem(SORT_STORAGE_KEY);
    if (saved === 'newest' || saved === 'oldest' || saved === 'mostUsed' || saved === 'az') {
      return saved;
    }
    return 'newest';
  } catch {
    return 'newest';
  }
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);
  const [lang, setLang] = useState<Language>(readInitialLang);
  const t = TRANSLATIONS[lang];

  const [view, setView] = useState<AppView>('gallery');
  const [prompts, setPrompts] = useState<PromptEntry[]>([]);
  const [inspirations, setInspirations] = useState<InspirationItem[]>([]);
  const [activityEvents, setActivityEvents] = useState<ActivityEvent[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [stats, setStats] = useState<StorageStats>({
    promptCount: 0,
    variationCount: 0,
    imageCount: 0,
    totalImageBytes: 0,
    browserUsageBytes: 0,
    browserQuotaBytes: 0,
    isPersisted: false,
  });
  const [loading, setLoading] = useState(true);

  // Multi-user optional session state
  const [activeUserId, setActiveUserId] = useState<string>(GUEST_USER_ID);
  const [showLoginScreen, setShowLoginScreen] = useState<boolean>(false);
  const [showUsersModal, setShowUsersModal] = useState<boolean>(false);

  // Hamburger Menu state
  const [menuOpen, setMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [gridDensity, setGridDensity] = useState<GridDensity>(readInitialGrid);
  const [sortMode, setSortMode] = useState<SortMode>(readInitialSort);

  const [slideshowEnabled, setSlideshowEnabled] = useState(false);
  const [slideshowIntervalMs, setSlideshowIntervalMs] = useState<number>(2400);
  const [slideshowTick, setSlideshowTick] = useState(0);

  const [editorState, setEditorState] = useState<{
    prompt: PromptEntry | null;
    mode: PromptStatus;
    promotingFromReview?: boolean;
    prefill?: {title?: string; promptText?: string};
  } | null>(null);
  const [inspirationEditorItem, setInspirationEditorItem] = useState<
    InspirationItem | null | undefined
  >(undefined);
  const [lightboxState, setLightboxState] = useState<{
    promptId: string;
    initialSlot: number;
  } | null>(null);

  const isOnline = useOnlineStatus();

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore
    }
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#030711' : '#EAF2FB');
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore
    }
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'fa' ? 'rtl' : 'ltr';
    document.title = TRANSLATIONS[lang].appTitleTag;
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(GRID_STORAGE_KEY, gridDensity);
    } catch {
      // Ignore
    }
  }, [gridDensity]);

  useEffect(() => {
    try {
      localStorage.setItem(SORT_STORAGE_KEY, sortMode);
    } catch {
      // Ignore
    }
  }, [sortMode]);

  const refreshData = useCallback(async () => {
    const [allPrompts, allInspirations, allActivity, allUsers, currentStats] = await Promise.all([
      getAllPrompts(),
      getAllInspirations(),
      getAllActivityEvents(),
      getAllUsers(),
      getStorageStats(),
    ]);
    setPrompts(allPrompts);
    setInspirations(allInspirations);
    setActivityEvents(allActivity);
    setUsers(allUsers);
    setStats(currentStats);
    return {allPrompts, allInspirations, allActivity, allUsers};
  }, []);

  useEffect(() => {
    let mounted = true;
    async function init() {
      try {
        await seedStarterDataIfNeeded();
        if (mounted) {
          const {allUsers} = await refreshData();
          if (mounted && allUsers.length > 0) {
            setShowLoginScreen(true);
          }
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    init();
    return () => {
      mounted = false;
    };
  }, [refreshData]);

  // Close Hamburger menu when clicking outside or pressing Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!slideshowEnabled) return;
    const id = window.setInterval(() => {
      setSlideshowTick((prev) => prev + 1);
    }, slideshowIntervalMs);
    return () => window.clearInterval(id);
  }, [slideshowEnabled, slideshowIntervalMs]);

  const activeUser = useMemo(() => {
    if (activeUserId === GUEST_USER_ID) return null;
    return users.find((u) => u.id === activeUserId) ?? null;
  }, [users, activeUserId]);

  const userPrompts = useMemo(() => {
    const effectiveOwner = activeUser ? activeUser.id : GUEST_USER_ID;
    return prompts.filter((p) => (p.ownerId || GUEST_USER_ID) === effectiveOwner);
  }, [prompts, activeUser]);

  const galleryPrompts = useMemo(() => {
    return userPrompts.filter((p) => p.status !== 'review');
  }, [userPrompts]);

  const reviewPrompts = useMemo(() => {
    return userPrompts.filter((p) => p.status === 'review');
  }, [userPrompts]);

  const userInspirations = useMemo(() => {
    const effectiveOwner = activeUser ? activeUser.id : GUEST_USER_ID;
    return inspirations.filter((it) => (it.ownerId || GUEST_USER_ID) === effectiveOwner);
  }, [inspirations, activeUser]);

  const userActivityEvents = useMemo(() => {
    const effectiveOwner = activeUser ? activeUser.id : GUEST_USER_ID;
    return activityEvents.filter((ev) => (ev.ownerId || GUEST_USER_ID) === effectiveOwner);
  }, [activityEvents, activeUser]);

  const guestPromptCount = useMemo(() => {
    return prompts.filter((p) => (p.ownerId || GUEST_USER_ID) === GUEST_USER_ID).length;
  }, [prompts]);

  const filteredPrompts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = galleryPrompts.filter((p) => {
      if (onlyFavorites && !p.isFavorite) return false;
      if (!q) return true;

      if (p.title.toLowerCase().includes(q)) return true;
      return p.variations.some(
        (v) => v.label.toLowerCase().includes(q) || v.promptText.toLowerCase().includes(q),
      );
    });

    const sorted = [...list];
    if (sortMode === 'oldest') {
      sorted.sort((a, b) => a.createdAt - b.createdAt);
    } else if (sortMode === 'mostUsed') {
      sorted.sort(
        (a, b) => (b.copyCount ?? 0) - (a.copyCount ?? 0) || b.createdAt - a.createdAt,
      );
    } else if (sortMode === 'az') {
      const locale = lang === 'fa' ? 'fa' : 'en';
      sorted.sort((a, b) => a.title.localeCompare(b.title, locale, {sensitivity: 'base'}));
    } else {
      sorted.sort((a, b) => b.createdAt - a.createdAt);
    }
    return sorted;
  }, [galleryPrompts, searchQuery, onlyFavorites, sortMode, lang]);

  const activeLightboxPrompt = useMemo(() => {
    if (!lightboxState) return null;
    return prompts.find((p) => p.id === lightboxState.promptId) ?? null;
  }, [prompts, lightboxState]);

  const handleSelectVariation = async (promptId: string, variationId: string) => {
    const target = prompts.find((p) => p.id === promptId);
    if (!target || target.activeVariationId === variationId) return;
    const updated: PromptEntry = {...target, activeVariationId: variationId};
    setPrompts((prev) => prev.map((p) => (p.id === promptId ? updated : p)));
    await savePromptEntry(updated);
  };

  const handleToggleFavorite = async (promptId: string) => {
    const target = prompts.find((p) => p.id === promptId);
    if (!target) return;
    const updated: PromptEntry = {
      ...target,
      isFavorite: !target.isFavorite,
      updatedAt: Date.now(),
    };
    setPrompts((prev) => prev.map((p) => (p.id === promptId ? updated : p)));
    await savePromptEntry(updated);
  };

  const handleCopyPrompt = useCallback(
    async (promptId: string) => {
      const owner = activeUser ? activeUser.id : GUEST_USER_ID;
      setPrompts((prev) =>
        prev.map((p) => (p.id === promptId ? {...p, copyCount: (p.copyCount ?? 0) + 1} : p)),
      );
      await incrementPromptCopyCount(promptId);
      await logActivityEvent(owner, 'copy', promptId);
      const allActivity = await getAllActivityEvents();
      setActivityEvents(allActivity);
    },
    [activeUser],
  );

  const handleSavePrompt = async (entry: PromptEntry) => {
    const isExisting = prompts.some((p) => p.id === entry.id);
    await savePromptEntry(entry);
    await logActivityEvent(
      entry.ownerId || (activeUser ? activeUser.id : GUEST_USER_ID),
      isExisting ? 'edit' : 'create',
      entry.id,
    );
    await refreshData();
  };

  const handleDuplicatePrompt = async (source: PromptEntry) => {
    const now = Date.now();
    const variations = source.variations.map((v) => ({
      ...v,
      id: generateId('var'),
      imageIds: [...v.imageIds],
    }));
    const copy: PromptEntry = {
      ...source,
      id: generateId('prompt'),
      ownerId: activeUser ? activeUser.id : GUEST_USER_ID,
      title: `${source.title} (Copy)`,
      copyCount: 0,
      activeVariationId: variations[0]?.id ?? '',
      variations,
      createdAt: now,
      updatedAt: now,
    };
    await savePromptEntry(copy);
    await logActivityEvent(copy.ownerId, 'create', copy.id, now);
    await refreshData();
    setLightboxState(null);
  };

  const handleDeletePrompt = async (promptId: string) => {
    await deletePromptEntry(promptId);
    setLightboxState(null);
    setEditorState(null);
    await refreshData();
  };

  const handleSaveInspiration = async (item: InspirationItem) => {
    const isExisting = inspirations.some((it) => it.id === item.id);
    await saveInspirationItem(item);
    await logActivityEvent(
      item.ownerId || (activeUser ? activeUser.id : GUEST_USER_ID),
      isExisting ? 'edit' : 'inspiration',
      item.id,
    );
    await refreshData();
  };

  const handleDeleteInspiration = async (id: string) => {
    await deleteInspirationItem(id);
    setInspirationEditorItem(undefined);
    await refreshData();
  };

  const handleUsersChanged = async (switchToUserId?: string) => {
    const {allUsers} = await refreshData();
    if (switchToUserId) {
      setActiveUserId(switchToUserId);
      setShowLoginScreen(false);
    } else if (activeUserId !== GUEST_USER_ID && !allUsers.some((u) => u.id === activeUserId)) {
      setActiveUserId(GUEST_USER_ID);
    }
  };

  const gridClassName = useMemo(() => {
    if (gridDensity === '2') {
      return 'grid grid-cols-1 gap-6 md:grid-cols-2';
    }
    if (gridDensity === '4') {
      return 'grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4';
    }
    return 'grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3';
  }, [gridDensity]);

  // While the local database is still loading, show a neutral splash instead of
  // the gallery shell, so the home page never flashes before the login screen.
  if (loading) {
    return (
      <div className="nova-canvas flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-sky-500/25 border-t-sky-500" />
          <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
            {t.appTitleTag}
          </span>
        </div>
      </div>
    );
  }

  // Show Liquid Glass Login Screen if users exist and session is locked / awaiting selection
  if (!loading && showLoginScreen && users.length > 0) {
    return (
      <>
        <LiquidGlassLogin
          users={users}
          theme={theme}
          lang={lang}
          t={t}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onToggleLang={() => setLang((prev) => (prev === 'fa' ? 'en' : 'fa'))}
          onLoginSuccess={(uid) => {
            setActiveUserId(uid);
            setShowLoginScreen(false);
          }}
          onOpenCreateUser={() => setShowUsersModal(true)}
        />
        {showUsersModal && (
          <UserManagementModal
            users={users}
            activeUserId={GUEST_USER_ID}
            guestPromptCount={guestPromptCount}
            t={t}
            onClose={() => setShowUsersModal(false)}
            onUsersChanged={handleUsersChanged}
          />
        )}
      </>
    );
  }

  return (
    <div className="nova-canvas min-h-screen text-slate-900 transition-colors duration-200 dark:text-slate-100">
      {/* Top Bar with Prominent Hamburger Menu next to Brand Title */}
      <header className="nova-header sticky top-0 z-30">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          {/* Zone 1: Clear Hamburger Menu Button + Brand Wordmark */}
          <div ref={menuContainerRef} className="relative flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-label={t.menuLabel}
              className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                menuOpen
                  ? 'border border-sky-400/70 bg-sky-500/15 text-sky-700 shadow-sm dark:border-sky-400/50 dark:bg-sky-400/15 dark:text-sky-300'
                  : 'nova-btn-ghost'
              }`}
            >
              <Menu className="h-4 w-4 shrink-0" />
              <span>{t.menuLabel}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
                  menuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* Hamburger Dropdown Menu */}
            {menuOpen && (
              <div
                className={`nova-modal absolute top-full ${
                  lang === 'fa' ? 'right-0' : 'left-0'
                } z-50 mt-2.5 w-72 overflow-hidden rounded-2xl p-2`}
              >
                {/* Current User Summary */}
                <div className="nova-inset mb-1.5 flex items-center gap-2.5 rounded-xl px-3 py-2.5">
                  {activeUser ? (
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-slate-950 shadow-sm"
                      style={{backgroundColor: activeUser.accentColor || '#38BDF8'}}
                    >
                      {activeUser.name.trim().charAt(0).toUpperCase() || 'U'}
                    </div>
                  ) : (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/15 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {activeUser ? activeUser.name : t.guestUserName}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {activeUser
                        ? activeUser.passwordHash
                          ? t.passwordProtectedLabel
                          : t.noPasswordLabel
                        : t.guestUserSub}
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setView('gallery');
                      setMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                      view === 'gallery'
                        ? 'bg-sky-500/15 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300 font-semibold'
                        : 'text-slate-700 hover:bg-sky-500/[0.08] dark:text-slate-200 dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    <Images className="h-4 w-4 shrink-0" />
                    <span>{t.navGallery}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setView('review');
                      setMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                      view === 'review'
                        ? 'bg-sky-500/15 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300 font-semibold'
                        : 'text-slate-700 hover:bg-sky-500/[0.08] dark:text-slate-200 dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <ClipboardList className="h-4 w-4 shrink-0" />
                      <span className="truncate">{t.navReview}</span>
                    </span>
                    {reviewPrompts.length > 0 && (
                      <span className="rounded-md bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-sky-700 dark:bg-sky-400/20 dark:text-sky-300">
                        {reviewPrompts.length}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setView('inspiration');
                      setMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                      view === 'inspiration'
                        ? 'bg-sky-500/15 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300 font-semibold'
                        : 'text-slate-700 hover:bg-sky-500/[0.08] dark:text-slate-200 dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Sparkles className="h-4 w-4 shrink-0" />
                      <span className="truncate">{t.navInspiration}</span>
                    </span>
                    {userInspirations.length > 0 && (
                      <span className="rounded-md bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-sky-700 dark:bg-sky-400/20 dark:text-sky-300">
                        {userInspirations.length}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setView('analytics');
                      setMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                      view === 'analytics'
                        ? 'bg-sky-500/15 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300 font-semibold'
                        : 'text-slate-700 hover:bg-sky-500/[0.08] dark:text-slate-200 dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    <BarChart3 className="h-4 w-4 shrink-0" />
                    <span>{t.navAnalytics}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setView('storage');
                      setMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                      view === 'storage'
                        ? 'bg-sky-500/15 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300 font-semibold'
                        : 'text-slate-700 hover:bg-sky-500/[0.08] dark:text-slate-200 dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    <Settings className="h-4 w-4 shrink-0" />
                    <span>{t.navBackup}</span>
                  </button>

                  <div className="my-1 h-px bg-slate-900/10 dark:bg-sky-300/15" />

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setShowUsersModal(true);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-sky-500/[0.08] dark:text-slate-200 dark:hover:bg-white/[0.06] cursor-pointer"
                  >
                    <Users className="h-4 w-4 shrink-0" />
                    <span>{t.navUsers}</span>
                  </button>

                  {users.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setActiveUserId(GUEST_USER_ID);
                        setShowLoginScreen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium text-sky-700 transition-colors hover:bg-sky-500/10 dark:text-sky-300 cursor-pointer"
                    >
                      <Lock className="h-4 w-4 shrink-0" />
                      <span>{t.switchUserLock}</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Zone 3: Active Profile Quick Switch (if users exist) + Primary CTA */}
          <div className="flex items-center gap-2.5 shrink-0">
            {users.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setActiveUserId(GUEST_USER_ID);
                  setShowLoginScreen(true);
                }}
                title={t.switchUserLock}
                className="nova-btn-ghost inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                {activeUser ? (
                  <span
                    className="flex h-4 w-4 items-center justify-center rounded text-[10px] font-bold text-slate-950"
                    style={{backgroundColor: activeUser.accentColor || '#38BDF8'}}
                  >
                    {activeUser.name.trim().charAt(0).toUpperCase() || 'U'}
                  </span>
                ) : (
                  <User className="h-3.5 w-3.5" />
                )}
                <span className="hidden sm:inline max-w-[100px] truncate">
                  {activeUser ? activeUser.name : t.guestUserName}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (view === 'inspiration') {
                  setInspirationEditorItem(null);
                } else {
                  setEditorState({
                    prompt: null,
                    mode: view === 'review' ? 'review' : 'published',
                  });
                }
              }}
              className="nova-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>
                {view === 'inspiration'
                  ? t.inspNewBtn
                  : view === 'review'
                    ? t.reviewNewBtn
                    : t.newPrompt}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      {view === 'gallery' && (
        <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
          <HeroSection />
          {/* Workspace Toolbar */}
          <div className="nova-glass mb-6 flex flex-col gap-4 rounded-2xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Search Box */}
              <div className="relative min-w-[220px] flex-1 max-w-md">
                <Search
                  className={`pointer-events-none absolute ${
                    lang === 'fa' ? 'right-3' : 'left-3'
                  } top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-sky-300/60`}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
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

              {/* Controls: Top Slideshow Toggle + 2/3/4 Grid Size */}
              <div className="flex flex-wrap items-center gap-2.5">
                {/* Top Slideshow ON/OFF Toggle */}
                <div className="nova-inset flex items-center gap-2 rounded-xl px-3 py-1.5">
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer select-none whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={slideshowEnabled}
                      onChange={(e) => {
                        const next = e.target.checked;
                        setSlideshowEnabled(next);
                        if (next) setSlideshowTick(0);
                      }}
                      className="h-4 w-4 rounded border-sky-300 accent-sky-500 cursor-pointer dark:border-sky-400/30"
                    />
                    <Play
                      className={`h-3.5 w-3.5 ${
                        slideshowEnabled
                          ? 'fill-sky-500 text-sky-500 dark:fill-sky-400 dark:text-sky-400'
                          : 'text-slate-400'
                      }`}
                    />
                    <span>{t.slideshowLabel}</span>
                  </label>

                  {slideshowEnabled && (
                    <select
                      aria-label={t.slideshowLabel}
                      value={slideshowIntervalMs}
                      onChange={(e) => setSlideshowIntervalMs(Number(e.target.value))}
                      className="border-s border-sky-300/40 bg-transparent ps-2 text-[11px] font-medium text-sky-700 focus:outline-none dark:border-sky-400/20 dark:text-sky-300 cursor-pointer"
                    >
                      <option
                        value={1200}
                        className="bg-white text-slate-900 dark:bg-[#0B1528] dark:text-slate-100"
                      >
                        {t.slideshowSpeedFast}
                      </option>
                      <option
                        value={2400}
                        className="bg-white text-slate-900 dark:bg-[#0B1528] dark:text-slate-100"
                      >
                        {t.slideshowSpeedBalanced}
                      </option>
                      <option
                        value={3800}
                        className="bg-white text-slate-900 dark:bg-[#0B1528] dark:text-slate-100"
                      >
                        {t.slideshowSpeedSlow}
                      </option>
                    </select>
                  )}
                </div>

                {/* Grid Size Switcher (2 Large / 3 Medium / 4 Compact) */}
                <div className="nova-inset flex items-center gap-1 rounded-xl p-1">
                  <button
                    type="button"
                    onClick={() => setGridDensity('2')}
                    title={t.grid2}
                    aria-label={t.grid2}
                    className={`rounded-lg p-1.5 transition-colors cursor-pointer ${
                      gridDensity === '2'
                        ? 'bg-white text-sky-600 shadow-sm dark:bg-sky-400/20 dark:text-sky-300'
                        : 'text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200'
                    }`}
                  >
                    <Square className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setGridDensity('3')}
                    title={t.grid3}
                    aria-label={t.grid3}
                    className={`rounded-lg p-1.5 transition-colors cursor-pointer ${
                      gridDensity === '3'
                        ? 'bg-white text-sky-600 shadow-sm dark:bg-sky-400/20 dark:text-sky-300'
                        : 'text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200'
                    }`}
                  >
                    <Grid2X2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setGridDensity('4')}
                    title={t.grid4}
                    aria-label={t.grid4}
                    className={`rounded-lg p-1.5 transition-colors cursor-pointer ${
                      gridDensity === '4'
                        ? 'bg-white text-sky-600 shadow-sm dark:bg-sky-400/20 dark:text-sky-300'
                        : 'text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200'
                    }`}
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Minimal Filter & Sort Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sky-200/60 pt-3 dark:border-sky-300/10">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setOnlyFavorites(false)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    !onlyFavorites
                      ? 'nova-btn-primary font-semibold'
                      : 'text-slate-600 hover:bg-sky-500/10 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-slate-100'
                  }`}
                >
                  {t.allPrompts}
                </button>

                <button
                  type="button"
                  onClick={() => setOnlyFavorites(true)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    onlyFavorites
                      ? 'nova-btn-primary font-semibold'
                      : 'text-slate-600 hover:bg-sky-500/10 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-slate-100'
                  }`}
                >
                  <Star className={`h-3.5 w-3.5 ${onlyFavorites ? 'fill-current' : ''}`} />
                  <span>{t.favoritesOnly}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* Sort Selector */}
                <label className="nova-inset inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-xs text-slate-700 dark:text-slate-300">
                  <ArrowUpDown className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                  <select
                    aria-label={t.sortLabel}
                    value={sortMode}
                    onChange={(e) => setSortMode(e.target.value as SortMode)}
                    className="bg-transparent py-0.5 text-xs font-medium text-slate-800 focus:outline-none dark:text-slate-200 cursor-pointer"
                  >
                    <option
                      value="newest"
                      className="bg-white text-slate-900 dark:bg-[#0B1528] dark:text-slate-100"
                    >
                      {t.sortNewest}
                    </option>
                    <option
                      value="oldest"
                      className="bg-white text-slate-900 dark:bg-[#0B1528] dark:text-slate-100"
                    >
                      {t.sortOldest}
                    </option>
                    <option
                      value="mostUsed"
                      className="bg-white text-slate-900 dark:bg-[#0B1528] dark:text-slate-100"
                    >
                      {t.sortMostUsed}
                    </option>
                    <option
                      value="az"
                      className="bg-white text-slate-900 dark:bg-[#0B1528] dark:text-slate-100"
                    >
                      {t.sortAZ}
                    </option>
                  </select>
                </label>

                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                  {t.countPrompts(filteredPrompts.length, stats.imageCount)}
                </span>
              </div>
            </div>
          </div>

          {/* Gallery Grid */}
          {loading ? (
            <div className={gridClassName}>
              {[1, 2, 3].map((n) => (
                <div key={n} className="nova-glass overflow-hidden rounded-2xl">
                  <div className="aspect-[4/3] w-full animate-pulse bg-sky-200/40 dark:bg-sky-400/10" />
                  <div className="space-y-3 p-4">
                    <div className="h-4 w-2/3 animate-pulse rounded bg-sky-200/50 dark:bg-sky-400/15" />
                    <div className="h-10 w-full animate-pulse rounded bg-sky-100/60 dark:bg-sky-400/10" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredPrompts.length === 0 ? (
            <div className="nova-glass flex flex-col items-center justify-center rounded-2xl px-6 py-16 text-center">
              <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100">
                {galleryPrompts.length === 0 ? t.emptyNoPromptsTitle : t.emptyFilteredTitle}
              </h3>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {galleryPrompts.length === 0 ? t.emptyNoPromptsDesc : t.emptyFilteredDesc}
              </p>
              <div className="mt-5 flex items-center gap-3">
                {galleryPrompts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setOnlyFavorites(false);
                    }}
                    className="nova-btn-ghost rounded-xl px-4 py-2 text-xs font-medium cursor-pointer"
                  >
                    {t.showAllPrompts}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setEditorState({prompt: null, mode: 'published'})}
                  className="nova-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>{t.addFirstPrompt}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className={gridClassName}>
              {filteredPrompts.map((prompt) => (
                <PromptCard
                  key={prompt.id}
                  prompt={prompt}
                  t={t}
                  lang={lang}
                  slideshowEnabled={slideshowEnabled}
                  slideshowTick={slideshowTick}
                  onSelectVariation={handleSelectVariation}
                  onToggleFavorite={handleToggleFavorite}
                  onCopyPrompt={handleCopyPrompt}
                  onOpenLightbox={(p, slot) =>
                    setLightboxState({promptId: p.id, initialSlot: slot})
                  }
                  onEdit={(p) => setEditorState({prompt: p, mode: 'published'})}
                />
              ))}
            </div>
          )}
        </main>
      )}

      {view === 'review' && (
        <ReviewPromptsView
          prompts={reviewPrompts}
          t={t}
          lang={lang}
          onAddNew={() => setEditorState({prompt: null, mode: 'review'})}
          onEdit={(p) => setEditorState({prompt: p, mode: 'review'})}
          onPromoteToGallery={(p) =>
            setEditorState({prompt: p, mode: 'published', promotingFromReview: true})
          }
          onSelectVariation={handleSelectVariation}
          onDelete={handleDeletePrompt}
        />
      )}

      {view === 'inspiration' && (
        <InspirationHubView
          items={userInspirations}
          t={t}
          lang={lang}
          onAddNew={() => setInspirationEditorItem(null)}
          onEdit={(item) => setInspirationEditorItem(item)}
          onDelete={handleDeleteInspiration}
          onSendToReview={(item) => {
            setEditorState({
              prompt: null,
              mode: 'review',
              prefill: {
                title: item.caption || '',
                promptText: item.rawIdea || item.caption || '',
              },
            });
          }}
        />
      )}

      {view === 'analytics' && (
        <PromptAnalyticsView
          prompts={userPrompts}
          inspirations={userInspirations}
          activityEvents={userActivityEvents}
          t={t}
          lang={lang}
          onInspectPrompt={(p) => {
            if (p.status === 'review') {
              setEditorState({prompt: p, mode: 'review'});
            } else {
              setLightboxState({promptId: p.id, initialSlot: 0});
            }
          }}
        />
      )}

      {view === 'storage' && (
        <BackupStoragePanel
          stats={stats}
          activeUser={activeUser}
          users={users}
          t={t}
          theme={theme}
          lang={lang}
          onChangeTheme={setTheme}
          onChangeLang={setLang}
          onRefresh={async () => {
            setSortMode(readInitialSort());
            await refreshData();
          }}
          onBackupRestored={async () => {
            setSortMode(readInitialSort());
            const {allUsers} = await refreshData();
            if (allUsers.some((u) => Boolean(u.passwordHash))) {
              setActiveUserId(GUEST_USER_ID);
              setView('gallery');
              setShowLoginScreen(true);
            }
          }}
        />
      )}

      {/* Modals */}
      {editorState && (
        <PromptEditorModal
          initialPrompt={editorState.prompt}
          ownerId={activeUser ? activeUser.id : GUEST_USER_ID}
          mode={editorState.mode}
          promotingFromReview={editorState.promotingFromReview}
          prefill={editorState.prefill}
          t={t}
          onClose={() => setEditorState(null)}
          onSave={handleSavePrompt}
          onDelete={handleDeletePrompt}
        />
      )}

      {inspirationEditorItem !== undefined && (
        <InspirationEditorModal
          initialItem={inspirationEditorItem}
          ownerId={activeUser ? activeUser.id : GUEST_USER_ID}
          t={t}
          onClose={() => setInspirationEditorItem(undefined)}
          onSave={handleSaveInspiration}
          onDelete={handleDeleteInspiration}
        />
      )}

      {activeLightboxPrompt && lightboxState && (
        <PromptLightboxModal
          prompt={activeLightboxPrompt}
          initialSlotIndex={lightboxState.initialSlot}
          t={t}
          onClose={() => setLightboxState(null)}
          onSelectVariation={handleSelectVariation}
          onToggleFavorite={handleToggleFavorite}
          onCopyPrompt={handleCopyPrompt}
          onEdit={(p) => {
            setLightboxState(null);
            setEditorState({prompt: p, mode: 'published'});
          }}
          onDuplicate={handleDuplicatePrompt}
          onDelete={handleDeletePrompt}
        />
      )}

      {showUsersModal && (
        <UserManagementModal
          users={users}
          activeUserId={activeUser ? activeUser.id : GUEST_USER_ID}
          guestPromptCount={guestPromptCount}
          t={t}
          onClose={() => setShowUsersModal(false)}
          onUsersChanged={handleUsersChanged}
        />
      )}

      {/* Offline Status Pill */}
      {!isOnline && (
        <div className="nova-glass fixed bottom-4 left-4 z-40 flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium text-sky-700 dark:text-sky-300">
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>{t.offlineBanner}</span>
        </div>
      )}
    </div>
  );
}
