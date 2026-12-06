import React, { useMemo, useState } from 'react';
import { Plus, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  BIM_CATEGORIES,
  BIM_FILTER_LOD_LEVELS,
  BIM_SOFTWARE_OPTIONS,
  type BimCategory,
  type BimLodLevel,
  type BimProject,
  type BimSoftware,
} from '../types/bimProject';
import { BimProjectCard } from './BimProjectCard';

interface BimPortfolioViewProps {
  projects: BimProject[];
  isAdmin: boolean;
  onSelectProject: (project: BimProject) => void;
  onAddProject: () => void;
  onEditProject: (project: BimProject) => void;
  onDeleteProject: (project: BimProject) => void;
}

export const BimPortfolioView: React.FC<BimPortfolioViewProps> = ({
  projects,
  isAdmin,
  onSelectProject,
  onAddProject,
  onEditProject,
  onDeleteProject,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | BimCategory>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSoftware, setSelectedSoftware] = useState<BimSoftware[]>([]);
  const [selectedLods, setSelectedLods] = useState<BimLodLevel[]>([]);

  const toggleSoftware = (sw: BimSoftware) => {
    setSelectedSoftware((prev) =>
      prev.includes(sw) ? prev.filter((item) => item !== sw) : [...prev, sw]
    );
  };

  const toggleLod = (lod: BimLodLevel) => {
    setSelectedLods((prev) =>
      prev.includes(lod) ? prev.filter((item) => item !== lod) : [...prev, lod]
    );
  };

  const hasActiveFilters =
    selectedCategory !== 'Semua' ||
    searchQuery.trim().length > 0 ||
    selectedSoftware.length > 0 ||
    selectedLods.length > 0;

  const resetFilters = () => {
    setSelectedCategory('Semua');
    setSearchQuery('');
    setSelectedSoftware([]);
    setSelectedLods([]);
  };

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((project) => {
      if (selectedCategory !== 'Semua' && project.category !== selectedCategory) {
        return false;
      }

      if (q) {
        const matchTitle = project.title.toLowerCase().includes(q);
        const matchCode = project.projectCode.toLowerCase().includes(q);
        const matchLocation = project.location.toLowerCase().includes(q);
        if (!matchTitle && !matchCode && !matchLocation) {
          return false;
        }
      }

      if (selectedSoftware.length > 0) {
        const hasAllSw = selectedSoftware.every((sw) =>
          project.softwareStack.includes(sw)
        );
        if (!hasAllSw) return false;
      }

      if (selectedLods.length > 0 && !selectedLods.includes(project.lodLevel)) {
        return false;
      }

      return true;
    });
  }, [projects, selectedCategory, searchQuery, selectedSoftware, selectedLods]);

  const shownCountStr = String(filteredProjects.length).padStart(2, '0');
  const totalCountStr = String(projects.length).padStart(2, '0');

  return (
    <div className="pt-8 sm:pt-10 pb-20 space-y-8">
      {/* Page Title & Admin Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#1E293B] pb-6">
        <div className="space-y-1.5">
          <p className="font-mono-tech text-xs text-[#06B6D4]">
            BIM Project Archive · Multi-Discipline Index
          </p>
          <h1 className="text-2xl sm:text-4xl font-bold text-[#F1F5F9]">
            Portofolio Rekayasa BIM
          </h1>
          <p className="text-sm text-[#94A3B8] max-w-2xl">
            Dokumentasi proyek koordinasi multi-disiplin, pemodelan LOD 300–400, optimasi
            MEP &amp; struktur, geometri parametrik, serta simulasi 4D/5D QTO.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={onAddProject}
            className="px-4 py-2.5 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-[#0B0F17] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Proyek BIM</span>
          </button>
        )}
      </div>

      {/* ===================================================================
          2-TIER TECHNICAL CONSOLE FILTER PANEL
         =================================================================== */}
      <section
        aria-label="Filter proyek BIM multi-kriteria"
        className="bg-[#131A26] border border-[#1E293B] rounded-xl overflow-hidden"
      >
        {/* TIER 1: Category Tabs + Real-Time Search (Title / Project Code) */}
        <div className="p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Kategori proyek BIM"
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 xl:pb-0"
          >
            {(['Semua', ...BIM_CATEGORIES] as const).map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    active
                      ? 'bg-[#06B6D4] border-[#06B6D4] text-[#0B0F17] font-semibold'
                      : 'bg-[#0B0F17] border-[#1E293B] text-[#94A3B8] hover:text-[#F1F5F9] hover:border-[#334155]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <div className="relative w-full xl:w-80 shrink-0">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul atau kode (mis. BIM-2026-01)..."
              aria-label="Cari proyek berdasarkan judul atau kode proyek"
              className="w-full pl-10 pr-9 py-2 rounded-lg bg-[#0B0F17] border border-[#1E293B] text-xs sm:text-sm text-[#F1F5F9] placeholder:text-[#64748B] focus:border-[#06B6D4]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus kata kunci pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#F1F5F9] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* TIER 2: Software & LOD Toggle Chips + Monospace Counter + Reset Filter */}
        <div className="px-4 py-3.5 border-t border-[#1E293B] bg-[#0E141F] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            {/* Software Toggle Group */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] text-[#64748B] mr-1">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#06B6D4]" />
                <span>SOFTWARE:</span>
              </span>
              {BIM_SOFTWARE_OPTIONS.map((sw) => {
                const active = selectedSoftware.includes(sw);
                return (
                  <button
                    key={sw}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleSoftware(sw)}
                    className={`px-2.5 py-1 rounded-md font-mono-tech text-[11px] transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                      active
                        ? 'bg-[#06B6D4]/15 border-[#06B6D4] text-[#06B6D4] font-medium'
                        : 'bg-[#131A26] border-[#1E293B] text-[#94A3B8] hover:text-[#F1F5F9] hover:border-[#334155]'
                    }`}
                  >
                    {sw}
                  </button>
                );
              })}
            </div>

            <span className="hidden lg:inline-block h-4 w-px bg-[#1E293B]" aria-hidden="true" />

            {/* LOD Toggle Group */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono-tech text-[11px] text-[#64748B] mr-1">
                LOD:
              </span>
              {BIM_FILTER_LOD_LEVELS.map((lod) => {
                const active = selectedLods.includes(lod);
                return (
                  <button
                    key={lod}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleLod(lod)}
                    className={`px-2.5 py-1 rounded-md font-mono-tech text-[11px] transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                      active
                        ? 'bg-[#F59E0B]/15 border-[#F59E0B] text-[#F59E0B] font-semibold'
                        : 'bg-[#131A26] border-[#1E293B] text-[#94A3B8] hover:text-[#F1F5F9] hover:border-[#334155]'
                    }`}
                  >
                    {lod}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Monospace Counter & Reset Filter */}
          <div className="flex items-center justify-between lg:justify-end gap-4 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#1E293B]">
            <span className="font-mono-tech text-xs text-[#CBD5E1] whitespace-nowrap">
              SHOWING:{' '}
              <strong className="text-[#06B6D4] font-semibold">
                {shownCountStr}
              </strong>{' '}
              / {totalCountStr} MODELS
            </span>

            <button
              type="button"
              onClick={resetFilters}
              disabled={!hasActiveFilters}
              className="px-3 py-1.5 rounded-lg border border-[#1E293B] bg-[#131A26] hover:border-[#06B6D4]/60 text-xs font-medium text-[#CBD5E1] hover:text-[#06B6D4] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filter</span>
            </button>
          </div>
        </div>
      </section>

      {/* ===================================================================
          FILTERED PROJECT GRID
         =================================================================== */}
      {filteredProjects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredProjects.map((project) => (
            <BimProjectCard
              key={project.id}
              project={project}
              isAdmin={isAdmin}
              onSelect={onSelectProject}
              onEdit={onEditProject}
              onDelete={onDeleteProject}
            />
          ))}
        </div>
      ) : (
        <div className="drafting-card rounded-xl p-12 text-center space-y-4">
          <p className="font-mono-tech text-xs text-[#F59E0B]">
            SHOWING: 00 / {totalCountStr} MODELS
          </p>
          <p className="text-base font-semibold text-[#F1F5F9]">
            Tidak ada proyek BIM yang sesuai dengan kombinasi filter saat ini.
          </p>
          <p className="text-xs text-[#94A3B8] max-w-md mx-auto">
            Coba kurangi pilihan software stack, ubah tingkat LOD, atau bersihkan kata
            kunci pencarian.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-[#0B0F17] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Semua Filter</span>
          </button>
        </div>
      )}
    </div>
  );
};
