import React, { useEffect, useState } from 'react';
import {
  Check,
  Loader2,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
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
import {
  compressBimSlideImage,
  MAX_MEDIA_SLIDES,
  normalizeProjectCode,
  promoteSlideAsCover,
} from '../utils/bimProjectStore';

interface BimProjectFormModalProps {
  open: boolean;
  editingProject: BimProject | null;
  suggestedNextCode: string;
  onClose: () => void;
  onSubmitProject: (project: BimProject) => Promise<void>;
}

export const BimProjectFormModal: React.FC<BimProjectFormModalProps> = ({
  open,
  editingProject,
  suggestedNextCode,
  onClose,
  onSubmitProject,
}) => {
  const [projectCode, setProjectCode] = useState(suggestedNextCode);
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [category, setCategory] = useState<BimCategory>('BIM Coordination');
  const [lodLevel, setLodLevel] = useState<BimLodLevel>('LOD 350');
  const [disciplines, setDisciplines] = useState<BimDiscipline[]>([
    'Architecture',
    'Structure',
    'MEP',
  ]);
  const [softwareStack, setSoftwareStack] = useState<BimSoftware[]>([
    'Revit',
    'Navisworks',
  ]);
  const [bimScopeSummary, setBimScopeSummary] = useState('');
  const [clashResolution, setClashResolution] = useState('');
  const [deliverables, setDeliverables] = useState<BimDeliverable[]>([
    'Federated 3D Model',
    'Clash Detection Report',
  ]);
  const [featuredOnHome, setFeaturedOnHome] = useState(true);
  const [mediaSlides, setMediaSlides] = useState<BimMediaSlide[]>([]);

  // Media upload controls
  const [newViewportLabel, setNewViewportLabel] =
    useState<BimViewportLabel>('3D Model View');
  const [newSlideUrl, setNewSlideUrl] = useState('');
  const [compressing, setCompressing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    if (editingProject) {
      setProjectCode(editingProject.projectCode);
      setTitle(editingProject.title);
      setLocation(editingProject.location);
      setYear(editingProject.year);
      setCategory(editingProject.category);
      setLodLevel(editingProject.lodLevel);
      setDisciplines(editingProject.disciplines);
      setSoftwareStack(editingProject.softwareStack);
      setBimScopeSummary(editingProject.bimScopeSummary);
      setClashResolution(editingProject.clashResolution);
      setDeliverables(editingProject.deliverables);
      setFeaturedOnHome(editingProject.featuredOnHome);
      setMediaSlides(editingProject.mediaSlides);
    } else {
      setProjectCode(suggestedNextCode);
      setTitle('');
      setLocation('');
      setYear(String(new Date().getFullYear()));
      setCategory('BIM Coordination');
      setLodLevel('LOD 350');
      setDisciplines(['Architecture', 'Structure', 'MEP']);
      setSoftwareStack(['Revit', 'Navisworks']);
      setBimScopeSummary('');
      setClashResolution('');
      setDeliverables(['Federated 3D Model', 'Clash Detection Report']);
      setFeaturedOnHome(false);
      setMediaSlides([]);
    }
    setNewSlideUrl('');
  }, [open, editingProject, suggestedNextCode]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, saving, onClose]);

  if (!open) return null;

  const toggleItem = <T extends string>(
    list: T[],
    setter: React.Dispatch<React.SetStateAction<T[]>>,
    value: T
  ) => {
    setter((prev) => {
      if (prev.includes(value)) {
        return prev.length > 1 ? prev.filter((i) => i !== value) : prev;
      }
      return [...prev, value];
    });
  };

  const handleMultiFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    if (mediaSlides.length >= MAX_MEDIA_SLIDES) {
      setErrorMsg(`Maksimal ${MAX_MEDIA_SLIDES} foto viewport per proyek.`);
      return;
    }

    setCompressing(true);
    setErrorMsg('');
    try {
      const slotsLeft = MAX_MEDIA_SLIDES - mediaSlides.length;
      const chosen = Array.from(files).slice(0, slotsLeft);
      const uploaded: BimMediaSlide[] = [];
      for (let i = 0; i < chosen.length; i++) {
        const dataUrl = await compressBimSlideImage(chosen[i]);
        uploaded.push({
          id: `slide-${Date.now()}-${i}`,
          url: dataUrl,
          viewportLabel: newViewportLabel,
          caption: '',
        });
      }
      setMediaSlides((prev) => [...prev, ...uploaded]);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal mengompresi gambar.'
      );
    } finally {
      setCompressing(false);
      e.target.value = '';
    }
  };

  const handleAddExternalSlide = () => {
    const clean = newSlideUrl.trim();
    if (!clean.startsWith('https://')) {
      setErrorMsg('URL gambar harus diawali https://.');
      return;
    }
    if (mediaSlides.length >= MAX_MEDIA_SLIDES) {
      setErrorMsg(`Maksimal ${MAX_MEDIA_SLIDES} slide per proyek.`);
      return;
    }
    setErrorMsg('');
    setMediaSlides((prev) => [
      ...prev,
      {
        id: `slide-url-${Date.now()}`,
        url: clean,
        viewportLabel: newViewportLabel,
        caption: '',
      },
    ]);
    setNewSlideUrl('');
  };

  const handlePromoteCover = (slideId: string) => {
    const { mediaSlides: reordered } = promoteSlideAsCover(mediaSlides, slideId);
    setMediaSlides(reordered);
  };

  const handleUpdateSlideField = (
    slideId: string,
    field: 'viewportLabel' | 'caption',
    value: string
  ) => {
    setMediaSlides((prev) =>
      prev.map((s) =>
        s.id === slideId
          ? {
              ...s,
              [field]: value,
            }
          : s
      )
    );
  };

  const handleDeleteSlide = (slideId: string) => {
    setMediaSlides((prev) => prev.filter((s) => s.id !== slideId));
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!title.trim()) {
      setErrorMsg('Nama proyek wajib diisi.');
      return;
    }
    if (!location.trim()) {
      setErrorMsg('Lokasi / tipe bangunan wajib diisi.');
      return;
    }
    if (!bimScopeSummary.trim()) {
      setErrorMsg('Ringkasan peran/lingkup BIM wajib diisi.');
      return;
    }

    const syncedCover =
      mediaSlides[0]?.url || editingProject?.coverImageUrl || '';

    const payload: BimProject = {
      id: editingProject ? editingProject.id : Date.now(),
      projectCode: normalizeProjectCode(projectCode),
      title: title.trim(),
      location: location.trim(),
      year: year.trim() || String(new Date().getFullYear()),
      category,
      lodLevel,
      disciplines,
      softwareStack,
      bimScopeSummary: bimScopeSummary.trim(),
      clashResolution: clashResolution.trim(),
      deliverables,
      featuredOnHome,
      coverImageUrl: syncedCover,
      mediaSlides,
      isBuiltInSeed: editingProject?.isBuiltInSeed ?? false,
      updatedAtMs: Date.now(),
    };

    setSaving(true);
    try {
      await onSubmitProject(payload);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan proyek BIM ke Firebase Firestore.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06090F]/88 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bim-form-title"
      onClick={() => !saving && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl bg-[#131A26] border border-[#1E293B] rounded-xl overflow-hidden shadow-2xl my-auto max-h-[92vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#1E293B] bg-[#0E141F] flex items-center justify-between gap-4 shrink-0">
          <div className="space-y-0.5">
            <p className="font-mono-tech text-xs text-[#06B6D4]">
              Admin BIM Database · Firestore Sync
            </p>
            <h2
              id="bim-form-title"
              className="text-lg sm:text-xl font-bold text-[#F1F5F9]"
            >
              {editingProject ? 'Edit Proyek BIM' : 'Tambah Proyek BIM Baru'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Tutup formulir proyek"
            className="w-9 h-9 rounded-lg border border-[#1E293B] bg-[#131A26] text-[#94A3B8] hover:text-[#F1F5F9] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Form */}
        <form
          onSubmit={handleFormSubmit}
          className="p-6 overflow-y-auto flex-1 space-y-6"
        >
          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-[#F59E0B]/10 border border-[#F59E0B]/45 text-xs text-[#FDE68A]"
            >
              {errorMsg}
            </div>
          )}

          {/* Row 1: Project Code, Title, Year */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <label className="sm:col-span-3 space-y-1.5 text-xs block">
              <span className="text-[#CBD5E1] font-medium">Kode Proyek</span>
              <input
                type="text"
                required
                value={projectCode}
                onChange={(e) => setProjectCode(e.target.value.toUpperCase())}
                placeholder="BIM-2026-01"
                className="w-full px-3 py-2.5 rounded-lg bg-[#0B0F17] border border-[#1E293B] font-mono-tech text-sm text-[#06B6D4] placeholder:text-[#475569] focus:border-[#06B6D4]"
              />
            </label>

            <label className="sm:col-span-7 space-y-1.5 text-xs block">
              <span className="text-[#CBD5E1] font-medium">Nama Proyek</span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: RSUD Rujukan Regional — BIM Coordination"
                className="w-full px-3 py-2.5 rounded-lg bg-[#0B0F17] border border-[#1E293B] text-sm text-[#F1F5F9] placeholder:text-[#475569] focus:border-[#06B6D4]"
              />
            </label>

            <label className="sm:col-span-2 space-y-1.5 text-xs block">
              <span className="text-[#CBD5E1] font-medium">Tahun</span>
              <input
                type="text"
                required
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="2026"
                className="w-full px-3 py-2.5 rounded-lg bg-[#0B0F17] border border-[#1E293B] font-mono-tech text-sm text-[#F1F5F9] focus:border-[#06B6D4]"
              />
            </label>
          </div>

          {/* Row 2: Location, Category, LOD Level */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <label className="sm:col-span-5 space-y-1.5 text-xs block">
              <span className="text-[#CBD5E1] font-medium">
                Lokasi / Tipe Bangunan
              </span>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Semarang · Gedung Rumah Sakit 9 Lantai"
                className="w-full px-3 py-2.5 rounded-lg bg-[#0B0F17] border border-[#1E293B] text-sm text-[#F1F5F9] placeholder:text-[#475569] focus:border-[#06B6D4]"
              />
            </label>

            <label className="sm:col-span-4 space-y-1.5 text-xs block">
              <span className="text-[#CBD5E1] font-medium">Kategori BIM</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as BimCategory)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#0B0F17] border border-[#1E293B] text-sm text-[#F1F5F9] focus:border-[#06B6D4]"
              >
                {BIM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>

            <label className="sm:col-span-3 space-y-1.5 text-xs block">
              <span className="text-[#CBD5E1] font-medium">Tingkat LOD</span>
              <select
                value={lodLevel}
                onChange={(e) => setLodLevel(e.target.value as BimLodLevel)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#0B0F17] border border-[#1E293B] font-mono-tech text-sm text-[#F59E0B] focus:border-[#06B6D4]"
              >
                {BIM_LOD_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Row 3: Multi-Select Disciplines */}
          <div className="space-y-2">
            <span className="text-xs text-[#CBD5E1] font-medium block">
              Disiplin Terlibat (Multi-pilih)
            </span>
            <div className="flex flex-wrap gap-2">
              {BIM_DISCIPLINES.map((disc) => {
                const active = disciplines.includes(disc);
                return (
                  <button
                    key={disc}
                    type="button"
                    onClick={() => toggleItem(disciplines, setDisciplines, disc)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#06B6D4]/15 border-[#06B6D4] text-[#06B6D4]'
                        : 'bg-[#0B0F17] border-[#1E293B] text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5" />}
                    <span>{disc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 4: Multi-Select Software Stack */}
          <div className="space-y-2">
            <span className="text-xs text-[#CBD5E1] font-medium block">
              Software Stack (Multi-pilih)
            </span>
            <div className="flex flex-wrap gap-2">
              {BIM_SOFTWARE_OPTIONS.map((sw) => {
                const active = softwareStack.includes(sw);
                return (
                  <button
                    key={sw}
                    type="button"
                    onClick={() => toggleItem(softwareStack, setSoftwareStack, sw)}
                    className={`px-3 py-1.5 rounded-lg font-mono-tech text-xs border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#06B6D4]/15 border-[#06B6D4] text-[#06B6D4]'
                        : 'bg-[#0B0F17] border-[#1E293B] text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5" />}
                    <span>{sw}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 5: Scope Summary & Clash Resolution */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-xs block">
              <span className="text-[#CBD5E1] font-medium">
                Ringkasan Peran / Lingkup BIM
              </span>
              <textarea
                required
                rows={4}
                value={bimScopeSummary}
                onChange={(e) => setBimScopeSummary(e.target.value)}
                placeholder="Jelaskan tanggung jawab pemodelan, standar ISO 19650, dan cakupan koordinasi..."
                className="w-full px-3 py-2.5 rounded-lg bg-[#0B0F17] border border-[#1E293B] text-sm text-[#F1F5F9] placeholder:text-[#475569] focus:border-[#06B6D4] resize-y"
              />
            </label>

            <label className="space-y-1.5 text-xs block">
              <span className="text-[#F59E0B] font-medium">
                Penyelesaian Clash &amp; Optimasi Model
              </span>
              <textarea
                rows={4}
                value={clashResolution}
                onChange={(e) => setClashResolution(e.target.value)}
                placeholder="Uraikan jumlah hard/soft clash yang diselesaikan, strategi re-routing MEP, atau optimasi kuantitas..."
                className="w-full px-3 py-2.5 rounded-lg bg-[#0B0F17] border border-[#1E293B] text-sm text-[#F1F5F9] placeholder:text-[#475569] focus:border-[#F59E0B] resize-y"
              />
            </label>
          </div>

          {/* Row 6: Deliverables Multi-select */}
          <div className="space-y-2">
            <span className="text-xs text-[#CBD5E1] font-medium block">
              Output / Deliverables BIM (Multi-pilih)
            </span>
            <div className="flex flex-wrap gap-2">
              {BIM_DELIVERABLES.map((deliv) => {
                const active = deliverables.includes(deliv);
                return (
                  <button
                    key={deliv}
                    type="button"
                    onClick={() => toggleItem(deliverables, setDeliverables, deliv)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#06B6D4]/15 border-[#06B6D4] text-[#06B6D4]'
                        : 'bg-[#0B0F17] border-[#1E293B] text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5" />}
                    <span>{deliv}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 7: Featured on Home Toggle Switch */}
          <div className="flex items-center justify-between gap-4 p-4 rounded-lg bg-[#0B0F17] border border-[#1E293B]">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-[#F1F5F9]">
                Tampilkan di Halaman Beranda (Selected BIM Works)
              </p>
              <p className="text-xs text-[#94A3B8]">
                Aktifkan untuk menampilkan proyek ini pada bagian proyek unggulan Beranda.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={featuredOnHome}
              onClick={() => setFeaturedOnHome((prev) => !prev)}
              className={`relative w-12 h-6 rounded-full transition-colors cursor-pointer shrink-0 ${
                featuredOnHome ? 'bg-[#06B6D4]' : 'bg-[#1E293B]'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-[#0B0F17] transition-transform ${
                  featuredOnHome ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Row 8: Multi-Upload Media Slides with Viewport Labels & "Jadikan Sampul" */}
          <div className="space-y-3.5 p-4 rounded-lg bg-[#0B0F17] border border-[#1E293B]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#F1F5F9]">
                  Galeri Viewport &amp; Sampul Proyek ({mediaSlides.length}/{MAX_MEDIA_SLIDES})
                </h3>
                <p className="text-xs text-[#94A3B8]">
                  Slide pertama otomatis menjadi thumbnail sampul kartu portofolio. Gunakan
                  tombol &quot;Jadikan Sampul&quot; untuk menyinkronkan sampul.
                </p>
              </div>
              {compressing && (
                <span className="inline-flex items-center gap-1.5 text-xs text-[#06B6D4]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Mengompresi...</span>
                </span>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <select
                value={newViewportLabel}
                onChange={(e) =>
                  setNewViewportLabel(e.target.value as BimViewportLabel)
                }
                aria-label="Label viewport unggahan baru"
                className="px-3 py-2 rounded-lg bg-[#131A26] border border-[#1E293B] text-xs text-[#F1F5F9]"
              >
                {BIM_VIEWPORT_LABELS.map((lbl) => (
                  <option key={lbl} value={lbl}>
                    {lbl}
                  </option>
                ))}
              </select>

              <label className="px-4 py-2 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-[#0B0F17] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0 transition-colors">
                <Upload className="w-3.5 h-3.5" />
                <span>Unggah Multi-Foto</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={compressing}
                  onChange={(e) => void handleMultiFileUpload(e)}
                  className="hidden"
                />
              </label>

              <div className="flex flex-1 gap-2">
                <input
                  type="url"
                  value={newSlideUrl}
                  onChange={(e) => setNewSlideUrl(e.target.value)}
                  placeholder="Atau URL gambar https://..."
                  className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#131A26] border border-[#1E293B] text-xs text-[#F1F5F9] placeholder:text-[#475569]"
                />
                <button
                  type="button"
                  onClick={handleAddExternalSlide}
                  disabled={!newSlideUrl.trim()}
                  className="px-3 py-2 rounded-lg border border-[#1E293B] bg-[#131A26] hover:border-[#06B6D4] text-xs font-medium text-[#E2E8F0] whitespace-nowrap cursor-pointer disabled:opacity-40"
                >
                  Tambah
                </button>
              </div>
            </div>

            {mediaSlides.length > 0 && (
              <div className="space-y-2.5 pt-1">
                {mediaSlides.map((slide, idx) => (
                  <div
                    key={slide.id}
                    className={`p-3 rounded-lg bg-[#131A26] border flex flex-col sm:flex-row gap-3 items-start sm:items-center ${
                      idx === 0 ? 'border-[#F59E0B]/50' : 'border-[#1E293B]'
                    }`}
                  >
                    <div className="relative w-full sm:w-28 aspect-[16/10] rounded overflow-hidden bg-[#0B0F17] border border-[#1E293B] shrink-0">
                      <img
                        src={slide.url}
                        alt={slide.viewportLabel}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      {idx === 0 && (
                        <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-[#0B0F17]/90 font-mono-tech text-[9px] font-semibold text-[#F59E0B]">
                          SAMPUL
                        </span>
                      )}
                    </div>

                    <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <select
                        value={slide.viewportLabel}
                        onChange={(e) =>
                          handleUpdateSlideField(
                            slide.id,
                            'viewportLabel',
                            e.target.value
                          )
                        }
                        className="sm:col-span-4 px-2.5 py-1.5 rounded bg-[#0B0F17] border border-[#1E293B] font-mono-tech text-xs text-[#06B6D4]"
                      >
                        {BIM_VIEWPORT_LABELS.map((lbl) => (
                          <option key={lbl} value={lbl}>
                            {lbl}
                          </option>
                        ))}
                      </select>

                      <input
                        type="text"
                        value={slide.caption}
                        onChange={(e) =>
                          handleUpdateSlideField(slide.id, 'caption', e.target.value)
                        }
                        placeholder="Deskripsi teknis viewport..."
                        className="sm:col-span-8 px-2.5 py-1.5 rounded bg-[#0B0F17] border border-[#1E293B] text-xs text-[#F1F5F9] placeholder:text-[#475569]"
                      />
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      {idx > 0 ? (
                        <button
                          type="button"
                          onClick={() => handlePromoteCover(slide.id)}
                          className="px-2.5 py-1.5 rounded bg-[#F59E0B]/15 hover:bg-[#F59E0B]/25 border border-[#F59E0B]/50 text-[#F59E0B] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <Star className="w-3 h-3" />
                          <span>Jadikan Sampul</span>
                        </button>
                      ) : (
                        <span className="font-mono-tech text-[10.5px] text-[#F59E0B] px-2">
                          Slide #1
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteSlide(slide.id)}
                        aria-label="Hapus slide foto"
                        className="p-1.5 rounded border border-[#1E293B] text-[#94A3B8] hover:text-[#F59E0B] hover:border-[#F59E0B]/50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Submit Footer */}
          <div className="pt-4 border-t border-[#1E293B] flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2.5 rounded-lg border border-[#1E293B] bg-[#0B0F17] text-sm font-medium text-[#CBD5E1] hover:text-[#F1F5F9] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving || compressing}
              className="px-6 py-2.5 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-[#0B0F17] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {saving
                  ? 'Menyimpan ke Firestore...'
                  : editingProject
                  ? 'Simpan Perubahan Proyek'
                  : 'Publikasikan Proyek BIM'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
