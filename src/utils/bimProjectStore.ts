import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  BIM_CATEGORIES,
  BIM_DELIVERABLES,
  BIM_DISCIPLINES,
  BIM_LOD_LEVELS,
  BIM_SOFTWARE_OPTIONS,
  BIM_VIEWPORT_LABELS,
  type BimCategory,
  type BimDeliverable,
  type BimDiscipline,
  type BimLodLevel,
  type BimMediaSlide,
  type BimProject,
  type BimSoftware,
  type BimViewportLabel,
} from '../types/bimProject';
import { BIM_HERO_VISUAL_URL } from '../data/bimProjectsSeed';
import { db, handleFirestoreError, OperationType } from '../firebase';

const LOCAL_PROJECTS_KEY = 'loka_bim_projects_cache_v1';
const LOCAL_HIDDEN_IDS_KEY = 'loka_bim_hidden_ids_cache_v1';

export const COVER_IMAGE_REGEX =
  /^($|(https:\/\/|\/src\/assets\/|data:image\/(jpeg|jpg|png|webp);base64,).+)$/;
export const PROJECT_CODE_REGEX = /^[A-Z0-9\-_./]+$/;

export const MAX_COVER_IMAGE_CHARS = 340000;
export const MAX_SLIDE_IMAGE_CHARS = 150000;
export const MAX_MEDIA_SLIDES = 12;

export function makeBimProjectDocId(projectId: number): string {
  return `bim_${Math.floor(Math.abs(projectId))}`;
}

export function makeBimHiddenDocId(projectId: number): string {
  return `hidden_bim_${Math.floor(Math.abs(projectId))}`;
}

export function normalizeProjectCode(raw: string): string {
  const cleaned = raw
    .toUpperCase()
    .replace(/\s+/g, '-')
    .replace(/[^A-Z0-9\-_./]/g, '')
    .slice(0, 32);
  return cleaned.length >= 2 ? cleaned : `BIM-${new Date().getFullYear()}-01`;
}

export function promoteSlideAsCover(
  slides: BimMediaSlide[],
  slideId: string
): { mediaSlides: BimMediaSlide[]; coverImageUrl: string } {
  const idx = slides.findIndex((s) => s.id === slideId);
  if (idx <= 0) {
    return {
      mediaSlides: slides,
      coverImageUrl: slides[0]?.url || '',
    };
  }
  const target = slides[idx];
  const reordered = [target, ...slides.slice(0, idx), ...slides.slice(idx + 1)];
  return {
    mediaSlides: reordered,
    coverImageUrl: target.url,
  };
}

