import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Layers,
  Loader2,
  Pencil,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  BIM_VIEWPORT_LABELS,
  type BimMediaSlide,
  type BimProject,
  type BimViewportLabel,
} from '../types/bimProject';
import {
  compressBimSlideImage,
  MAX_MEDIA_SLIDES,
  promoteSlideAsCover,
} from '../utils/bimProjectStore';

interface BimProjectDetailModalProps {
  project: BimProject | null;
  isAdmin: boolean;
  onClose: () => void;
  onEditProject: (project: BimProject) => void;
  onDeleteProject: (project: BimProject) => Promise<void> | void;
  onUpdateProjectMedia: (
    project: BimProject,
    nextSlides: BimMediaSlide[],
    nextCoverUrl: string
  ) => Promise<void>;
}

export const BimProjectDetailModal: React.FC<BimProjectDetailModalProps> = ({
  project,
  isAdmin,
  onClose,
  onEditProject,
  onDeleteProject,
  onUpdateProjectMedia,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [managingPhotos, setManagingPhotos] = useState(false);
  const [uploadViewportLabel, setUploadViewportLabel] =
    useState<BimViewportLabel>('3D Model View');
  const [uploadCaption, setUploadCaption] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [busyMedia, setBusyMedia] = useState(false);
  const [mediaFeedback, setMediaFeedback] = useState<string | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  const slides: BimMediaSlide[] =
    project && project.mediaSlides.length > 0
      ? project.mediaSlides
      : project && project.coverImageUrl
      ? [
          {
            id: `cover-${project.id}`,
            url: project.coverImageUrl,
            viewportLabel: '3D Model View',
            caption: project.bimScopeSummary,
          },
        ]
      : [];

  useEffect(() => {
    setActiveIndex(0);
    setManagingPhotos(false);
    setConfirmDelete(false);
    setMediaFeedback(null);
    setMediaError(null);
  }, [project?.id]);

  useEffect(() => {
    if (activeIndex >= slides.length && slides.length > 0) {
      setActiveIndex(0);
    }
  }, [slides.length, activeIndex]);

  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft' && slides.length > 1) {
        setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
      } else if (e.key === 'ArrowRight' && slides.length > 1) {
        setActiveIndex((prev) => (prev + 1) % slides.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [project, slides.length, onClose]);

  if (!project) return null;

  const activeSlide = slides[activeIndex] || null;
  const isHighLod = project.lodLevel === 'LOD 400' || project.lodLevel === 'LOD 500';

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    if (slides.length >= MAX_MEDIA_SLIDES) {
      setMediaError(`Maksimal ${MAX_MEDIA_SLIDES} slide per proyek.`);
      return;
    }

    setBusyMedia(true);
    setMediaError(null);
    setMediaFeedback(null);
    try {
      const remainingSlots = MAX_MEDIA_SLIDES - slides.length;
      const fileList = Array.from(files).slice(0, remainingSlots);
      const added: BimMediaSlide[] = [];

      for (let i = 0; i < fileList.length; i++) {
        const compressedUrl = await compressBimSlideImage(fileList[i]);
        added.push({
          id: `slide-${Date.now()}-${i}`,
          url: compressedUrl,
          viewportLabel: uploadViewportLabel,
          caption:
            uploadCaption.trim() ||
            `${project.projectCode} — ${uploadViewportLabel}`,
        });
      }

      const nextSlides = [...slides, ...added];
      const nextCover = nextSlides[0]?.url || project.coverImageUrl;
      await onUpdateProjectMedia(project, nextSlides, nextCover);
      setActiveIndex(nextSlides.length - 1);
      setUploadCaption('');
      setMediaFeedback(`${added.length} foto viewport berhasil dikompresi dan disimpan.`);
    } catch (err: unknown) {
      setMediaError(
        err instanceof Error ? err.message : 'Gagal memproses unggahan gambar.'
      );
    } finally {
      setBusyMedia(false);
      e.target.value = '';
    }
  };

  const handleAddUrlSlide = async () => {
    const cleanUrl = externalUrl.trim();
    if (!cleanUrl.startsWith('https://')) {
      setMediaError('Tautan gambar harus diawali https://.');
      return;
    }
    if (slides.length >= MAX_MEDIA_SLIDES) {
      setMediaError(`Maksimal ${MAX_MEDIA_SLIDES} slide per proyek.`);
      return;
    }

    setBusyMedia(true);
    setMediaError(null);
    setMediaFeedback(null);
    try {
      const newSlide: BimMediaSlide = {
        id: `slide-url-${Date.now()}`,
        url: cleanUrl,
        viewportLabel: uploadViewportLabel,
        caption:
          uploadCaption.trim() ||
          `${project.projectCode} — ${uploadViewportLabel}`,
      };
      const nextSlides = [...slides, newSlide];
      const nextCover = nextSlides[0]?.url || project.coverImageUrl;
      await onUpdateProjectMedia(project, nextSlides, nextCover);
      setExternalUrl('');
      setUploadCaption('');
      setActiveIndex(nextSlides.length - 1);
      setMediaFeedback('Slide URL viewport berhasil ditambahkan ke Firestore.');
    } catch (err: unknown) {
      setMediaError(
        err instanceof Error ? err.message : 'Gagal menambahkan URL slide.'
      );
    } finally {
      setBusyMedia(false);
    }
  };

  const handleSetAsCover = async (slideId: string) => {
    setBusyMedia(true);
    setMediaError(null);
    setMediaFeedback(null);
    try {
      const { mediaSlides, coverImageUrl } = promoteSlideAsCover(slides, slideId);
      await onUpdateProjectMedia(project, mediaSlides, coverImageUrl);
      setActiveIndex(0);
      setMediaFeedback(
        'Sampul diperbarui & disinkronkan dengan thumbnail kartu depan dan slide pertama.'
      );
    } catch (err: unknown) {
      setMediaError(
        err instanceof Error ? err.message : 'Gagal memperbarui sampul proyek.'
      );
    } finally {
      setBusyMedia(false);
    }
  };

  const handleRemoveSlide = async (slideId: string) => {
    if (slides.length <= 1) {
      setMediaError('Minimal harus tersisa 1 foto viewport pada proyek.');
      return;
    }
    setBusyMedia(true);
    setMediaError(null);
    setMediaFeedback(null);
    try {
      const nextSlides = slides.filter((s) => s.id !== slideId);
      const nextCover = nextSlides[0]?.url || '';
      await onUpdateProjectMedia(project, nextSlides, nextCover);
      setActiveIndex(0);
      setMediaFeedback('Slide dihapus dan sampul disinkronkan.');
    } catch (err: unknown) {
      setMediaError(
        err instanceof Error ? err.message : 'Gagal menghapus slide.'
      );
    } finally {
      setBusyMedia(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await onDeleteProject(project);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06090F]/88 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bim-detail-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-6xl bg-[#131A26] border border-[#1E293B] rounded-xl overflow-hidden shadow-2xl my-auto max-h-[92vh] flex flex-col"
      >
        {/* Top Modal Header Bar */}
        <div className="px-5 py-3.5 border-b border-[#1E293B] bg-[#0E141F] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono-tech text-xs font-semibold text-[#06B6D4] whitespace-nowrap">
              {project.projectCode}
            </span>
            <span
              className={`font-mono-tech text-[11px] font-semibold px-2 py-0.5 rounded border whitespace-nowrap shrink-0 ${
                isHighLod
                  ? 'bg-[#F59E0B]/15 border-[#F59E0B]/50 text-[#F59E0B]'
                  : 'bg-[#F59E0B]/10 border-[#F59E0B]/35 text-[#FBBF24]'
              }`}
            >
              {project.lodLevel}
            </span>
            <span className="hidden sm:inline font-mono-tech text-xs text-[#64748B] truncate">
              {project.category} · {project.year}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={() => setManagingPhotos((prev) => !prev)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap ${
                  managingPhotos
                    ? 'bg-[#06B6D4] border-[#06B6D4] text-[#0B0F17] font-semibold'
                    : 'bg-[#131A26] border-[#1E293B] text-[#E2E8F0] hover:border-[#06B6D4]'
                }`}
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>Kelola Foto</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup detail proyek"
              className="w-8 h-8 rounded-lg border border-[#1E293B] bg-[#131A26] text-[#94A3B8] hover:text-[#F1F5F9] hover:border-[#06B6D4]/60 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Split-View Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 overflow-y-auto flex-1">
          {/* ===============================================================
              LEFT PANE: VIEWPORT GALLERY + INLINE ADMIN PHOTO MANAGER
             =============================================================== */}
          <div className="lg:col-span-7 p-5 sm:p-6 border-b lg:border-b-0 lg:border-r border-[#1E293B] flex flex-col gap-4 bg-[#0B0F17]/40">
            {/* Active Viewport Stage */}
            <div className="relative aspect-[16/10] w-full rounded-lg overflow-hidden bg-[#0B0F17] border border-[#1E293B]">
              {activeSlide && !failedUrls[activeSlide.id] ? (
                <img
                  src={activeSlide.url}
                  alt={activeSlide.caption || project.title}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedUrls((prev) => ({ ...prev, [activeSlide.id]: true }))
                  }
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-blueprint-dense flex flex-col items-center justify-center gap-2 p-6">
                  <Layers className="w-7 h-7 text-[#06B6D4]/70" />
                  <span className="font-mono-tech text-xs text-[#94A3B8]">
                    {project.projectCode} · VIEWPORT
                  </span>
                </div>
              )}

              {/* Top Overlay: Viewport Label + Cover Indicator */}
              <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
                <span className="px-2.5 py-1 rounded bg-[#0B0F17]/88 border border-[#1E293B] font-mono-tech text-[11px] font-medium text-[#06B6D4]">
                  {activeSlide?.viewportLabel || '3D Model View'}
                </span>
                <div className="flex items-center gap-2">
                  {activeIndex === 0 && (
                    <span className="px-2 py-1 rounded bg-[#0B0F17]/88 border border-[#F59E0B]/45 font-mono-tech text-[10.5px] font-semibold text-[#F59E0B]">
                      SAMPUL UTAMA
                    </span>
                  )}
                  <span className="px-2 py-1 rounded bg-[#0B0F17]/88 border border-[#1E293B] font-mono-tech text-[11px] text-[#E2E8F0]">
                    {String(activeIndex + 1).padStart(2, '0')} /{' '}
                    {String(Math.max(1, slides.length)).padStart(2, '0')}
                  </span>
                </div>
              </div>

              {/* Prev / Next Arrows */}
              {slides.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length)
                    }
                    aria-label="Slide sebelumnya"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg bg-[#0B0F17]/85 border border-[#1E293B] hover:border-[#06B6D4] text-[#F1F5F9] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveIndex((prev) => (prev + 1) % slides.length)}
                    aria-label="Slide berikutnya"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg bg-[#0B0F17]/85 border border-[#1E293B] hover:border-[#06B6D4] text-[#F1F5F9] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            {/* Active Slide Caption + Quick Set-as-Cover for Admin */}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <p className="text-xs sm:text-[13px] text-[#CBD5E1] leading-relaxed flex-1">
                {activeSlide?.caption || project.bimScopeSummary}
              </p>
              {isAdmin && activeSlide && activeIndex > 0 && (
                <button
                  type="button"
                  disabled={busyMedia}
                  onClick={() => void handleSetAsCover(activeSlide.id)}
                  className="px-3 py-1.5 rounded-lg bg-[#F59E0B]/15 hover:bg-[#F59E0B]/25 border border-[#F59E0B]/50 text-[#F59E0B] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <Star className="w-3.5 h-3.5" />
                  <span>Jadikan Sampul</span>
                </button>
              )}
            </div>

            {/* Thumbnail Strip */}
            {slides.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                {slides.map((slide, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <div key={slide.id} className="space-y-1.5">
                      <button
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        className={`relative w-full aspect-[16/10] rounded-lg overflow-hidden border transition-colors cursor-pointer block ${
                          isActive
                            ? 'border-[#06B6D4] ring-1 ring-[#06B6D4]/50'
                            : 'border-[#1E293B] hover:border-[#334155]'
                        }`}
                      >
                        <img
                          src={slide.url}
                          alt={slide.viewportLabel}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        {idx === 0 && (
                          <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-[#0B0F17]/90 font-mono-tech text-[9px] font-semibold text-[#F59E0B]">
                            COVER
                          </span>
                        )}
                      </button>

                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono-tech text-[10px] text-[#94A3B8] truncate">
                          {slide.viewportLabel}
                        </span>
                        {isAdmin && managingPhotos && (
                          <div className="flex items-center gap-1 shrink-0">
                            {idx > 0 && (
                              <button
                                type="button"
                                disabled={busyMedia}
                                onClick={() => void handleSetAsCover(slide.id)}
                                title="Jadikan Sampul"
                                className="text-[10px] font-mono-tech text-[#F59E0B] hover:underline cursor-pointer"
                              >
                                Sampul
                              </button>
                            )}
                            {slides.length > 1 && (
                              <button
                                type="button"
                                disabled={busyMedia}
                                onClick={() => void handleRemoveSlide(slide.id)}
                                aria-label="Hapus slide"
                                className="text-[#94A3B8] hover:text-[#F59E0B] cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Admin-Only Inline "Kelola Foto" Tray */}
            {isAdmin && managingPhotos && (
              <div className="mt-1 p-4 rounded-lg bg-[#131A26] border border-[#06B6D4]/40 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono-tech text-xs font-semibold text-[#06B6D4]">
                    KELOLA FOTO VIEWPORT ({slides.length}/{MAX_MEDIA_SLIDES})
                  </p>
                  {busyMedia && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8]">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#06B6D4]" />
                      <span>Menyimpan...</span>
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block space-y-1 text-xs">
                    <span className="text-[#94A3B8]">Label Viewport</span>
                    <select
                      value={uploadViewportLabel}
                      onChange={(e) =>
                        setUploadViewportLabel(e.target.value as BimViewportLabel)
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#0B0F17] border border-[#1E293B] text-xs text-[#F1F5F9]"
                    >
                      {BIM_VIEWPORT_LABELS.map((lbl) => (
                        <option key={lbl} value={lbl}>
                          {lbl}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1 text-xs">
                    <span className="text-[#94A3B8]">Keterangan Slide (Opsional)</span>
                    <input
                      type="text"
                      value={uploadCaption}
                      onChange={(e) => setUploadCaption(e.target.value)}
                      placeholder="Contoh: Clash audit ducting lantai 4"
                      className="w-full px-3 py-2 rounded-lg bg-[#0B0F17] border border-[#1E293B] text-xs text-[#F1F5F9] placeholder:text-[#475569]"
                    />
                  </label>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <label className="px-3.5 py-2 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-[#0B0F17] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0 transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Unggah Multi-Foto</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={busyMedia}
                      onChange={(e) => void handleFileUpload(e)}
                      className="hidden"
                    />
                  </label>

                  <div className="flex flex-1 gap-2">
                    <input
                      type="url"
                      value={externalUrl}
                      onChange={(e) => setExternalUrl(e.target.value)}
                      placeholder="Atau tempel URL gambar https://..."
                      className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#0B0F17] border border-[#1E293B] text-xs text-[#F1F5F9] placeholder:text-[#475569]"
                    />
                    <button
                      type="button"
                      disabled={busyMedia || !externalUrl.trim()}
                      onClick={() => void handleAddUrlSlide()}
                      className="px-3 py-2 rounded-lg border border-[#1E293B] bg-[#0B0F17] hover:border-[#06B6D4] text-xs font-medium text-[#E2E8F0] whitespace-nowrap cursor-pointer disabled:opacity-40"
                    >
                      Tambah URL
                    </button>
                  </div>
                </div>

                {mediaFeedback && (
                  <p className="text-xs text-[#06B6D4] flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>{mediaFeedback}</span>
                  </p>
                )}
                {mediaError && (
                  <p className="text-xs text-[#F59E0B]">{mediaError}</p>
                )}
              </div>
            )}
          </div>

          {/* ===============================================================
              RIGHT PANE: COMPLETE BIM TECHNICAL SPECIFICATIONS
             =============================================================== */}
          <div className="lg:col-span-5 p-5 sm:p-6 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              {/* Title & Location */}
              <div className="space-y-1.5 border-b border-[#1E293B] pb-4">
                <h2
                  id="bim-detail-title"
                  className="text-xl sm:text-2xl font-bold text-[#F1F5F9] leading-snug"
                >
                  {project.title}
                </h2>
                <p className="text-xs sm:text-sm text-[#94A3B8]">
                  <span>{project.location}</span>
                  <span className="mx-1.5 text-[#475569]" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono-tech">{project.year}</span>
                </p>
              </div>

              {/* BIM Scope Summary */}
              <div className="space-y-1.5">
                <h3 className="font-mono-tech text-[11px] font-semibold text-[#06B6D4] tracking-wider uppercase">
                  Ringkasan Lingkup BIM
                </h3>
                <p className="text-sm text-[#CBD5E1] leading-relaxed">
                  {project.bimScopeSummary}
                </p>
              </div>

              {/* Key Technical Spec Matrix: Disiplin & LOD */}
              <div className="grid grid-cols-2 gap-3 bg-[#0B0F17] border border-[#1E293B] rounded-lg p-3.5">
                <div className="space-y-1">
                  <p className="font-mono-tech text-[10.5px] text-[#64748B]">
                    TINGKAT DETAIL (LOD)
                  </p>
                  <p className="font-mono-tech text-sm font-semibold text-[#F59E0B]">
                    {project.lodLevel}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="font-mono-tech text-[10.5px] text-[#64748B]">
                    KATEGORI BIM
                  </p>
                  <p className="text-xs sm:text-sm font-semibold text-[#F1F5F9]">
                    {project.category}
                  </p>
                </div>
                <div className="col-span-2 pt-2.5 border-t border-[#1E293B] space-y-1">
                  <p className="font-mono-tech text-[10.5px] text-[#64748B]">
                    DISIPLIN TERLIBAT
                  </p>
                  <p className="text-xs sm:text-sm font-medium text-[#E2E8F0]">
                    {project.disciplines.join(' · ')}
                  </p>
                </div>
              </div>

              {/* Software Stack */}
              <div className="space-y-2">
                <h3 className="font-mono-tech text-[11px] font-semibold text-[#94A3B8] tracking-wider uppercase">
                  Software Stack
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {project.softwareStack.map((sw) => (
                    <span
                      key={sw}
                      className="px-2.5 py-1 rounded bg-[#0B0F17] border border-[#1E293B] font-mono-tech text-xs text-[#CBD5E1]"
                    >
                      {sw}
                    </span>
                  ))}
                </div>
              </div>

              {/* Clash Resolution & Model Optimization (Amber Technical Frame) */}
              {project.clashResolution && (
                <div className="p-4 rounded-lg bg-[#0B0F17] border border-[#F59E0B]/35 space-y-1.5">
                  <h3 className="font-mono-tech text-[11px] font-semibold text-[#F59E0B] tracking-wider uppercase">
                    Clash Resolution &amp; Optimasi Model
                  </h3>
                  <p className="text-xs sm:text-[13.5px] text-[#E2E8F0] leading-relaxed">
                    {project.clashResolution}
                  </p>
                </div>
              )}

              {/* BIM Deliverables */}
              <div className="space-y-2">
                <h3 className="font-mono-tech text-[11px] font-semibold text-[#94A3B8] tracking-wider uppercase">
                  Deliverables Output
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {project.deliverables.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-2 text-xs text-[#CBD5E1]"
                    >
                      <Check className="w-3.5 h-3.5 text-[#06B6D4] shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Admin-Only Footer Actions */}
            {isAdmin && (
              <div className="pt-4 border-t border-[#1E293B] space-y-3">
                {!confirmDelete ? (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onEditProject(project)}
                      className="flex-1 py-2.5 px-4 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-[#0B0F17] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit Proyek</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="py-2.5 px-4 rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 hover:bg-[#F59E0B]/20 text-[#F59E0B] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                ) : (
                  <div className="p-3 rounded-lg bg-[#F59E0B]/10 border border-[#F59E0B]/45 space-y-2.5">
                    <p className="text-xs text-[#FDE68A]">
                      Hapus proyek <strong className="font-mono-tech">{project.projectCode}</strong> secara permanen dari portofolio?
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => void handleConfirmDelete()}
                        className="px-3.5 py-1.5 rounded-lg bg-[#F59E0B] text-[#0B0F17] text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        {deleting ? 'Menghapus...' : 'Ya, Hapus Permanen'}
                      </button>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => setConfirmDelete(false)}
                        className="px-3.5 py-1.5 rounded-lg border border-[#1E293B] bg-[#0B0F17] text-xs text-[#CBD5E1] cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
