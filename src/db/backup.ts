import {
  ActivityEvent,
  GUEST_USER_ID,
  InspirationItem,
  PromptEntry,
  PromptStatus,
  PromptVariation,
  SortMode,
  StoredImageRecord,
  UserProfile,
} from '../types/prompt';
import {
  clearAllDatabase,
  generateId,
  getAllActivityEvents,
  getAllImageRecords,
  getAllInspirations,
  getAllPrompts,
  getAllUsers,
  logActivityEvent,
  saveImageBlob,
  saveInspirationItem,
  savePromptEntry,
  saveUserProfile,
} from './promptDb';
import {buildZipBlob, readZipEntries, ZipEntryInput} from './zip';

interface BackupPayload {
  format: 'promptvault-archive';
  version: 3;
  exportedAt: string;
  sortMode?: SortMode;
  users?: UserProfile[];
  prompts: PromptEntry[];
  inspirations?: InspirationItem[];
  activity?: ActivityEvent[];
  images: Record<string, {mimeType: string; dataUrl: string}>;
}

interface FolderBackupManifest {
  format: 'promptvault-folder-manifest';
  version: 2;
  exportedAt: string;
  sortMode?: SortMode;
  users?: UserProfile[];
  prompts: Array<{
    id: string;
    ownerId?: string;
    title: string;
    status?: PromptStatus;
    isFavorite: boolean;
    copyCount?: number;
    activeVariationId: string;
    createdAt: number;
    updatedAt: number;
    variations: Array<{
      id: string;
      label: string;
      promptText: string;
      slots: Array<{path: string; mimeType: string} | null>;
    }>;
  }>;
  inspirations?: Array<{
    id: string;
    ownerId?: string;
    caption: string;
    rawIdea: string;
    sourceLink: string;
    createdAt: number;
    updatedAt: number;
    imagePath: string | null;
    mimeType?: string;
  }>;
  activity?: ActivityEvent[];
}

const FOLDER_MANIFEST_FILENAME = '.promptvault-meta.json';
const SORT_STORAGE_KEY = 'pv_sort';

function isValidSortMode(val: unknown): val is SortMode {
  return val === 'newest' || val === 'oldest' || val === 'mostUsed' || val === 'az';
}

function readSavedSortMode(): SortMode {
  try {
    const saved = localStorage.getItem(SORT_STORAGE_KEY);
    return isValidSortMode(saved) ? saved : 'newest';
  } catch {
    return 'newest';
  }
}

function restoreSavedSortMode(sortMode: unknown, mode: 'merge' | 'replace'): void {
  if (mode !== 'replace' || !isValidSortMode(sortMode)) return;
  try {
    localStorage.setItem(SORT_STORAGE_KEY, sortMode);
  } catch {
    // Ignore storage quota / private mode
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read image'));
    reader.readAsDataURL(blob);
  });
}

async function dataUrlToBlob(dataUrl: string, mimeType?: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  if (mimeType && blob.type !== mimeType) {
    return new Blob([blob], {type: mimeType});
  }
  return blob;
}

