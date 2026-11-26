import {
  ActivityEvent,
  ActivityEventType,
  GUEST_USER_ID,
  InspirationItem,
  PromptEntry,
  StorageStats,
  StoredImageRecord,
  UserProfile,
} from '../types/prompt';

const DB_NAME = 'PromptVaultLocalDB';
const DB_VERSION = 4;
const PROMPTS_STORE = 'prompts';
const IMAGES_STORE = 'images';
const USERS_STORE = 'users';
const INSPIRATIONS_STORE = 'inspirations';
const ACTIVITY_STORE = 'activity';
const SEED_FLAG = 'promptvault_seeded_v1';

const STARTER_IMAGE_URLS = [
  '/src/assets/images/prompt_frame_one_1795643682078.jpg',
  '/src/assets/images/prompt_frame_two_1795643680653.jpg',
  '/src/assets/images/prompt_frame_three_1795643683266.jpg',
  '/src/assets/images/prompt_frame_four_1795643682937.jpg',
  '/src/assets/images/prompt_frame_five_1795643683235.jpg',
];

let dbPromise: Promise<IDBDatabase> | null = null;
const objectUrlCache = new Map<string, string>();

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(PROMPTS_STORE)) {
        const promptStore = db.createObjectStore(PROMPTS_STORE, {keyPath: 'id'});
        promptStore.createIndex('updatedAt', 'updatedAt', {unique: false});
      }
      if (!db.objectStoreNames.contains(IMAGES_STORE)) {
        db.createObjectStore(IMAGES_STORE, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(USERS_STORE)) {
        db.createObjectStore(USERS_STORE, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(INSPIRATIONS_STORE)) {
        const inspStore = db.createObjectStore(INSPIRATIONS_STORE, {keyPath: 'id'});
        inspStore.createIndex('updatedAt', 'updatedAt', {unique: false});
      }
      if (!db.objectStoreNames.contains(ACTIVITY_STORE)) {
        const actStore = db.createObjectStore(ACTIVITY_STORE, {keyPath: 'id'});
        actStore.createIndex('timestamp', 'timestamp', {unique: false});
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Failed to open local database'));
    };
  });

  return dbPromise;
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage && navigator.storage.persist) {
      const already = await navigator.storage.persisted();
      if (already) return true;
      return await navigator.storage.persist();
    }
  } catch {
    // Ignore unsupported environments
  }
  return false;
}

export async function saveImageBlob(blob: Blob, forcedId?: string): Promise<string> {
  const db = await openDatabase();
  const id = forcedId ?? generateId('img');
  const record: StoredImageRecord = {
    id,
    blob,
    mimeType: blob.type || 'image/jpeg',
    size: blob.size,
    createdAt: Date.now(),
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(IMAGES_STORE, 'readwrite');
    tx.objectStore(IMAGES_STORE).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  return id;
}

export async function getImageRecord(id: string): Promise<StoredImageRecord | null> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IMAGES_STORE, 'readonly');
    const req = tx.objectStore(IMAGES_STORE).get(id);
    req.onsuccess = () => resolve((req.result as StoredImageRecord) ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function getAllImageRecords(): Promise<StoredImageRecord[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IMAGES_STORE, 'readonly');
    const req = tx.objectStore(IMAGES_STORE).getAll();
    req.onsuccess = () => resolve((req.result as StoredImageRecord[]) ?? []);
    req.onerror = () => reject(req.error);
  });
}

export async function getImageObjectUrl(id: string): Promise<string | null> {
  const cached = objectUrlCache.get(id);
  if (cached) return cached;

  const record = await getImageRecord(id);
  if (!record) return null;

  const url = URL.createObjectURL(record.blob);
  objectUrlCache.set(id, url);
  return url;
}

export function revokeCachedImageUrl(id: string): void {
  const url = objectUrlCache.get(id);
  if (url) {
    URL.revokeObjectURL(url);
    objectUrlCache.delete(id);
  }
}

