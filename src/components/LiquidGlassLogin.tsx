import React, {useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Crown,
  Eye,
  EyeOff,
  KeyRound,
  Languages,
  Lock,
  Moon,
  Plus,
  Sun,
  User,
  UserCheck,
} from 'lucide-react';
import {GUEST_USER_ID, Language, ThemeMode, UserProfile} from '../types/prompt';
import {Translations} from '../i18n';
import {verifyPassword} from '../db/auth';

interface LiquidGlassLoginProps {
  users: UserProfile[];
  theme: ThemeMode;
  lang: Language;
  t: Translations;
  onToggleTheme: () => void;
  onToggleLang: () => void;
  onLoginSuccess: (userId: string) => void;
  onOpenCreateUser: () => void;
}

export const LiquidGlassLogin: React.FC<LiquidGlassLoginProps> = ({
  users,
  theme,
  lang,
  t,
  onToggleTheme,
  onToggleLang,
  onLoginSuccess,
  onOpenCreateUser,
}) => {
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const handleSelectProfile = (user: UserProfile) => {
    setErrorMsg(null);
    setPasswordInput('');
    if (!user.passwordHash) {
      onLoginSuccess(user.id);
      return;
    }
    setSelectedUser(user);
  };

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    setChecking(true);
    setErrorMsg(null);
    try {
      const ok = await verifyPassword(
        passwordInput,
        selectedUser.passwordSalt,
        selectedUser.passwordHash,
      );
      if (ok) {
        onLoginSuccess(selectedUser.id);
      } else {
        setErrorMsg(t.wrongPassword);
      }
    } finally {
      setChecking(false);
    }
  };

  const BackIcon = lang === 'fa' ? ArrowRight : ArrowLeft;

  return (
    <div className="nova-canvas relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-10 transition-colors duration-300">
      {/* Liquid Ambient Refraction Orbs (Day Ice Crystal & Night Midnight Sapphire) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-24 h-[460px] w-[460px] rounded-full bg-sky-300/45 blur-[110px] dark:bg-sky-500/20" />
        <div className="absolute -bottom-36 -right-24 h-[520px] w-[520px] rounded-full bg-indigo-300/35 blur-[120px] dark:bg-blue-600/20" />
        <div className="absolute top-1/3 right-1/4 h-[360px] w-[360px] rounded-full bg-cyan-200/35 blur-[110px] dark:bg-cyan-500/12" />
        <div className="absolute top-1/2 left-1/2 h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/70 blur-[90px] dark:bg-sky-400/[0.06]" />
      </div>

      {/* Top Floating Preferences Strip */}
      <div className="relative z-10 mb-6 flex w-full max-w-xl items-center justify-between gap-4">
        <span className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">
          {t.appName}
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="nova-btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition cursor-pointer"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5 text-sky-400" />
                <span>{t.lightMode}</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-slate-700" />
                <span>{t.darkMode}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleLang}
            className="nova-btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition cursor-pointer"
          >
            <Languages className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
            <span>{lang === 'fa' ? 'EN' : 'فارسی'}</span>
          </button>
        </div>
      </div>

      {/* Main Liquid Glass Container */}
      <div className="nova-glass relative z-10 w-full max-w-xl rounded-3xl p-6 sm:p-8">
        {/* Specular Top Edge Highlight */}
        <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent dark:via-sky-300/45" />

        {!selectedUser ? (
          <div>
            <div className="text-center">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                {t.loginTitle}
              </h1>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300/80">
                {t.loginSubtitle}
              </p>
            </div>

            {/* User Profile Glass Cards */}
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {users.map((user) => {
                const initial = user.name.trim().charAt(0).toUpperCase() || 'U';
                const hasPass = Boolean(user.passwordHash);
                return (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => handleSelectProfile(user)}
                    className="nova-glass nova-glass-hover group flex items-center gap-3.5 rounded-2xl p-3.5 text-start transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
                  >
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-base font-bold text-slate-950 shadow-sm"
                      style={{backgroundColor: user.accentColor || '#38BDF8'}}
                    >
                      {initial}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                        <span className="truncate">{user.name}</span>
                        {user.role === 'admin' && (
                          <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-300">
                            <Crown className="h-2.5 w-2.5" />
                            <span>{t.adminBadge}</span>
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                        {hasPass ? (
                          <>
                            <Lock className="h-3 w-3 text-sky-600 dark:text-sky-400" />
                            <span>{t.passwordProtectedLabel}</span>
                          </>
                        ) : (
                          <span>{t.noPasswordLabel}</span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Divider */}
            <div className="my-5 h-px bg-slate-900/10 dark:bg-sky-300/15" />

            {/* Optional Guest Entry + Create Profile */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onLoginSuccess(GUEST_USER_ID)}
                className="nova-btn-ghost inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition whitespace-nowrap cursor-pointer"
              >
                <User className="h-4 w-4 text-slate-600 dark:text-sky-300" />
                <span>{t.continueAsGuest}</span>
              </button>

              <button
                type="button"
                onClick={onOpenCreateUser}
                className="nova-btn-primary inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold transition whitespace-nowrap cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>{t.createUserBtn}</span>
              </button>
            </div>
          </div>
        ) : (
          /* Liquid Glass Password Unlock Card */
          <form onSubmit={handleUnlockSubmit} className="space-y-5">
            <button
              type="button"
              onClick={() => {
                setSelectedUser(null);
                setErrorMsg(null);
                setPasswordInput('');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white cursor-pointer"
            >
              <BackIcon className="h-3.5 w-3.5" />
              <span>{t.backToUsers}</span>
            </button>

            <div className="flex items-center gap-3.5">
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-lg font-bold text-slate-950 shadow-md"
                style={{backgroundColor: selectedUser.accentColor || '#38BDF8'}}
              >
                {selectedUser.name.trim().charAt(0).toUpperCase() || 'U'}
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {t.enterPasswordPrompt(selectedUser.name)}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {t.passwordProtectedLabel}
                </p>
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-red-500/40 bg-red-500/15 px-3.5 py-2.5 text-xs font-medium text-red-700 backdrop-blur-md dark:text-red-300">
                {errorMsg}
              </div>
            )}

            <div className="relative">
              <KeyRound
                className={`pointer-events-none absolute ${
                  lang === 'fa' ? 'right-3.5' : 'left-3.5'
                } top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-sky-300/70`}
              />
              <input
                type={showPassword ? 'text' : 'password'}
                autoFocus
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder={t.passwordPlaceholder}
                className={`nova-inset w-full rounded-xl py-3 ${
                  lang === 'fa' ? 'pr-10 pl-10' : 'pl-10 pr-10'
                } text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-400 focus:outline-none dark:text-white dark:placeholder:text-slate-500`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className={`absolute ${
                  lang === 'fa' ? 'left-3' : 'right-3'
                } top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white cursor-pointer`}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <button
              type="submit"
              disabled={checking}
              className="nova-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
            >
              <UserCheck className="h-4 w-4" />
              <span>{t.unlockBtn}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