function sanitizeFilename(input: string): string {
  return (
    input
      .replace(/[<>:"/\\|?*]+/g, '_')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 60) || 'prompt'
  );
}

function getExtensionFromMime(mimeType: string): string {
  const m = mimeType.toLowerCase();
  if (m.includes('png')) return 'png';
  if (m.includes('webp')) return 'webp';
  if (m.includes('gif')) return 'gif';
  if (m.includes('avif')) return 'avif';
  if (m.includes('bmp')) return 'bmp';
  return 'jpg';
}

function getMimeFromFilename(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.avif')) return 'image/avif';
  if (lower.endsWith('.bmp')) return 'image/bmp';
  return 'image/jpeg';
}

function isImageFilename(filename: string): boolean {
  return /\.(jpe?g|png|webp|gif|avif|bmp)$/i.test(filename);
}

function buildPromptNoteText(prompt: PromptEntry): string {
  const lines: string[] = [
    `Title: ${prompt.title}`,
    ...(prompt.status === 'review' ? [`Status: Under Review`] : []),
    `==================================================`,
  ];

  prompt.variations.forEach((v, idx) => {
    lines.push('');
    lines.push(`[${idx + 1}] ${v.label || `Variation ${idx + 1}`}`);
    lines.push(`---`);
    lines.push(v.promptText || '');
  });

  return lines.join('\r\n');
}

function buildInspirationNoteText(item: InspirationItem): string {
  const lines: string[] = [
    `Caption: ${item.caption || '(none)'}`,
    `Source / Link: ${item.sourceLink || '(none)'}`,
    `==================================================`,
    '',
    `[Raw Idea]`,
    `---`,
    item.rawIdea || '',
  ];
  return lines.join('\r\n');
}

export function supportsDirectoryExport(): boolean {
  return typeof window !== 'undefined' && 'showDirectoryPicker' in window;
}

function buildManifestEntry(
  prompt: PromptEntry,
  promptIndex: number,
  imageById: Map<string, StoredImageRecord>,
): {
  promptFolderRel: string;
  manifestItem: FolderBackupManifest['prompts'][number];
} {
  const promptFolderRel = `${String(promptIndex + 1).padStart(3, '0')} - ${sanitizeFilename(prompt.title)}`;
  const multiVar = prompt.variations.length > 1;

  const variations = prompt.variations.map((variation, vIdx) => {
    const baseImgRel = multiVar
      ? `${promptFolderRel}/images/${String(vIdx + 1).padStart(2, '0')} - ${sanitizeFilename(
          variation.label || `Variation ${vIdx + 1}`,
        )}`
      : `${promptFolderRel}/images`;

    const slots = [0, 1, 2, 3, 4].map((slot) => {
      const imgId = variation.imageIds[slot];
      if (!imgId) return null;
      const rec = imageById.get(imgId);
      if (!rec) return null;
      const mimeType = rec.mimeType || rec.blob.type || 'image/jpeg';
      const ext = getExtensionFromMime(mimeType);
      return {
        path: `${baseImgRel}/${slot + 1}.${ext}`,
        mimeType,
      };
    });

    return {
      id: variation.id,
      label: variation.label,
      promptText: variation.promptText,
      slots,
    };
  });

  return {
    promptFolderRel,
    manifestItem: {
      id: prompt.id,
      ownerId: prompt.ownerId || GUEST_USER_ID,
      title: prompt.title,
      status: prompt.status === 'review' ? 'review' : 'published',
      isFavorite: prompt.isFavorite,
      copyCount: typeof prompt.copyCount === 'number' ? prompt.copyCount : 0,
      activeVariationId: prompt.activeVariationId,
      createdAt: prompt.createdAt,
      updatedAt: prompt.updatedAt,
      variations,
    },
  };
}

export interface BackupExportScope {
  ownerId: string;
  isAdmin: boolean;
}

async function getScopedExportData(scope?: BackupExportScope): Promise<{
  prompts: PromptEntry[];
  inspirations: InspirationItem[];
  activity: ActivityEvent[];
  imageRecords: StoredImageRecord[];
  users: UserProfile[];
}> {
  const [allPrompts, allInspirations, allActivity, allImageRecords, allUsers] = await Promise.all([
    getAllPrompts(),
    getAllInspirations(),
    getAllActivityEvents(),
    getAllImageRecords(),
    getAllUsers(),
  ]);

  if (scope?.isAdmin) {
    return {
      prompts: allPrompts,
      inspirations: allInspirations,
      activity: allActivity,
      imageRecords: allImageRecords,
      users: allUsers,
    };
  }

  const targetOwnerId = scope?.ownerId || GUEST_USER_ID;
  const prompts = allPrompts.filter((p) => (p.ownerId || GUEST_USER_ID) === targetOwnerId);
  const inspirations = allInspirations.filter(
    (it) => (it.ownerId || GUEST_USER_ID) === targetOwnerId,
  );
  const activity = allActivity.filter((ev) => (ev.ownerId || GUEST_USER_ID) === targetOwnerId);
  const users =
    targetOwnerId === GUEST_USER_ID ? [] : allUsers.filter((u) => u.id === targetOwnerId);

  const allowedImageIds = new Set<string>();
  for (const p of prompts) {
    for (const v of p.variations) {
      for (const imgId of v.imageIds) {
        if (imgId) allowedImageIds.add(imgId);
      }
    }
  }
  for (const insp of inspirations) {
    if (insp.imageId) allowedImageIds.add(insp.imageId);
  }
  const imageRecords = allImageRecords.filter((rec) => allowedImageIds.has(rec.id));

  return {prompts, inspirations, activity, imageRecords, users};
}

export async function exportFolderBackupDirect(
  scope?: BackupExportScope,
  onProgress?: (percent: number, message: string) => void,
): Promise<{folderCount: number; fileCount: number}> {
  const picker = (
    window as unknown as {
      showDirectoryPicker?: (opts?: {mode?: string}) => Promise<FileSystemDirectoryHandle>;
    }
  ).showDirectoryPicker;

  if (!picker) {
    throw new Error('DIRECT_FOLDER_UNSUPPORTED');
  }

  const chosenDir = await picker({mode: 'readwrite'});
  const dateStamp = new Date().toISOString().slice(0, 10);
  const rootFolderName = `PromptVault-Backup-${dateStamp}`;
  const mainFolder = await chosenDir.getDirectoryHandle(rootFolderName, {create: true});

  const {prompts, inspirations, activity, imageRecords, users} = await getScopedExportData(scope);
  const imageById = new Map<string, StoredImageRecord>(imageRecords.map((r) => [r.id, r]));

  const manifest: FolderBackupManifest = {
    format: 'promptvault-folder-manifest',
    version: 2,
    exportedAt: new Date().toISOString(),
    sortMode: readSavedSortMode(),
    users,
    prompts: [],
    inspirations: [],
    activity,
  };

  let fileCount = 0;
  const total = prompts.length + inspirations.length || 1;

  for (let i = 0; i < prompts.length; i++) {
    const prompt = prompts[i];
    const {promptFolderRel, manifestItem} = buildManifestEntry(prompt, i, imageById);
    manifest.prompts.push(manifestItem);

    const promptDir = await mainFolder.getDirectoryHandle(promptFolderRel, {create: true});

    const noteHandle = await promptDir.getFileHandle('prompt.txt', {create: true});
    const noteWritable = await noteHandle.createWritable();
    await noteWritable.write(buildPromptNoteText(prompt));
    await noteWritable.close();
    fileCount++;

    const imagesDir = await promptDir.getDirectoryHandle('images', {create: true});
    const multiVar = prompt.variations.length > 1;

    for (let vIdx = 0; vIdx < prompt.variations.length; vIdx++) {
      const variation = prompt.variations[vIdx];
      const targetDir = multiVar
        ? await imagesDir.getDirectoryHandle(
            `${String(vIdx + 1).padStart(2, '0')} - ${sanitizeFilename(variation.label || `Variation ${vIdx + 1}`)}`,
            {create: true},
          )
        : imagesDir;

      for (let slot = 0; slot < variation.imageIds.length; slot++) {
        const imgId = variation.imageIds[slot];
        if (!imgId) continue;
        const rec = imageById.get(imgId);
        if (!rec) continue;
        const ext = getExtensionFromMime(rec.mimeType || rec.blob.type);
        const imgHandle = await targetDir.getFileHandle(`${slot + 1}.${ext}`, {create: true});
        const imgWritable = await imgHandle.createWritable();
        await imgWritable.write(rec.blob);
        await imgWritable.close();
        fileCount++;
      }
    }

    onProgress?.(Math.round(((i + 1) / total) * 95), `${i + 1} / ${total}`);
  }

  if (inspirations.length > 0) {
    const inspRootDir = await mainFolder.getDirectoryHandle('_Inspiration-Hub', {create: true});
    for (let i = 0; i < inspirations.length; i++) {
      const insp = inspirations[i];
      const label = sanitizeFilename(insp.caption || insp.rawIdea || 'inspiration');
      const itemFolderName = `${String(i + 1).padStart(3, '0')} - ${label}`;
      const itemDir = await inspRootDir.getDirectoryHandle(itemFolderName, {create: true});

      const noteHandle = await itemDir.getFileHandle('inspiration.txt', {create: true});
      const noteWritable = await noteHandle.createWritable();
      await noteWritable.write(buildInspirationNoteText(insp));
      await noteWritable.close();
      fileCount++;

      let imagePath: string | null = null;
      let mimeType: string | undefined;
      if (insp.imageId) {
        const rec = imageById.get(insp.imageId);
        if (rec) {
          mimeType = rec.mimeType || rec.blob.type || 'image/jpeg';
          const ext = getExtensionFromMime(mimeType);
          const filename = `image.${ext}`;
          imagePath = `_Inspiration-Hub/${itemFolderName}/${filename}`;
          const imgHandle = await itemDir.getFileHandle(filename, {create: true});
          const imgWritable = await imgHandle.createWritable();
          await imgWritable.write(rec.blob);
          await imgWritable.close();
          fileCount++;
        }
      }

      manifest.inspirations?.push({
        id: insp.id,
        ownerId: insp.ownerId || GUEST_USER_ID,
        caption: insp.caption,
        rawIdea: insp.rawIdea,
        sourceLink: insp.sourceLink,
        createdAt: insp.createdAt,
        updatedAt: insp.updatedAt,
        imagePath,
        mimeType,
      });

      onProgress?.(
        Math.round(((prompts.length + i + 1) / total) * 95),
        `${prompts.length + i + 1} / ${total}`,
      );
    }
  }

  const metaHandle = await mainFolder.getFileHandle(FOLDER_MANIFEST_FILENAME, {create: true});
  const metaWritable = await metaHandle.createWritable();
  await metaWritable.write(JSON.stringify(manifest, null, 2));
  await metaWritable.close();

  onProgress?.(100, '100%');
  return {folderCount: prompts.length + inspirations.length, fileCount};
}

export async function exportFolderBackupZip(
  scope?: BackupExportScope,
  onProgress?: (percent: number, message: string) => void,
): Promise<{blob: Blob; filename: string; promptCount: number; imageCount: number}> {
  const {prompts, inspirations, activity, imageRecords, users} = await getScopedExportData(scope);
  const imageById = new Map<string, StoredImageRecord>(imageRecords.map((r) => [r.id, r]));
  const encoder = new TextEncoder();

  const dateStamp = new Date().toISOString().slice(0, 10);
  const rootFolder = `PromptVault-Backup-${dateStamp}`;
  const entries: ZipEntryInput[] = [];
  const manifest: FolderBackupManifest = {
    format: 'promptvault-folder-manifest',
    version: 2,
    exportedAt: new Date().toISOString(),
    sortMode: readSavedSortMode(),
    users,
    prompts: [],
    inspirations: [],
    activity,
  };

  let packedImages = 0;
  const total = prompts.length + inspirations.length || 1;

  for (let i = 0; i < prompts.length; i++) {
    const prompt = prompts[i];
    const {promptFolderRel, manifestItem} = buildManifestEntry(prompt, i, imageById);
    manifest.prompts.push(manifestItem);

    const promptFolder = `${rootFolder}/${promptFolderRel}`;
    entries.push({
      path: `${promptFolder}/prompt.txt`,
      data: encoder.encode(buildPromptNoteText(prompt)),
      modifiedAt: new Date(prompt.updatedAt),
    });

    for (let vIdx = 0; vIdx < prompt.variations.length; vIdx++) {
      const variation = prompt.variations[vIdx];
      const manifestVar = manifestItem.variations[vIdx];

      for (let slot = 0; slot < variation.imageIds.length; slot++) {
        const imgId = variation.imageIds[slot];
        const slotMeta = manifestVar.slots[slot];
        if (!imgId || !slotMeta) continue;
        const rec = imageById.get(imgId);
        if (!rec) continue;
        const bytes = new Uint8Array(await rec.blob.arrayBuffer());
        entries.push({
          path: `${rootFolder}/${slotMeta.path}`,
          data: bytes,
          modifiedAt: new Date(rec.createdAt),
        });
        packedImages++;
      }
    }

    onProgress?.(Math.round(((i + 1) / total) * 85), `${i + 1} / ${total}`);
  }

  for (let i = 0; i < inspirations.length; i++) {
    const insp = inspirations[i];
    const label = sanitizeFilename(insp.caption || insp.rawIdea || 'inspiration');
    const itemFolderRel = `_Inspiration-Hub/${String(i + 1).padStart(3, '0')} - ${label}`;

    entries.push({
      path: `${rootFolder}/${itemFolderRel}/inspiration.txt`,
      data: encoder.encode(buildInspirationNoteText(insp)),
      modifiedAt: new Date(insp.updatedAt),
    });

    let imagePath: string | null = null;
    let mimeType: string | undefined;
    if (insp.imageId) {
      const rec = imageById.get(insp.imageId);
      if (rec) {
        mimeType = rec.mimeType || rec.blob.type || 'image/jpeg';
        const ext = getExtensionFromMime(mimeType);
        imagePath = `${itemFolderRel}/image.${ext}`;
        const bytes = new Uint8Array(await rec.blob.arrayBuffer());
        entries.push({
          path: `${rootFolder}/${imagePath}`,
          data: bytes,
          modifiedAt: new Date(rec.createdAt),
        });
        packedImages++;
      }
    }

    manifest.inspirations?.push({
      id: insp.id,
      ownerId: insp.ownerId || GUEST_USER_ID,
      caption: insp.caption,
      rawIdea: insp.rawIdea,
      sourceLink: insp.sourceLink,
      createdAt: insp.createdAt,
      updatedAt: insp.updatedAt,
      imagePath,
      mimeType,
    });

    onProgress?.(
      Math.round(((prompts.length + i + 1) / total) * 85),
      `${prompts.length + i + 1} / ${total}`,
    );
  }

  entries.push({
    path: `${rootFolder}/${FOLDER_MANIFEST_FILENAME}`,
    data: encoder.encode(JSON.stringify(manifest)),
    modifiedAt: new Date(),
  });

  onProgress?.(94, 'ZIP');
  const blob = buildZipBlob(entries);
  onProgress?.(100, '100%');

  return {
    blob,
    filename: `${rootFolder}.zip`,
    promptCount: prompts.length,
    imageCount: packedImages,
  };
}

function parsePromptNoteFile(
  text: string,
  fallbackTitle: string,
): {
  title: string;
  status: PromptStatus;
  variations: {label: string; promptText: string}[];
} {
  const normalized = text.replace(/\r\n/g, '\n');
  const titleMatch = normalized.match(/^Title:\s*(.+)$/m);
  const title = titleMatch ? titleMatch[1].trim() : fallbackTitle;
  const statusMatch = normalized.match(/^Status:\s*(.+)$/m);
  const status: PromptStatus =
    statusMatch && statusMatch[1].trim().toLowerCase() === 'under review' ? 'review' : 'published';

  const sections = normalized.split(/\n\[(\d+)\]\s+/);
  if (sections.length <= 1) {
    return {
      title,
      status,
      variations: [{label: 'حالت ۱', promptText: normalized.trim()}],
    };
  }

  const variations: {label: string; promptText: string}[] = [];
  for (let i = 1; i < sections.length; i += 2) {
    const body = sections[i + 1] ?? '';
    const sepIdx = body.indexOf('\n---\n');
    if (sepIdx !== -1) {
      const label = body.slice(0, sepIdx).trim();
      const promptText = body.slice(sepIdx + 5).trim();
      variations.push({label, promptText});
    } else {
      const lines = body.split('\n');
      variations.push({
        label: lines[0]?.trim() || `Variation ${variations.length + 1}`,
        promptText: lines.slice(1).join('\n').trim(),
      });
    }
  }

  return {
    title,
    status,
    variations: variations.length > 0 ? variations : [{label: 'حالت ۱', promptText: ''}],
  };
}

interface VirtualBackupItem {
  relPath: string;
  getText: () => Promise<string>;
  getBlob: (mimeHint?: string) => Promise<Blob>;
}

async function restoreUsersFromBackup(
  incomingUsers: UserProfile[] | undefined,
  mode: 'merge' | 'replace',
): Promise<{userIdMap: Map<string, string>; importedUsers: number}> {
  const userIdMap = new Map<string, string>();
  userIdMap.set(GUEST_USER_ID, GUEST_USER_ID);
  if (!incomingUsers || incomingUsers.length === 0) {
    return {userIdMap, importedUsers: 0};
  }

  const existingUsers = mode === 'replace' ? [] : await getAllUsers();
  const existingIds = new Set(existingUsers.map((u) => u.id));
  let importedUsers = 0;

  for (const u of incomingUsers) {
    if (mode === 'merge' && existingIds.has(u.id)) {
      userIdMap.set(u.id, u.id);
      continue;
    }
    await saveUserProfile({
      id: u.id,
      name: u.name,
      role: u.role === 'admin' ? 'admin' : u.role === 'member' ? 'member' : undefined,
      passwordHash: u.passwordHash || '',
      passwordSalt: u.passwordSalt || '',
      accentColor: u.accentColor || '#F59E0B',
      createdAt: u.createdAt || Date.now(),
    });
    userIdMap.set(u.id, u.id);
    importedUsers++;
  }

  return {userIdMap, importedUsers};
}

async function restoreFromVirtualFileMap(
  items: VirtualBackupItem[],
  mode: 'merge' | 'replace',
  onProgress?: (percent: number, message: string) => void,
  allowFullReplace = true,
): Promise<{importedPrompts: number; importedImages: number; importedUsers: number}> {
  const effectiveMode: 'merge' | 'replace' = mode === 'replace' && allowFullReplace ? 'replace' : 'merge';
  if (effectiveMode === 'replace') {
    await clearAllDatabase();
    localStorage.setItem('promptvault_seeded_v1', '1');
  }

  const manifestItem = items.find(
    (it) => it.relPath.endsWith(`/${FOLDER_MANIFEST_FILENAME}`) || it.relPath === FOLDER_MANIFEST_FILENAME,
  );

  if (manifestItem) {
    try {
      const manifest = JSON.parse(await manifestItem.getText()) as FolderBackupManifest;
      if (manifest.format === 'promptvault-folder-manifest' && Array.isArray(manifest.prompts)) {
        const {userIdMap, importedUsers} = await restoreUsersFromBackup(manifest.users, effectiveMode);

        const prefix = manifestItem.relPath.endsWith(`/${FOLDER_MANIFEST_FILENAME}`)
          ? manifestItem.relPath.slice(0, -FOLDER_MANIFEST_FILENAME.length)
          : '';

        const byRelPath = new Map<string, VirtualBackupItem>();
        for (const it of items) {
          const stripped = prefix && it.relPath.startsWith(prefix) ? it.relPath.slice(prefix.length) : it.relPath;
          byRelPath.set(stripped, it);
        }

        let importedPrompts = 0;
        let importedImages = 0;
        const total = manifest.prompts.length || 1;
        const baseNow = Date.now();

        for (let i = 0; i < manifest.prompts.length; i++) {
          const mp = manifest.prompts[i];
          const variations: PromptVariation[] = [];

          for (const mv of mp.variations) {
            const imageIds: (string | null)[] = [null, null, null, null, null];
            for (let s = 0; s < 5; s++) {
              const slotMeta = mv.slots[s];
              if (!slotMeta) continue;
              const fileItem = byRelPath.get(slotMeta.path);
              if (!fileItem) continue;
              const blob = await fileItem.getBlob(slotMeta.mimeType);
              const imgId = await saveImageBlob(blob);
              imageIds[s] = imgId;
              importedImages++;
            }

            variations.push({
              id: effectiveMode === 'replace' ? mv.id : generateId('var'),
              label: mv.label,
              promptText: mv.promptText,
              imageIds,
            });
          }

          const activeVariationId =
            variations.find((_, idx) => mp.variations[idx]?.id === mp.activeVariationId)?.id ??
            variations[0]?.id ??
            '';

          const mappedOwnerId = mp.ownerId ? userIdMap.get(mp.ownerId) ?? GUEST_USER_ID : GUEST_USER_ID;

          const entry: PromptEntry = {
            id: effectiveMode === 'replace' ? mp.id : generateId('prompt'),
            ownerId: mappedOwnerId,
            title: mp.title,
            status: mp.status === 'review' ? 'review' : 'published',
            isFavorite: Boolean(mp.isFavorite),
            copyCount:
              typeof mp.copyCount === 'number' && Number.isFinite(mp.copyCount) && mp.copyCount >= 0
                ? Math.floor(mp.copyCount)
                : 0,
            activeVariationId,
            variations,
            createdAt: mp.createdAt || baseNow - i * 1000,
            updatedAt: mp.updatedAt || baseNow - i * 1000,
          };

          await savePromptEntry(entry);
          importedPrompts++;
          onProgress?.(Math.round(((i + 1) / total) * 100), `${i + 1} / ${manifest.prompts.length}`);
        }

        const incomingInspirations = Array.isArray(manifest.inspirations) ? manifest.inspirations : [];
        for (let i = 0; i < incomingInspirations.length; i++) {
          const mi = incomingInspirations[i];
          let restoredImageId: string | null = null;
          if (mi.imagePath) {
            const fileItem = byRelPath.get(mi.imagePath);
            if (fileItem) {
              const blob = await fileItem.getBlob(mi.mimeType);
              restoredImageId = await saveImageBlob(blob);
              importedImages++;
            }
          }
          const mappedOwnerId = mi.ownerId ? userIdMap.get(mi.ownerId) ?? GUEST_USER_ID : GUEST_USER_ID;
          await saveInspirationItem({
            id: effectiveMode === 'replace' ? mi.id : generateId('insp'),
            ownerId: mappedOwnerId,
            imageId: restoredImageId,
            caption: mi.caption ?? '',
            rawIdea: mi.rawIdea ?? '',
            sourceLink: mi.sourceLink ?? '',
            createdAt: mi.createdAt || baseNow - i * 1000,
            updatedAt: mi.updatedAt || baseNow - i * 1000,
          });
        }

        const incomingActivity = Array.isArray(manifest.activity) ? manifest.activity : [];
        for (const ev of incomingActivity) {
          const mappedOwnerId = ev.ownerId ? userIdMap.get(ev.ownerId) ?? GUEST_USER_ID : GUEST_USER_ID;
          await logActivityEvent(
            mappedOwnerId,
            ev.type,
            ev.targetId,
            ev.timestamp,
            effectiveMode === 'replace' ? ev.id : undefined,
          );
        }

        restoreSavedSortMode(manifest.sortMode, effectiveMode);
        return {importedPrompts, importedImages, importedUsers};
      }
    } catch {
      // Fall through to folder structure parser if manifest is unreadable
    }
  }

  const groups = new Map<string, {noteItem?: VirtualBackupItem; imageItems: {subRel: string; item: VirtualBackupItem}[]}>();

  for (const item of items) {
    const parts = item.relPath.split('/').filter(Boolean);
    if (parts.length < 2) continue;
    const imagesIdx = parts.indexOf('images');
    const isNote = parts[parts.length - 1].toLowerCase() === 'prompt.txt';

    if (isNote) {
      const key = parts.slice(0, parts.length - 1).join('/');
      const entry = groups.get(key) ?? {imageItems: []};
      entry.noteItem = item;
      groups.set(key, entry);
    } else if (imagesIdx >= 1 && isImageFilename(parts[parts.length - 1])) {
      const key = parts.slice(0, imagesIdx).join('/');
      const subRel = parts.slice(imagesIdx + 1).join('/');
      const entry = groups.get(key) ?? {imageItems: []};
      entry.imageItems.push({subRel, item});
      groups.set(key, entry);
    }
  }

  const sortedEntries = Array.from(groups.entries()).sort((a, b) =>
    a[0].localeCompare(b[0], undefined, {numeric: true}),
  );
  let importedPrompts = 0;
  let importedImages = 0;
  const total = sortedEntries.length || 1;
  const baseTime = Date.now();

  for (let i = 0; i < sortedEntries.length; i++) {
    const [folderKey, data] = sortedEntries[i];
    const folderBase = folderKey.split('/').pop() ?? 'Prompt';
    const fallbackTitle = folderBase.replace(/^\d+\s*-\s*/, '').trim() || folderBase;

    let title = fallbackTitle;
    let status: PromptStatus = 'published';
    let parsedVars: {label: string; promptText: string}[] = [{label: 'حالت ۱', promptText: ''}];

    if (data.noteItem) {
      const parsed = parsePromptNoteFile(await data.noteItem.getText(), fallbackTitle);
      title = parsed.title;
      status = parsed.status;
      parsedVars = parsed.variations;
    }

    const variations: PromptVariation[] = parsedVars.map((pv, vIdx) => ({
      id: generateId('var'),
      label: pv.label || `حالت ${vIdx + 1}`,
      promptText: pv.promptText,
      imageIds: [null, null, null, null, null],
    }));

    const sortedImages = [...data.imageItems].sort((a, b) =>
      a.subRel.localeCompare(b.subRel, undefined, {numeric: true}),
    );

    for (const imgEntry of sortedImages) {
      const subParts = imgEntry.subRel.split('/').filter(Boolean);
      let varIdx = 0;
      const filename = subParts[subParts.length - 1] ?? '1.jpg';

      if (subParts.length >= 2 && variations.length > 1) {
        const numMatch = subParts[0].match(/^(\d+)\s*-/);
        if (numMatch) {
          const parsedIdx = Number(numMatch[1]) - 1;
          if (parsedIdx >= 0 && parsedIdx < variations.length) varIdx = parsedIdx;
        }
      }

      const slotMatch = filename.match(/^(\d+)\./);
      let slotIdx = slotMatch ? Number(slotMatch[1]) - 1 : -1;
      const targetVar = variations[varIdx];
      if (slotIdx < 0 || slotIdx > 4) {
        slotIdx = targetVar.imageIds.findIndex((x) => x === null);
      }
      if (slotIdx >= 0 && slotIdx <= 4) {
        const blob = await imgEntry.item.getBlob(getMimeFromFilename(filename));
        targetVar.imageIds[slotIdx] = await saveImageBlob(blob);
        importedImages++;
      }
    }

    const timestamp = baseTime - i * 1000;
    await savePromptEntry({
      id: generateId('prompt'),
      ownerId: GUEST_USER_ID,
      title,
      status,
      isFavorite: false,
      copyCount: 0,
      activeVariationId: variations[0].id,
      variations,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
    importedPrompts++;
    onProgress?.(Math.round(((i + 1) / total) * 100), `${i + 1} / ${sortedEntries.length}`);
  }

  return {importedPrompts, importedImages, importedUsers: 0};
}

export async function importFromBackupZip(
  file: File,
  mode: 'merge' | 'replace',
  onProgress?: (percent: number, message: string) => void,
  allowFullReplace = true,
): Promise<{importedPrompts: number; importedImages: number; importedUsers: number}> {
  onProgress?.(5, 'ZIP...');
  const buf = await file.arrayBuffer();
  const entries = await readZipEntries(buf);
  const decoder = new TextDecoder('utf-8');

  const virtualItems: VirtualBackupItem[] = entries.map((entry) => ({
    relPath: entry.path,
    getText: async () => decoder.decode(entry.data),
    getBlob: async (mimeHint) =>
      new Blob([new Uint8Array(entry.data)], {type: mimeHint || getMimeFromFilename(entry.path)}),
  }));

  return restoreFromVirtualFileMap(virtualItems, mode, onProgress, allowFullReplace);
}

export async function importFromBackupFolder(
  fileList: FileList,
  mode: 'merge' | 'replace',
  onProgress?: (percent: number, message: string) => void,
  allowFullReplace = true,
): Promise<{importedPrompts: number; importedImages: number; importedUsers: number}> {
  const files = Array.from(fileList);
  if (files.length === 0) {
    throw new Error('No files selected');
  }

  const virtualItems: VirtualBackupItem[] = files.map((file) => ({
    relPath: (file.webkitRelativePath || file.name).replace(/\\/g, '/'),
    getText: () => file.text(),
    getBlob: async (mimeHint) =>
      file.type ? file : new Blob([file], {type: mimeHint || getMimeFromFilename(file.name)}),
  }));

  return restoreFromVirtualFileMap(virtualItems, mode, onProgress, allowFullReplace);
}

export async function exportDatabaseArchive(
  scope?: BackupExportScope,
  onProgress?: (percent: number, message: string) => void,
): Promise<{blob: Blob; filename: string; promptCount: number; imageCount: number}> {
  onProgress?.(10, 'Reading prompts...');
  const {prompts, inspirations, activity, imageRecords, users} = await getScopedExportData(scope);

  const images: Record<string, {mimeType: string; dataUrl: string}> = {};
  const total = imageRecords.length || 1;

  for (let i = 0; i < imageRecords.length; i++) {
    const rec = imageRecords[i];
    const dataUrl = await blobToDataUrl(rec.blob);
    images[rec.id] = {
      mimeType: rec.mimeType || rec.blob.type || 'image/jpeg',
      dataUrl,
    };
    onProgress?.(15 + Math.round(((i + 1) / total) * 75), `${i + 1} / ${imageRecords.length}`);
  }

  const payload: BackupPayload = {
    format: 'promptvault-archive',
    version: 3,
    exportedAt: new Date().toISOString(),
    sortMode: readSavedSortMode(),
    users,
    prompts,
    inspirations,
    activity,
    images,
  };

  const blob = new Blob([JSON.stringify(payload)], {type: 'application/json'});
  const dateStamp = new Date().toISOString().slice(0, 10);
  onProgress?.(100, '100%');

  return {
    blob,
    filename: `promptvault-backup-${dateStamp}.promptvault.json`,
    promptCount: prompts.length,
    imageCount: imageRecords.length,
  };
}

export async function importDatabaseArchive(
  file: File,
  mode: 'merge' | 'replace',
  onProgress?: (percent: number, message: string) => void,
  allowFullReplace = true,
): Promise<{importedPrompts: number; importedImages: number; importedUsers: number}> {
  onProgress?.(10, 'Reading archive...');
  const text = await file.text();
  let parsed: BackupPayload;
  try {
    parsed = JSON.parse(text) as BackupPayload;
  } catch {
    throw new Error('Invalid JSON archive file');
  }

  if (parsed.format !== 'promptvault-archive' || !Array.isArray(parsed.prompts)) {
    throw new Error('Unrecognized backup file format');
  }

  const effectiveMode: 'merge' | 'replace' = mode === 'replace' && allowFullReplace ? 'replace' : 'merge';

  if (effectiveMode === 'replace') {
    await clearAllDatabase();
    localStorage.setItem('promptvault_seeded_v1', '1');
  }

  const {userIdMap, importedUsers} = await restoreUsersFromBackup(parsed.users, effectiveMode);

  const imageMap = new Map<string, string>();
  const imageEntries = Object.entries(parsed.images ?? {});
  const totalImages = imageEntries.length || 1;

  for (let i = 0; i < imageEntries.length; i++) {
    const [oldId, imgData] = imageEntries[i];
    const blob = await dataUrlToBlob(imgData.dataUrl, imgData.mimeType);
    const newId = effectiveMode === 'replace' ? oldId : generateId('img');
    await saveImageBlob(blob, newId);
    imageMap.set(oldId, newId);
    onProgress?.(25 + Math.round(((i + 1) / totalImages) * 55), `${i + 1} / ${imageEntries.length}`);
  }

  const totalPrompts = parsed.prompts.length || 1;
  for (let i = 0; i < parsed.prompts.length; i++) {
    const srcPrompt = parsed.prompts[i];
    const newPromptId = effectiveMode === 'replace' ? srcPrompt.id : generateId('prompt');
    const variations = srcPrompt.variations.map((v) => ({
      id: effectiveMode === 'replace' ? v.id : generateId('var'),
      label: v.label,
      promptText: v.promptText,
      imageIds: v.imageIds.map((imgId) => (imgId ? imageMap.get(imgId) ?? null : null)),
    }));
    const activeVariationId =
      variations.find((_, idx) => srcPrompt.variations[idx]?.id === srcPrompt.activeVariationId)
        ?.id ??
      variations[0]?.id ??
      '';

    const mappedOwnerId = srcPrompt.ownerId
      ? userIdMap.get(srcPrompt.ownerId) ?? GUEST_USER_ID
      : GUEST_USER_ID;

    const entry: PromptEntry = {
      id: newPromptId,
      ownerId: mappedOwnerId,
      title: srcPrompt.title,
      status: srcPrompt.status === 'review' ? 'review' : 'published',
      isFavorite: Boolean(srcPrompt.isFavorite),
      copyCount:
        typeof srcPrompt.copyCount === 'number' &&
        Number.isFinite(srcPrompt.copyCount) &&
        srcPrompt.copyCount >= 0
          ? Math.floor(srcPrompt.copyCount)
          : 0,
      activeVariationId,
      variations,
      updatedAt: srcPrompt.updatedAt || Date.now(),
      createdAt: srcPrompt.createdAt || Date.now(),
    };
    await savePromptEntry(entry);
    onProgress?.(80 + Math.round(((i + 1) / totalPrompts) * 20), `${i + 1} / ${parsed.prompts.length}`);
  }

  const incomingInspirations = Array.isArray(parsed.inspirations) ? parsed.inspirations : [];
  for (const srcInsp of incomingInspirations) {
    const mappedOwnerId = srcInsp.ownerId
      ? userIdMap.get(srcInsp.ownerId) ?? GUEST_USER_ID
      : GUEST_USER_ID;
    await saveInspirationItem({
      id: effectiveMode === 'replace' ? srcInsp.id : generateId('insp'),
      ownerId: mappedOwnerId,
      imageId: srcInsp.imageId ? imageMap.get(srcInsp.imageId) ?? null : null,
      caption: srcInsp.caption ?? '',
      rawIdea: srcInsp.rawIdea ?? '',
      sourceLink: srcInsp.sourceLink ?? '',
      createdAt: srcInsp.createdAt || Date.now(),
      updatedAt: srcInsp.updatedAt || Date.now(),
    });
  }

  const incomingActivity = Array.isArray(parsed.activity) ? parsed.activity : [];
  for (const ev of incomingActivity) {
    const mappedOwnerId = ev.ownerId ? userIdMap.get(ev.ownerId) ?? GUEST_USER_ID : GUEST_USER_ID;
    await logActivityEvent(
      mappedOwnerId,
      ev.type,
      ev.targetId,
      ev.timestamp,
      effectiveMode === 'replace' ? ev.id : undefined,
    );
  }

  restoreSavedSortMode(parsed.sortMode, effectiveMode);
  onProgress?.(100, '100%');
  return {
    importedPrompts: parsed.prompts.length,
    importedImages: imageEntries.length,
    importedUsers,
  };
}