async function compressImageWithBudget(
  file: File,
  maxChars: number,
  attempts: Array<{ maxDim: number; quality: number }>
): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
      el.src = objectUrl;
    });

    for (const attempt of attempts) {
      let targetW = img.naturalWidth || 1000;
      let targetH = img.naturalHeight || 640;
      if (targetW > attempt.maxDim || targetH > attempt.maxDim) {
        const ratio = Math.min(attempt.maxDim / targetW, attempt.maxDim / targetH);
        targetW = Math.max(1, Math.round(targetW * ratio));
        targetH = Math.max(1, Math.round(targetH * ratio));
      }

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D tidak tersedia.');
      ctx.drawImage(img, 0, 0, targetW, targetH);

      let dataUrl = canvas.toDataURL('image/webp', attempt.quality);
      if (!dataUrl.startsWith('data:image/webp')) {
        dataUrl = canvas.toDataURL('image/jpeg', attempt.quality);
      }
      if (dataUrl.length <= maxChars) {
        return dataUrl;
      }
    }

    throw new Error(
      'Ukuran gambar masih terlalu besar setelah kompresi. Gunakan berkas lebih kecil atau tautan HTTPS.'
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function compressBimSlideImage(file: File): Promise<string> {
  return compressImageWithBudget(file, MAX_SLIDE_IMAGE_CHARS, [
    { maxDim: 960, quality: 0.72 },
    { maxDim: 780, quality: 0.64 },
    { maxDim: 620, quality: 0.56 },
    { maxDim: 480, quality: 0.5 },
  ]);
}

function sanitizeCategory(raw: unknown): BimCategory {
  if (typeof raw === 'string' && (BIM_CATEGORIES as readonly string[]).includes(raw)) {
    return raw as BimCategory;
  }
  return 'BIM Coordination';
}

function sanitizeLod(raw: unknown): BimLodLevel {
  if (typeof raw === 'string' && (BIM_LOD_LEVELS as readonly string[]).includes(raw)) {
    return raw as BimLodLevel;
  }
  return 'LOD 350';
}

function sanitizeDisciplines(raw: unknown): BimDiscipline[] {
  if (!Array.isArray(raw)) return ['Architecture'];
  const valid = Array.from(
    new Set(
      raw.filter(
        (v): v is BimDiscipline =>
          typeof v === 'string' && (BIM_DISCIPLINES as readonly string[]).includes(v)
      )
    )
  ).slice(0, 4);
  return valid.length > 0 ? valid : ['Architecture'];
}

function sanitizeSoftwareStack(raw: unknown): BimSoftware[] {
  if (!Array.isArray(raw)) return ['Revit'];
  const valid = Array.from(
    new Set(
      raw.filter(
        (v): v is BimSoftware =>
          typeof v === 'string' && (BIM_SOFTWARE_OPTIONS as readonly string[]).includes(v)
      )
    )
  ).slice(0, 6);
  return valid.length > 0 ? valid : ['Revit'];
}

function sanitizeDeliverables(raw: unknown): BimDeliverable[] {
  if (!Array.isArray(raw)) return ['Federated 3D Model'];
  const valid = Array.from(
    new Set(
      raw.filter(
        (v): v is BimDeliverable =>
          typeof v === 'string' && (BIM_DELIVERABLES as readonly string[]).includes(v)
      )
    )
  ).slice(0, 5);
  return valid.length > 0 ? valid : ['Federated 3D Model'];
}

function sanitizeViewportLabel(raw: unknown): BimViewportLabel {
  if (typeof raw === 'string' && (BIM_VIEWPORT_LABELS as readonly string[]).includes(raw)) {
    return raw as BimViewportLabel;
  }
  return '3D Model View';
}

function sanitizeMediaSlides(raw: unknown, budgetChars = 540000): BimMediaSlide[] {
  if (!Array.isArray(raw)) return [];
  const out: BimMediaSlide[] = [];
  let usedChars = 0;

  for (let i = 0; i < Math.min(raw.length, MAX_MEDIA_SLIDES); i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const rawUrl = typeof obj.url === 'string' ? obj.url.trim() : '';
    if (!rawUrl) continue;

    let url = rawUrl;
    if (url.startsWith('data:image/')) {
      if (url.length > MAX_SLIDE_IMAGE_CHARS || usedChars + url.length > budgetChars) {
        continue;
      }
      usedChars += url.length;
    } else if (url.length > 1000) {
      url = url.slice(0, 1000);
    }

    const id =
      typeof obj.id === 'string' && obj.id.trim()
        ? obj.id.trim().slice(0, 80)
        : `slide-${Date.now()}-${i + 1}`;
    const caption =
      typeof obj.caption === 'string' ? obj.caption.trim().slice(0, 500) : '';

    out.push({
      id,
      url,
      viewportLabel: sanitizeViewportLabel(obj.viewportLabel),
      caption,
    });
  }

  return out;
}

export function loadLocalBimProjects(): BimProject[] {
  try {
    const raw = localStorage.getItem(LOCAL_PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BimProject[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalBimProjects(records: BimProject[]): void {
  try {
    localStorage.setItem(LOCAL_PROJECTS_KEY, JSON.stringify(records));
  } catch {
    // Gracefully ignore storage quota issues
  }
}

export function loadLocalHiddenBimIds(): number[] {
  try {
    const raw = localStorage.getItem(LOCAL_HIDDEN_IDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((n) => Number(n)).filter((n) => Number.isFinite(n) && n > 0);
  } catch {
    return [];
  }
}

export function saveLocalHiddenBimIds(ids: number[]): void {
  try {
    localStorage.setItem(LOCAL_HIDDEN_IDS_KEY, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // Ignore storage quota issues
  }
}

export function subscribePublicBimProjects(
  onProjects: (projects: BimProject[]) => void
): () => void {
  const q = query(collection(db, 'bimProjects'), orderBy('updatedAt', 'desc'), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      const rows: BimProject[] = snap.docs
        .map((d) => {
          const data = d.data();
          const projectId = Number(data.projectId) || 0;
          const slides = sanitizeMediaSlides(data.mediaSlides, 900000);
          const rawCover = typeof data.coverImageUrl === 'string' ? data.coverImageUrl.trim() : '';
          const coverImageUrl = rawCover || slides[0]?.url || BIM_HERO_VISUAL_URL;
          const updatedAtMs =
            data.updatedAt && typeof data.updatedAt.toMillis === 'function'
              ? data.updatedAt.toMillis()
              : Date.now();

          return {
            id: projectId,
            projectCode: normalizeProjectCode(String(data.projectCode || `BIM-${projectId}`)),
            title: String(data.title || 'Proyek BIM'),
            location: String(data.location || 'Indonesia'),
            year: String(data.year || new Date().getFullYear()),
            category: sanitizeCategory(data.category),
            lodLevel: sanitizeLod(data.lodLevel),
            disciplines: sanitizeDisciplines(data.disciplines),
            softwareStack: sanitizeSoftwareStack(data.softwareStack),
            bimScopeSummary: String(data.bimScopeSummary || ''),
            clashResolution: String(data.clashResolution || ''),
            deliverables: sanitizeDeliverables(data.deliverables),
            featuredOnHome: Boolean(data.featuredOnHome),
            coverImageUrl,
            mediaSlides: slides,
            isBuiltInSeed: Boolean(data.isBuiltInOverride),
            updatedAtMs,
          };
        })
        .filter((p) => p.id > 0);

      onProjects(rows);
    },
    (error) => {
      console.warn('BIM projects subscription fallback:', error.message);
    }
  );
}

export function subscribeHiddenBimProjects(onHiddenIds: (ids: number[]) => void): () => void {
  const q = query(collection(db, 'bimHiddenProjects'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const ids = snap.docs
        .map((d) => Number(d.data().projectId))
        .filter((n) => Number.isFinite(n) && n > 0);
      onHiddenIds(ids);
    },
    (error) => {
      console.warn('Hidden BIM projects subscription fallback:', error.message);
    }
  );
}

export async function saveCloudBimProject(
  project: BimProject,
  userId: string
): Promise<void> {
  const docId = makeBimProjectDocId(project.id);
  const path = `bimProjects/${docId}`;

  const slides = sanitizeMediaSlides(project.mediaSlides, 480000);
  // Synchronize coverImageUrl with the first media slide if available
  const rawCover = (slides[0]?.url || project.coverImageUrl || '').trim();
  const safeCover =
    rawCover && rawCover.length <= MAX_COVER_IMAGE_CHARS && COVER_IMAGE_REGEX.test(rawCover)
      ? rawCover
      : '';

  const payload = {
    projectCode: normalizeProjectCode(project.projectCode),
    title: (project.title.trim() || 'Proyek BIM Baru').slice(0, 160),
    location: (project.location.trim() || 'Indonesia').slice(0, 140),
    year: (project.year.trim() || String(new Date().getFullYear())).slice(0, 20),
    category: sanitizeCategory(project.category),
    lodLevel: sanitizeLod(project.lodLevel),
    disciplines: sanitizeDisciplines(project.disciplines),
    softwareStack: sanitizeSoftwareStack(project.softwareStack),
    bimScopeSummary: (project.bimScopeSummary.trim() || 'Lingkup rekayasa BIM.').slice(0, 1200),
    clashResolution: project.clashResolution.trim().slice(0, 2000),
    deliverables: sanitizeDeliverables(project.deliverables),
    featuredOnHome: Boolean(project.featuredOnHome),
    coverImageUrl: safeCover,
    mediaSlides: slides,
  };

  const ref = doc(db, 'bimProjects', docId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        ...payload,
        userId: userId.slice(0, 128),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        docId,
        projectId: Math.floor(Math.abs(project.id)),
        userId: userId.slice(0, 128),
        ...payload,
        isBuiltInOverride: Boolean(project.isBuiltInSeed),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCloudBimProject(projectId: number): Promise<void> {
  const docId = makeBimProjectDocId(projectId);
  const path = `bimProjects/${docId}`;
  try {
    await deleteDoc(doc(db, 'bimProjects', docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function hideCloudSeedBimProject(
  projectId: number,
  userId: string
): Promise<void> {
  const docId = makeBimHiddenDocId(projectId);
  const path = `bimHiddenProjects/${docId}`;
  try {
    await setDoc(doc(db, 'bimHiddenProjects', docId), {
      docId,
      projectId: Math.floor(Math.abs(projectId)),
      userId: userId.slice(0, 128),
      hiddenAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}