function normalizePromptEntry(raw: PromptEntry): PromptEntry {
  const variations = (raw.variations ?? []).map((v, idx) => ({
    id: v.id || generateId('var'),
    label: v.label || `حالت ${idx + 1}`,
    promptText: v.promptText ?? '',
    imageIds: Array.isArray(v.imageIds)
      ? [
          v.imageIds[0] ?? null,
          v.imageIds[1] ?? null,
          v.imageIds[2] ?? null,
          v.imageIds[3] ?? null,
          v.imageIds[4] ?? null,
        ]
      : [null, null, null, null, null],
  }));

  return {
    id: raw.id,
    ownerId: raw.ownerId || GUEST_USER_ID,
    title: raw.title ?? '',
    status: raw.status === 'review' ? 'review' : 'published',
    isFavorite: Boolean(raw.isFavorite),
    copyCount:
      typeof raw.copyCount === 'number' && Number.isFinite(raw.copyCount) && raw.copyCount >= 0
        ? Math.floor(raw.copyCount)
        : 0,
    activeVariationId: raw.activeVariationId || variations[0]?.id || '',
    variations,
    createdAt: raw.createdAt || Date.now(),
    updatedAt: raw.updatedAt || Date.now(),
  };
}

export async function getAllPrompts(): Promise<PromptEntry[]> {
  const db = await openDatabase();
  const entries = await new Promise<PromptEntry[]>((resolve, reject) => {
    const tx = db.transaction(PROMPTS_STORE, 'readonly');
    const req = tx.objectStore(PROMPTS_STORE).getAll();
    req.onsuccess = () => resolve((req.result as PromptEntry[]) ?? []);
    req.onerror = () => reject(req.error);
  });
  return entries.map(normalizePromptEntry).sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function savePromptEntry(entry: PromptEntry): Promise<void> {
  await requestPersistentStorage();
  const clean = normalizePromptEntry(entry);
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(PROMPTS_STORE, 'readwrite');
    tx.objectStore(PROMPTS_STORE).put(clean);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  await cleanupOrphanedImages();
}

export async function incrementPromptCopyCount(promptId: string): Promise<number> {
  const db = await openDatabase();
  return new Promise<number>((resolve, reject) => {
    const tx = db.transaction(PROMPTS_STORE, 'readwrite');
    const store = tx.objectStore(PROMPTS_STORE);
    const req = store.get(promptId);
    let nextCount = 1;

    req.onsuccess = () => {
      const existing = req.result as PromptEntry | undefined;
      if (!existing) {
        nextCount = 0;
        return;
      }
      const clean = normalizePromptEntry(existing);
      nextCount = clean.copyCount + 1;
      store.put({
        ...clean,
        copyCount: nextCount,
      });
    };

    tx.oncomplete = () => resolve(nextCount);
    tx.onerror = () => reject(tx.error);
  });
}

export async function deletePromptEntry(id: string): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(PROMPTS_STORE, 'readwrite');
    tx.objectStore(PROMPTS_STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  await cleanupOrphanedImages();
}

function normalizeInspirationItem(raw: InspirationItem): InspirationItem {
  return {
    id: raw.id,
    ownerId: raw.ownerId || GUEST_USER_ID,
    imageId: raw.imageId ?? null,
    caption: raw.caption ?? '',
    rawIdea: raw.rawIdea ?? '',
    sourceLink: raw.sourceLink ?? '',
    createdAt: raw.createdAt || Date.now(),
    updatedAt: raw.updatedAt || Date.now(),
  };
}

export async function getAllInspirations(): Promise<InspirationItem[]> {
  const db = await openDatabase();
  const list = await new Promise<InspirationItem[]>((resolve, reject) => {
    const tx = db.transaction(INSPIRATIONS_STORE, 'readonly');
    const req = tx.objectStore(INSPIRATIONS_STORE).getAll();
    req.onsuccess = () => resolve((req.result as InspirationItem[]) ?? []);
    req.onerror = () => reject(req.error);
  });
  return list.map(normalizeInspirationItem).sort((a, b) => b.createdAt - a.createdAt);
}

export async function saveInspirationItem(item: InspirationItem): Promise<void> {
  await requestPersistentStorage();
  const clean = normalizeInspirationItem(item);
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(INSPIRATIONS_STORE, 'readwrite');
    tx.objectStore(INSPIRATIONS_STORE).put(clean);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  await cleanupOrphanedImages();
}

export async function deleteInspirationItem(id: string): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(INSPIRATIONS_STORE, 'readwrite');
    tx.objectStore(INSPIRATIONS_STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  await cleanupOrphanedImages();
}

export async function getAllActivityEvents(): Promise<ActivityEvent[]> {
  const db = await openDatabase();
  const list = await new Promise<ActivityEvent[]>((resolve, reject) => {
    const tx = db.transaction(ACTIVITY_STORE, 'readonly');
    const req = tx.objectStore(ACTIVITY_STORE).getAll();
    req.onsuccess = () => resolve((req.result as ActivityEvent[]) ?? []);
    req.onerror = () => reject(req.error);
  });
  return list.sort((a, b) => b.timestamp - a.timestamp);
}

export async function logActivityEvent(
  ownerId: string,
  type: ActivityEventType,
  targetId: string,
  timestamp = Date.now(),
  forcedId?: string,
): Promise<void> {
  const db = await openDatabase();
  const event: ActivityEvent = {
    id: forcedId ?? generateId('act'),
    ownerId: ownerId || GUEST_USER_ID,
    type,
    targetId,
    timestamp,
  };
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(ACTIVITY_STORE, 'readwrite');
    tx.objectStore(ACTIVITY_STORE).put(event);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getAllUsers(): Promise<UserProfile[]> {
  const db = await openDatabase();
  const list = await new Promise<UserProfile[]>((resolve, reject) => {
    const tx = db.transaction(USERS_STORE, 'readonly');
    const req = tx.objectStore(USERS_STORE).getAll();
    req.onsuccess = () => resolve((req.result as UserProfile[]) ?? []);
    req.onerror = () => reject(req.error);
  });
  const sorted = list.sort((a, b) => a.createdAt - b.createdAt);
  if (sorted.length === 0) return sorted;

  const hasExplicitRole = sorted.some((u) => u.role === 'admin' || u.role === 'member');
  return sorted.map((u, idx) => ({
    ...u,
    role: hasExplicitRole ? (u.role === 'admin' ? 'admin' : 'member') : idx === 0 ? 'admin' : 'member',
  }));
}

export async function saveUserProfile(user: UserProfile): Promise<void> {
  await requestPersistentStorage();
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(USERS_STORE, 'readwrite');
    tx.objectStore(USERS_STORE).put(user);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function createUserProfile(user: UserProfile): Promise<UserProfile> {
  const existing = await getAllUsers();
  if (existing.some((u) => u.id === user.id)) {
    throw new Error('USER_ALREADY_EXISTS');
  }
  const created: UserProfile = {
    ...user,
    role: existing.length === 0 ? 'admin' : 'member',
  };
  await saveUserProfile(created);
  return created;
}

export async function updateUserProfileByCaller(
  callerUserId: string,
  updatedUser: UserProfile,
): Promise<void> {
  if (!callerUserId || callerUserId === GUEST_USER_ID) {
    throw new Error('UNAUTHORIZED_USER_MODIFICATION');
  }
  const existing = await getAllUsers();
  const caller = existing.find((u) => u.id === callerUserId);
  const target = existing.find((u) => u.id === updatedUser.id);
  if (!caller || !target) {
    throw new Error('USER_NOT_FOUND');
  }
  if (caller.id !== target.id && caller.role !== 'admin') {
    throw new Error('UNAUTHORIZED_USER_MODIFICATION');
  }
  if (target.role === 'admin' && caller.id !== target.id) {
    throw new Error('UNAUTHORIZED_USER_MODIFICATION');
  }
  await saveUserProfile({
    ...target,
    name: updatedUser.name,
    passwordHash: updatedUser.passwordHash,
    passwordSalt: updatedUser.passwordSalt,
    accentColor: updatedUser.accentColor,
    role: target.role,
  });
}

export async function deleteUserProfile(
  userId: string,
  callerUserId: string,
  deletePrompts = true,
): Promise<void> {
  if (!callerUserId || callerUserId === GUEST_USER_ID) {
    throw new Error('UNAUTHORIZED_USER_DELETE');
  }
  const existing = await getAllUsers();
  const caller = existing.find((u) => u.id === callerUserId);
  const target = existing.find((u) => u.id === userId);
  if (!caller || !target) {
    throw new Error('USER_NOT_FOUND');
  }
  if (caller.id !== target.id && caller.role !== 'admin') {
    throw new Error('UNAUTHORIZED_USER_DELETE');
  }

  const [prompts, inspirations, activity] = await Promise.all([
    getAllPrompts(),
    getAllInspirations(),
    getAllActivityEvents(),
  ]);
  const userPrompts = prompts.filter((p) => p.ownerId === userId);
  const userInspirations = inspirations.filter((it) => it.ownerId === userId);
  const userActivity = activity.filter((ev) => ev.ownerId === userId);

  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(
      [USERS_STORE, PROMPTS_STORE, INSPIRATIONS_STORE, ACTIVITY_STORE],
      'readwrite',
    );
    tx.objectStore(USERS_STORE).delete(userId);
    const pStore = tx.objectStore(PROMPTS_STORE);
    const iStore = tx.objectStore(INSPIRATIONS_STORE);
    const aStore = tx.objectStore(ACTIVITY_STORE);
    for (const p of userPrompts) {
      if (deletePrompts) {
        pStore.delete(p.id);
      } else {
        pStore.put({...p, ownerId: GUEST_USER_ID});
      }
    }
    for (const it of userInspirations) {
      if (deletePrompts) {
        iStore.delete(it.id);
      } else {
        iStore.put({...it, ownerId: GUEST_USER_ID});
      }
    }
    for (const ev of userActivity) {
      if (deletePrompts) {
        aStore.delete(ev.id);
      } else {
        aStore.put({...ev, ownerId: GUEST_USER_ID});
      }
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  if (deletePrompts) {
    await cleanupOrphanedImages();
  }
}

export async function transferGuestPromptsToUser(targetUserId: string): Promise<number> {
  const [prompts, inspirations, activity] = await Promise.all([
    getAllPrompts(),
    getAllInspirations(),
    getAllActivityEvents(),
  ]);
  const guestPrompts = prompts.filter((p) => p.ownerId === GUEST_USER_ID);
  const guestInspirations = inspirations.filter((it) => it.ownerId === GUEST_USER_ID);
  const guestActivity = activity.filter((ev) => ev.ownerId === GUEST_USER_ID);
  if (guestPrompts.length === 0 && guestInspirations.length === 0 && guestActivity.length === 0) {
    return 0;
  }

  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([PROMPTS_STORE, INSPIRATIONS_STORE, ACTIVITY_STORE], 'readwrite');
    const pStore = tx.objectStore(PROMPTS_STORE);
    const iStore = tx.objectStore(INSPIRATIONS_STORE);
    const aStore = tx.objectStore(ACTIVITY_STORE);
    for (const p of guestPrompts) {
      pStore.put({...p, ownerId: targetUserId});
    }
    for (const it of guestInspirations) {
      iStore.put({...it, ownerId: targetUserId});
    }
    for (const ev of guestActivity) {
      aStore.put({...ev, ownerId: targetUserId});
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  return guestPrompts.length + guestInspirations.length;
}

export async function clearAllDatabase(): Promise<void> {
  for (const [id] of objectUrlCache) {
    revokeCachedImageUrl(id);
  }
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(
      [PROMPTS_STORE, IMAGES_STORE, USERS_STORE, INSPIRATIONS_STORE, ACTIVITY_STORE],
      'readwrite',
    );
    tx.objectStore(PROMPTS_STORE).clear();
    tx.objectStore(IMAGES_STORE).clear();
    tx.objectStore(USERS_STORE).clear();
    tx.objectStore(INSPIRATIONS_STORE).clear();
    tx.objectStore(ACTIVITY_STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearAllDatabaseByAdmin(callerUserId: string): Promise<void> {
  if (!callerUserId || callerUserId === GUEST_USER_ID) {
    throw new Error('UNAUTHORIZED_CLEAR_DB');
  }
  const users = await getAllUsers();
  const caller = users.find((u) => u.id === callerUserId);
  if (!caller || caller.role !== 'admin') {
    throw new Error('UNAUTHORIZED_CLEAR_DB');
  }
  await clearAllDatabase();
}

export async function resetAllPromptCopyCounts(callerUserId: string): Promise<number> {
  if (!callerUserId || callerUserId === GUEST_USER_ID) {
    throw new Error('UNAUTHORIZED_RESET_COUNTERS');
  }
  const users = await getAllUsers();
  const caller = users.find((u) => u.id === callerUserId);
  if (!caller || caller.role !== 'admin') {
    throw new Error('UNAUTHORIZED_RESET_COUNTERS');
  }

  const allPrompts = await getAllPrompts();
  const targets = allPrompts.filter((p) => (p.copyCount ?? 0) > 0);
  if (targets.length === 0) return 0;

  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(PROMPTS_STORE, 'readwrite');
    const store = tx.objectStore(PROMPTS_STORE);
    for (const p of targets) {
      store.put({...p, copyCount: 0});
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  return targets.length;
}

export async function cleanupOrphanedImages(): Promise<number> {
  const [prompts, inspirations] = await Promise.all([getAllPrompts(), getAllInspirations()]);
  const usedIds = new Set<string>();
  for (const prompt of prompts) {
    for (const variation of prompt.variations) {
      for (const imgId of variation.imageIds) {
        if (imgId) usedIds.add(imgId);
      }
    }
  }
  for (const insp of inspirations) {
    if (insp.imageId) usedIds.add(insp.imageId);
  }

  const db = await openDatabase();
  const allKeys = await new Promise<string[]>((resolve, reject) => {
    const tx = db.transaction(IMAGES_STORE, 'readonly');
    const req = tx.objectStore(IMAGES_STORE).getAllKeys();
    req.onsuccess = () => resolve((req.result as string[]) ?? []);
    req.onerror = () => reject(req.error);
  });

  const orphanKeys = allKeys.filter((k) => !usedIds.has(k));
  if (orphanKeys.length === 0) return 0;

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(IMAGES_STORE, 'readwrite');
    const store = tx.objectStore(IMAGES_STORE);
    for (const key of orphanKeys) {
      revokeCachedImageUrl(key);
      store.delete(key);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  return orphanKeys.length;
}

export async function getStorageStats(): Promise<StorageStats> {
  const [prompts, images] = await Promise.all([getAllPrompts(), getAllImageRecords()]);
  let variationCount = 0;
  for (const p of prompts) {
    variationCount += p.variations.length;
  }
  const totalImageBytes = images.reduce((sum, item) => sum + (item.size || item.blob.size || 0), 0);

  let browserUsageBytes = totalImageBytes;
  let browserQuotaBytes = 0;
  let isPersisted = false;

  try {
    if (navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      browserUsageBytes = est.usage ?? totalImageBytes;
      browserQuotaBytes = est.quota ?? 0;
    }
    if (navigator.storage?.persisted) {
      isPersisted = await navigator.storage.persisted();
    }
  } catch {
    // Ignore unsupported APIs
  }

  return {
    promptCount: prompts.length,
    variationCount,
    imageCount: images.length,
    totalImageBytes,
    browserUsageBytes,
    browserQuotaBytes,
    isPersisted,
  };
}

/**
 * Seeds initial demo prompt with real local images stored as original Blobs in IndexedDB.
 */
export async function seedStarterDataIfNeeded(): Promise<void> {
  const existing = await getAllPrompts();
  if (existing.length > 0 || localStorage.getItem(SEED_FLAG) === '1') {
    return;
  }

  try {
    const blobs = await Promise.all(
      STARTER_IMAGE_URLS.map(async (url) => {
        const res = await fetch(url);
        if (!res.ok) throw new Error('Asset fetch failed');
        return res.blob();
      }),
    );

    const savedIdsSet1 = await Promise.all(blobs.map((b) => saveImageBlob(b)));
    const savedIdsSet2 = await Promise.all([...blobs].reverse().map((b) => saveImageBlob(b)));

    const now = Date.now();
    const v1Id = generateId('var');
    const v2Id = generateId('var');

    const starterPrompt: PromptEntry = {
      id: generateId('prompt'),
      ownerId: GUEST_USER_ID,
      title: 'آتریوم بتنی مینیمال در پنج نورپردازی',
      status: 'published',
      isFavorite: true,
      copyCount: 0,
      activeVariationId: v1Id,
      variations: [
        {
          id: v1Id,
          label: 'حالت ۱: صبح تا شب',
          promptText:
            'Editorial architectural photography of a brutalist concrete gallery atrium, sculptural staircase, dramatic light progression from morning mist to warm night gallery spotlights, travertine floor, medium format film grain, 8k',
          imageIds: [
            savedIdsSet1[0] ?? null,
            savedIdsSet1[1] ?? null,
            savedIdsSet1[2] ?? null,
            savedIdsSet1[3] ?? null,
            savedIdsSet1[4] ?? null,
          ],
        },
        {
          id: v2Id,
          label: 'حالت ۲: شب به صبح',
          promptText:
            'Minimalist concrete museum hall transitioning from warm tungsten gallery spotlights and deep chiaroscuro shadows to cool morning skylight mist, ultra sharp architectural textures',
          imageIds: [
            savedIdsSet2[0] ?? null,
            savedIdsSet2[1] ?? null,
            savedIdsSet2[2] ?? null,
            savedIdsSet2[3] ?? null,
            savedIdsSet2[4] ?? null,
          ],
        },
      ],
      createdAt: now - 3600_000,
      updatedAt: now,
    };

    await savePromptEntry(starterPrompt);
    localStorage.setItem(SEED_FLAG, '1');
  } catch {
    // Ignore if starter assets unavailable
  }
}
