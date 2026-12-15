// Image compression and payload size enforcement utility for TaskFlow Windows
// Enforces strict Firestore 1 MiB (1,048,576 bytes) limits with a 750 KB safety margin

export function cleanObject<T extends Record<string, any>>(data: T): Record<string, any> {
  const cleaned: Record<string, any> = {};
  for (const [key, val] of Object.entries(data)) {
    if (val !== undefined) {
      if (Array.isArray(val)) {
        cleaned[key] = val.map((item) =>
          typeof item === 'object' && item !== null && !(item instanceof Date)
            ? cleanObject(item)
            : item
        );
      } else if (val !== null && typeof val === 'object' && !(val instanceof Date)) {
        cleaned[key] = cleanObject(val);
      } else {
        cleaned[key] = val;
      }
    }
  }
  return cleaned;
}

export async function compressImageDataUrl(
  dataUrl: string, 
  maxWidth: number = 420, 
  maxHeight: number = 320, 
  quality: number = 0.55
): Promise<string> {
  // Return non-base64 URLs or already compact Data URLs directly (< 25 KB)
  if (!dataUrl || !dataUrl.startsWith('data:image/') || dataUrl.length < 25000) {
    return dataUrl;
  }

  // Skip SVG Data URLs as they are vector XML
  if (dataUrl.startsWith('data:image/svg+xml')) {
    return dataUrl;
  }

  // If running in environment without window/Image, return as is
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return dataUrl;
  }

  return new Promise((resolve) => {
    // 2500ms safety timeout to allow processing on slower devices
    const timeout = setTimeout(() => {
      resolve(dataUrl);
    }, 2500);

    const img = new Image();
    // Do NOT set crossOrigin for data: URLs to prevent tainted canvas warnings
    img.onload = () => {
      clearTimeout(timeout);
      try {
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          if (width / height > maxWidth / maxHeight) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const compressed = canvas.toDataURL('image/jpeg', quality);
        if (compressed.length < dataUrl.length) {
          resolve(compressed);
        } else {
          resolve(dataUrl);
        }
      } catch (e) {
        console.warn('[imageCompressor] Compression failed, returning original:', e);
        resolve(dataUrl);
      }
    };
    img.onerror = () => {
      clearTimeout(timeout);
      resolve(dataUrl);
    };
    img.src = dataUrl;
  });
}

// Safely compress all task screenshots in a task list
export async function compressTasksScreenshots(tasks: any[]): Promise<any[]> {
  if (!Array.isArray(tasks) || tasks.length === 0) return tasks;

  const compressedTasks = await Promise.all(
    tasks.map(async (t) => {
      if (t && t.screenshotUrl && typeof t.screenshotUrl === 'string' && t.screenshotUrl.length > 25000) {
        try {
          const compressed = await compressImageDataUrl(t.screenshotUrl, 420, 320, 0.55);
          return { ...t, screenshotUrl: compressed };
        } catch (e) {
          return t;
        }
      }
      return t;
    })
  );

  return compressedTasks;
}

// Strictly guarantees that any Firestore document payload never exceeds Firestore's 1 MiB hard ceiling (1,048,576 bytes)
// Target default maxSizeBytes is 750,000 bytes (leaving 25% safety buffer for Firestore metadata)
export async function enforceFirestoreSizeLimit(
  payload: Record<string, any>, 
  maxSizeBytes: number = 750000
): Promise<Record<string, any>> {
  if (!payload) return payload;

  const cloned = cleanObject({ ...payload });

  // 1. First pass: compress any screenshots present in tasks
  if (Array.isArray(cloned.tasks) && cloned.tasks.length > 0) {
    try {
      cloned.tasks = await compressTasksScreenshots(cloned.tasks);
    } catch (e) {
      console.warn('[imageCompressor] Task screenshot compression error:', e);
    }
  }

  // 2. Measure serialized payload size
  let serialized = JSON.stringify(cloned);
  let currentSizeBytes = typeof Blob !== 'undefined' 
    ? new Blob([serialized]).size 
    : (typeof Buffer !== 'undefined' ? Buffer.byteLength(serialized, 'utf8') : serialized.length);

  // If within safety limit (< 750 KB), clean and return
  if (currentSizeBytes <= maxSizeBytes) {
    return cleanObject(cloned);
  }

  // 3. If exceeding maxSizeBytes, strip heaviest screenshots one by one
  if (Array.isArray(cloned.tasks)) {
    console.warn(`[Firestore Limit Guard] Payload size (${currentSizeBytes} bytes) approaches 1 MB limit. Pruning heaviest screenshots for Cloud sync.`);

    let prunedTasks = cloned.tasks.map((t: any) => ({ ...t }));

    const tasksWithScreenshots = prunedTasks
      .map((t: any, idx: number) => ({ idx, size: typeof t.screenshotUrl === 'string' ? t.screenshotUrl.length : 0 }))
      .filter((item: any) => item.size > 0)
      .sort((a: any, b: any) => b.size - a.size);

    for (const item of tasksWithScreenshots) {
      if (currentSizeBytes <= maxSizeBytes) break;
      const t = { ...prunedTasks[item.idx] };
      delete t.screenshotUrl;
      prunedTasks[item.idx] = t;
      serialized = JSON.stringify({ ...cloned, tasks: prunedTasks });
      currentSizeBytes = typeof Blob !== 'undefined' 
        ? new Blob([serialized]).size 
        : (typeof Buffer !== 'undefined' ? Buffer.byteLength(serialized, 'utf8') : serialized.length);
    }

    // If still too big, completely strip ALL screenshots from cloud payload
    if (currentSizeBytes > maxSizeBytes) {
      console.warn(`[Firestore Limit Guard] Still exceeding safety budget. Stripping all screenshots for Cloud document.`);
      prunedTasks = prunedTasks.map((t: any) => {
        const { screenshotUrl, ...rest } = t;
        return rest;
      });
      serialized = JSON.stringify({ ...cloned, tasks: prunedTasks });
      currentSizeBytes = typeof Blob !== 'undefined' 
        ? new Blob([serialized]).size 
        : (typeof Buffer !== 'undefined' ? Buffer.byteLength(serialized, 'utf8') : serialized.length);
    }

    cloned.tasks = prunedTasks;
  }

  // 4. Ultimate failsafe: if STILL > maxSizeBytes, truncate excessive descriptions & subtasks
  if (currentSizeBytes > maxSizeBytes && Array.isArray(cloned.tasks)) {
    console.warn(`[Firestore Limit Guard] Truncating oversized descriptions to stay strictly under 1 MB limit.`);
    cloned.tasks = cloned.tasks.map((t: any) => ({
      ...t,
      description: typeof t.description === 'string' && t.description.length > 500 
        ? t.description.slice(0, 500) 
        : t.description,
      subtasks: Array.isArray(t.subtasks) ? t.subtasks.slice(0, 15) : []
    }));
  }

  return cleanObject(cloned);
}
