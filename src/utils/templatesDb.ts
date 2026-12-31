import { DEFAULT_STUDIO_CONFIG, StudioConfig } from '../types/studio';
import { BUILT_IN_PRESETS } from './presets';

export interface ProTemplate {
  id: string;
  name: string;
  builtIn?: boolean;
  createdAt: number;
  updatedAt: number;
  config: StudioConfig;
  logoDataUrl?: string | null;
  speakerDataUrl?: string | null;
  backgroundDataUrl?: string | null;
  thumbnailDataUrl?: string | null;
}

const DB_NAME = 'ultra_bass_templates_db';
const DB_VERSION = 1;
const STORE_NAME = 'templates';
const LEGACY_LS_KEY = 'ultra_bass_studio_presets_v1';
const LEGACY_MIGRATED_FLAG = 'ultra_bass_idb_migrated_v1';
const DEFAULT_TEMPLATE_KEY = 'ultra_bass_default_template_id';

function openTemplatesDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB no disponible'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Error abriendo IndexedDB'));
  });
}

function normalizeConfig(raw: Partial<StudioConfig> & { waveStyle?: string }): StudioConfig {
  const migratedNeon = (raw.waveStyle as string | undefined) === 'neon_border';
  return {
    ...DEFAULT_STUDIO_CONFIG,
    ...raw,
    waveStyle: migratedNeon
      ? 'split_center'
      : ((raw.waveStyle as StudioConfig['waveStyle']) || DEFAULT_STUDIO_CONFIG.waveStyle),
    neonBorderEnabled: migratedNeon ? true : Boolean(raw.neonBorderEnabled),
    // Never force preview-only Safe Zone on load
    safeZoneOverlay: Boolean(raw.safeZoneOverlay),
  };
}

function builtInAsTemplates(): ProTemplate[] {
  return BUILT_IN_PRESETS.map((p, idx) => ({
    id: p.id,
    name: p.name,
    builtIn: true,
    createdAt: idx,
    updatedAt: idx,
    config: normalizeConfig(p.config),
  }));
}

async function readAllCustomFromIdb(): Promise<ProTemplate[]> {
  const db = await openTemplatesDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => {
      const list = (req.result as ProTemplate[]) || [];
      resolve(
        list
          .map((t) => ({
            ...t,
            builtIn: false,
            config: normalizeConfig(t.config),
          }))
          .sort((a, b) => b.updatedAt - a.updatedAt)
      );
    };
    req.onerror = () => reject(req.error);
  });
}

async function putTemplateInIdb(template: ProTemplate): Promise<void> {
  const db = await openTemplatesDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put({ ...template, builtIn: false });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteTemplateInIdb(id: string): Promise<void> {
  const db = await openTemplatesDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Loads all templates (built-in + IndexedDB), migrating any legacy localStorage presets once.
 */
export async function initAndLoadTemplates(): Promise<ProTemplate[]> {
  try {
    const alreadyMigrated = localStorage.getItem(LEGACY_MIGRATED_FLAG);
    if (!alreadyMigrated) {
      const raw = localStorage.getItem(LEGACY_LS_KEY);
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as Array<{ id: string; name: string; config: StudioConfig }>;
          if (Array.isArray(parsed)) {
            const now = Date.now();
            for (let i = 0; i < parsed.length; i++) {
              const p = parsed[i];
              if (!p || !p.name || !p.config) continue;
              await putTemplateInIdb({
                id: p.id || `migrated_${now}_${i}`,
                name: p.name,
                builtIn: false,
                createdAt: now + i,
                updatedAt: now + i,
                config: normalizeConfig(p.config),
              });
            }
          }
        } catch {
          // Ignore malformed legacy localStorage
        }
      }
      localStorage.setItem(LEGACY_MIGRATED_FLAG, '1');
    }
    const custom = await readAllCustomFromIdb();
    return [...builtInAsTemplates(), ...custom];
  } catch {
    return builtInAsTemplates();
  }
}

export async function saveNewTemplate(params: {
  name: string;
  config: StudioConfig;
  logoDataUrl?: string | null;
  speakerDataUrl?: string | null;
  backgroundDataUrl?: string | null;
  thumbnailDataUrl?: string | null;
}): Promise<{ created: ProTemplate; all: ProTemplate[] }> {
  const now = Date.now();
  const created: ProTemplate = {
    id: `tpl_${now}_${Math.random().toString(36).slice(2, 6)}`,
    name: params.name.trim() || 'Mi Plantilla Pro',
    builtIn: false,
    createdAt: now,
    updatedAt: now,
    config: normalizeConfig(params.config),
    logoDataUrl: params.logoDataUrl ?? null,
    speakerDataUrl: params.speakerDataUrl ?? null,
    backgroundDataUrl: params.backgroundDataUrl ?? null,
    thumbnailDataUrl: params.thumbnailDataUrl ?? null,
  };
  await putTemplateInIdb(created);
  const custom = await readAllCustomFromIdb();
  return { created, all: [...builtInAsTemplates(), ...custom] };
}

