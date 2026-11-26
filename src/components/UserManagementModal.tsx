import React, {useMemo, useState} from 'react';
import {AlertTriangle, Crown, KeyRound, Lock, Plus, ShieldCheck, Trash2, User, UserCheck, X} from 'lucide-react';
import {GUEST_USER_ID, UserProfile} from '../types/prompt';
import {Translations} from '../i18n';
import {generateSalt, hashPassword} from '../db/auth';
import {
  createUserProfile,
  deleteUserProfile,
  generateId,
  transferGuestPromptsToUser,
  updateUserProfileByCaller,
} from '../db/promptDb';

interface UserManagementModalProps {
  users: UserProfile[];
  activeUserId: string;
  guestPromptCount: number;
  t: Translations;
  onClose: () => void;
  onUsersChanged: (switchToUserId?: string) => Promise<void>;
}

const AVATAR_COLORS = ['#38BDF8', '#6366F1', '#2DD4BF', '#FB7185', '#A78BFA', '#F59E0B'];

export const UserManagementModal: React.FC<UserManagementModalProps> = ({
  users,
  activeUserId,
  guestPromptCount,
  t,
  onClose,
  onUsersChanged,
}) => {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [accentColor, setAccentColor] = useState(AVATAR_COLORS[0]);
  const [transferGuest, setTransferGuest] = useState(guestPromptCount > 0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(null);

  const activeUser = useMemo(() => {
    if (activeUserId === GUEST_USER_ID) return null;
    return users.find((u) => u.id === activeUserId) ?? null;
  }, [users, activeUserId]);

  const isCallerAdmin = activeUser?.role === 'admin';

  const canManageUser = (target: UserProfile) => {
    if (!activeUser || activeUserId === GUEST_USER_ID) return false;
    if (target.role === 'admin') return target.id === activeUser.id;
    return target.id === activeUser.id || isCallerAdmin;
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg(t.userNameRequired);
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      const salt = password.trim() ? generateSalt() : '';
      const passwordHash = password.trim() ? await hashPassword(password.trim(), salt) : '';
      const newUser: UserProfile = {
        id: generateId('user'),
        name: name.trim(),
        passwordHash,
        passwordSalt: salt,
        accentColor,
        createdAt: Date.now(),
      };
      const created = await createUserProfile(newUser);
      if (transferGuest && guestPromptCount > 0) {
        await transferGuestPromptsToUser(created.id);
      }
      setName('');
      setPassword('');
      await onUsersChanged(created.id);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleStartEdit = (user: UserProfile) => {
    if (!canManageUser(user)) return;
    setConfirmDeleteUserId(null);
    setEditingUserId(user.id);
    setEditName(user.name);
    setEditPassword('');
  };

  const handleSaveEdit = async (user: UserProfile, clearPassword = false) => {
    if (!canManageUser(user)) return;
    if (!editName.trim()) return;
    const isSelf = activeUserId !== GUEST_USER_ID && activeUserId === user.id;
    const canChangePassword = user.role !== 'admin' || isSelf;
    let nextSalt = user.passwordSalt;
    let nextHash = user.passwordHash;
    if (canChangePassword) {
      if (clearPassword) {
        nextSalt = '';
        nextHash = '';
      } else if (editPassword.trim()) {
        nextSalt = generateSalt();
        nextHash = await hashPassword(editPassword.trim(), nextSalt);
      }
    }

    await updateUserProfileByCaller(activeUserId, {
      ...user,
      name: editName.trim(),
      passwordSalt: nextSalt,
      passwordHash: nextHash,
    });
    setEditingUserId(null);
    await onUsersChanged();
  };

  const handleDeleteUser = async (userId: string) => {
    const target = users.find((u) => u.id === userId);
    if (!target || !canManageUser(target)) return;
    await deleteUserProfile(userId, activeUserId, true);
    setConfirmDeleteUserId(null);
    setEditingUserId(null);
    const nextActive = activeUserId === userId ? GUEST_USER_ID : undefined;
    await onUsersChanged(nextActive);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 dark:bg-[#020612]/80 p-3 sm:p-6 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="nova-modal flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-sky-200/60 px-6 py-4 dark:border-sky-400/15">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.usersModalTitle}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              {t.usersModalSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-sky-500/10 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {/* Role & privacy notice */}
          <div className="flex items-start gap-2.5 rounded-xl border border-sky-400/35 bg-sky-500/10 px-3.5 py-2.5 text-xs text-sky-800 dark:border-sky-400/25 dark:bg-sky-500/12 dark:text-sky-200">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
            <span className="leading-relaxed">{t.onlySelfManageHint}</span>
          </div>

          {/* Existing Users + Guest */}
          <div className="space-y-2.5">
            {/* Guest Row */}
            <div className="nova-inset flex items-center justify-between gap-3 rounded-xl p-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-300/60 bg-white/75 text-slate-700 dark:border-sky-400/20 dark:bg-sky-500/10 dark:text-slate-200">
                  <User className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {t.guestUserName}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t.guestUserSub}
                  </div>
                </div>
              </div>

              {activeUserId === GUEST_USER_ID ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 dark:text-sky-300">
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>{t.activeNowLabel}</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={async () => {
                    await onUsersChanged(GUEST_USER_ID);
                    onClose();
                  }}
                  className="nova-btn-ghost rounded-xl px-3 py-1.5 text-xs font-medium cursor-pointer"
                >
                  {t.switchToUserBtn}
                </button>
              )}
            </div>

            {/* Custom Users */}
            {users.map((user) => {
              const isSelf = activeUserId !== GUEST_USER_ID && activeUserId === user.id;
              const canManage = canManageUser(user);
              const isEditing = canManage && editingUserId === user.id;
              const isConfirmingDelete = canManage && confirmDeleteUserId === user.id;
              const isAdminUser = user.role === 'admin';

              return (
                <div
                  key={user.id}
                  className="nova-inset rounded-xl p-3"
                >
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="nova-inset rounded-xl px-3 py-2 text-xs text-slate-900 focus:border-sky-400 focus:outline-none dark:text-slate-100"
                        />
                        {!isAdminUser || isSelf ? (
                          <input
                            type="password"
                            value={editPassword}
                            onChange={(e) => setEditPassword(e.target.value)}
                            placeholder={t.editUserPasswordPlaceholder}
                            className="nova-inset rounded-xl px-3 py-2 text-xs text-slate-900 focus:border-sky-400 focus:outline-none dark:text-slate-100"
                          />
                        ) : (
                          <div className="flex items-center gap-2 rounded-xl border border-red-500/25 bg-red-500/[0.06] px-3 py-2 text-[11px] font-medium text-red-700 dark:border-red-500/25 dark:bg-red-500/10 dark:text-red-300">
                            <Lock className="h-3.5 w-3.5 shrink-0" />
                            <span>{t.adminPasswordImmutableHint}</span>
                          </div>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {(!isAdminUser || isSelf) && user.passwordHash && (
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(user, true)}
                            className="rounded-xl border border-sky-400/35 bg-sky-500/10 px-3 py-1.5 text-xs text-sky-700 hover:bg-sky-500/20 dark:text-sky-300 cursor-pointer"
                          >
                            {t.removePasswordBtn}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setEditingUserId(null)}
                          className="nova-btn-ghost rounded-xl px-3 py-1.5 text-xs cursor-pointer"
                        >
                          {t.cancel}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(user, false)}
                          className="nova-btn-primary rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                        >
                          {t.saveChanges}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-slate-950 shadow-sm"
                            style={{backgroundColor: user.accentColor || '#38BDF8'}}
                          >
                            {user.name.trim().charAt(0).toUpperCase() || 'U'}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                              <span>{user.name}</span>
                              {isAdminUser && (
                                <span className="inline-flex items-center gap-1 rounded-md border border-sky-400/30 bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-300">
                                  <Crown className="h-2.5 w-2.5" />
                                  <span>{t.adminBadge}</span>
                                </span>
                              )}
                              {isSelf && (
                                <span className="text-[11px] font-medium text-sky-600 dark:text-sky-400">
                                  · {t.activeNowLabel}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                              {user.passwordHash ? (
                                <>
                                  <Lock className="h-3 w-3 text-sky-500 dark:text-sky-400" />
                                  <span>{t.passwordProtectedLabel}</span>
                                </>
                              ) : (
                                <span>{t.noPasswordLabel}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        {canManage && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleStartEdit(user)}
                              className="nova-btn-ghost inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs cursor-pointer"
                            >
                              <KeyRound className="h-3 w-3" />
                              <span>{t.edit}</span>
                            </button>
                            {!isAdminUser && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDeleteUserId((prev) =>
                                    prev === user.id ? null : user.id,
                                  )
                                }
                                title={t.deleteUserBtn}
                                className="nova-btn-ghost flex h-8 w-8 items-center justify-center rounded-xl text-slate-500 hover:border-red-500/35 hover:bg-red-500/10 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {isConfirmingDelete && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-500/25 bg-red-500/[0.06] px-3 py-2">
                          <span className="text-xs font-medium text-red-700 dark:text-red-300">
                            {isSelf
                              ? t.confirmSelfDeleteQuestion
                              : t.confirmDeleteUserQuestion(user.name)}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteUserId(null)}
                              className="nova-btn-ghost rounded-lg px-2.5 py-1 text-xs cursor-pointer"
                            >
                              {t.cancel}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(user.id)}
                              className="rounded-lg bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-500 cursor-pointer"
                            >
                              {t.confirmDeleteYes}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="h-px bg-sky-200/60 dark:bg-sky-400/15" />

          {/* Create New User Form */}
          <form onSubmit={handleCreateUser} className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.createUserBtn}
            </h3>

            {users.length === 0 && (
              <div className="flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-500/35 dark:bg-red-500/15 dark:text-red-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                <span className="leading-relaxed">{t.firstUserAdminHint}</span>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t.newUserNameLabel}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.newUserNamePlaceholder}
                  className="nova-inset w-full rounded-xl px-3 py-2 text-xs text-slate-900 focus:border-sky-400 focus:outline-none dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t.newUserPasswordLabel}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.newUserPasswordPlaceholder}
                  className="nova-inset w-full rounded-xl px-3 py-2 text-xs text-slate-900 focus:border-sky-400 focus:outline-none dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-600 dark:text-slate-400">
                  {t.newUserColorLabel}:
                </span>
                <div className="flex items-center gap-1.5">
                  {AVATAR_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setAccentColor(c)}
                      className={`h-6 w-6 rounded-full transition-transform cursor-pointer ${
                        accentColor === c
                          ? 'scale-110 ring-2 ring-sky-500 ring-offset-2 dark:ring-sky-300 dark:ring-offset-[#081225]'
                          : 'opacity-75 hover:opacity-100'
                      }`}
                      style={{backgroundColor: c}}
                    />
                  ))}
                </div>
              </div>

              {guestPromptCount > 0 && (
                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={transferGuest}
                    onChange={(e) => setTransferGuest(e.target.checked)}
                    className="h-4 w-4 rounded accent-sky-500"
                  />
                  <span>{t.transferGuestLabel(guestPromptCount)}</span>
                </label>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="nova-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-all disabled:opacity-50 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>{t.createProfileSubmit}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
