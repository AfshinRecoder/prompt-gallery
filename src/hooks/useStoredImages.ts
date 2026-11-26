import {useEffect, useState} from 'react';
import {getImageObjectUrl} from '../db/promptDb';

export function useStoredImages(imageIds: (string | null)[]): (string | null)[] {
  const [urls, setUrls] = useState<(string | null)[]>(() => imageIds.map(() => null));
  const key = imageIds.map((id) => id ?? '').join('|');

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const resolved = await Promise.all(
        imageIds.map(async (id) => {
          if (!id) return null;
          try {
            return await getImageObjectUrl(id);
          } catch {
            return null;
          }
        }),
      );
      if (!cancelled) {
        setUrls(resolved);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [key]);

  return urls;
}