export async function updateExistingTemplate(
  existing: ProTemplate,
  patch: Partial<Omit<ProTemplate, 'id' | 'builtIn' | 'createdAt'>>
): Promise<ProTemplate[]> {
  if (existing.builtIn) return initAndLoadTemplates();
  const updated: ProTemplate = {
    ...existing,
    ...patch,
    builtIn: false,
    updatedAt: Date.now(),
    config: patch.config ? normalizeConfig(patch.config) : existing.config,
  };
  await putTemplateInIdb(updated);
  const custom = await readAllCustomFromIdb();
  return [...builtInAsTemplates(), ...custom];
}

export async function duplicateTemplate(source: ProTemplate): Promise<{
  duplicated: ProTemplate;
  all: ProTemplate[];
}> {
  const now = Date.now();
  const duplicated: ProTemplate = {
    ...source,
    id: `tpl_${now}_${Math.random().toString(36).slice(2, 6)}`,
    name: `${source.name} (Copia)`,
    builtIn: false,
    createdAt: now,
    updatedAt: now,
    config: normalizeConfig(source.config),
  };
  await putTemplateInIdb(duplicated);
  const custom = await readAllCustomFromIdb();
  return { duplicated, all: [...builtInAsTemplates(), ...custom] };
}

export async function deleteTemplateById(id: string): Promise<ProTemplate[]> {
  await deleteTemplateInIdb(id);
  if (getDefaultTemplateId() === id) {
    setDefaultTemplateId(null);
  }
  const custom = await readAllCustomFromIdb();
  return [...builtInAsTemplates(), ...custom];
}

export function getDefaultTemplateId(): string | null {
  try {
    return localStorage.getItem(DEFAULT_TEMPLATE_KEY);
  } catch {
    return null;
  }
}

export function setDefaultTemplateId(id: string | null): void {
  try {
    if (id) localStorage.setItem(DEFAULT_TEMPLATE_KEY, id);
    else localStorage.removeItem(DEFAULT_TEMPLATE_KEY);
  } catch {
    // Ignore Safari private browsing quota errors
  }
}

export function exportTemplateToJson(tpl: ProTemplate): void {
  const payload = {
    schema: 'ultra-bass-studio-template-v2',
    exportedAt: new Date().toISOString(),
    name: tpl.name,
    config: tpl.config,
    logoDataUrl: tpl.logoDataUrl ?? null,
    speakerDataUrl: tpl.speakerDataUrl ?? null,
    backgroundDataUrl: tpl.backgroundDataUrl ?? null,
    thumbnailDataUrl: tpl.thumbnailDataUrl ?? null,
  };
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = tpl.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'plantilla';
  a.href = url;
  a.download = `ultra-bass-${safeName}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function importTemplateFromJsonFile(
  file: File
): Promise<{ imported: ProTemplate; all: ProTemplate[] }> {
  const text = await file.text();
  const parsed = JSON.parse(text) as Partial<ProTemplate> & { config?: StudioConfig };
  if (!parsed || typeof parsed !== 'object' || !parsed.config) {
    throw new Error('Archivo JSON de plantilla inválido.');
  }
  const res = await saveNewTemplate({
    name: parsed.name || file.name.replace(/\.json$/i, ''),
    config: parsed.config,
    logoDataUrl: parsed.logoDataUrl ?? null,
    speakerDataUrl: parsed.speakerDataUrl ?? null,
    backgroundDataUrl: parsed.backgroundDataUrl ?? null,
    thumbnailDataUrl: parsed.thumbnailDataUrl ?? null,
  });
  return { imported: res.created, all: res.all };
}

/**
 * Helper to convert an HTMLImageElement (if loaded from blob/URL) into a compact data URL
 * so logos and speakers persist inside IndexedDB templates and exported JSON files.
 */
export function imageElementToDataUrl(
  img: HTMLImageElement | null,
  maxDim = 900,
  mime = 'image/png',
  quality = 0.92
): string | null {
  if (!img || img.naturalWidth <= 0 || img.naturalHeight <= 0) return null;
  try {
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, w, h);
    return c.toDataURL(mime, quality);
  } catch {
    return null;
  }
}

export function captureCanvasThumbnail(
  canvas: HTMLCanvasElement | null,
  maxWidth = 240
): string | null {
  if (!canvas || canvas.width <= 0 || canvas.height <= 0) return null;
  try {
    const scale = Math.min(1, maxWidth / canvas.width);
    const w = Math.max(1, Math.round(canvas.width * scale));
    const h = Math.max(1, Math.round(canvas.height * scale));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(canvas, 0, 0, w, h);
    return c.toDataURL('image/jpeg', 0.78);
  } catch {
    return null;
  }
}
