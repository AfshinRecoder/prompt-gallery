export const GUEST_USER_ID = 'guest';

export type UserRole = 'admin' | 'member';

export interface UserProfile {
  id: string;
  name: string;
  /** First created user becomes 'admin' and can manage other users; subsequent users are 'member' */
  role?: UserRole;
  /** Salted SHA-256 hash; empty string when no password is set */
  passwordHash: string;
  passwordSalt: string;
  accentColor: string;
  createdAt: number;
}

export interface PromptVariation {
  id: string;
  label: string;
  promptText: string;
  /** Fixed 5-slot array [0..4] holding image IDs from IndexedDB `images` store */
  imageIds: (string | null)[];
}

export type PromptStatus = 'published' | 'review';

export interface PromptEntry {
  id: string;
  ownerId: string;
  title: string;
  status?: PromptStatus;
  isFavorite: boolean;
  copyCount: number;
  activeVariationId: string;
  variations: PromptVariation[];
  createdAt: number;
  updatedAt: number;
}

export interface InspirationItem {
  id: string;
  ownerId: string;
  /** Optional saved image ID in IndexedDB `images` store (original quality) */
  imageId: string | null;
  /** Short description / caption next to the image */
  caption: string;
  /** Raw unfinished idea text or visual keywords */
  rawIdea: string;
  /** Image source attribution or reference URL */
  sourceLink: string;
  createdAt: number;
  updatedAt: number;
}

export interface StoredImageRecord {
  id: string;
  blob: Blob;
  mimeType: string;
  size: number;
  createdAt: number;
}

export interface StorageStats {
  promptCount: number;
  variationCount: number;
  imageCount: number;
  totalImageBytes: number;
  browserUsageBytes: number;
  browserQuotaBytes: number;
  isPersisted: boolean;
}

export type ActivityEventType = 'create' | 'edit' | 'copy' | 'inspiration';

export interface ActivityEvent {
  id: string;
  ownerId: string;
  type: ActivityEventType;
  targetId: string;
  timestamp: number;
}

export type AppView = 'gallery' | 'review' | 'inspiration' | 'analytics' | 'storage';

export type GridDensity = '2' | '3' | '4';

export type SortMode = 'newest' | 'oldest' | 'mostUsed' | 'az';

export type ThemeMode = 'dark' | 'light';

export type Language = 'fa' | 'en';
