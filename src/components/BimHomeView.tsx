import React, { useState } from 'react';
import {
  ArrowRight,
  Boxes,
  Calculator,
  ChevronRight,
  GitMerge,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import { BIM_HERO_VISUAL_URL } from '../data/bimProjectsSeed';
import type { BimProject } from '../types/bimProject';
import { BimProjectCard } from './BimProjectCard';

interface BimHomeViewProps {
  featuredProjects: BimProject[];
  totalProjectCount: number;
  isAdmin: boolean;
  onNavigatePortfolio: () => void;
  onSelectProject: (project: BimProject) => void;
  onEditProject: (project: BimProject) => void;
  onDeleteProject: (project: BimProject) => void;
}

const CORE_CAPABILITIES = [
  {
    index: '01',
    title: 'BIM Authoring & Modeling (LOD 300–400)',
    marker: 'LOD 300–400',
    description:
      'Pemodelan informasi bangunan presisi tinggi lintas disiplin Arsitektur, Struktur, dan MEP menggunakan Autodesk Revit hingga level siap konstruksi, detail penulangan, serta sambungan fabrikasi.',
    focus: 'Parametric Families · Construction-Ready Geometry · Rebar & Steel',
    icon: Boxes,
  },
  {
    index: '02',
    title: 'Clash Detection & Coordination (Navisworks & ACC)',
    marker: 'Zero Hard-Clash',
    description:
      'Federasi model multi-disiplin, penyusunan matriks pengujian interferensi hard & clearance clash di Navisworks Manage, serta manajemen pelacakan isu BCF terpusat melalui Autodesk Construction Cloud.',
    focus: 'Federated Coordination · Clash Matrix · BCF Issue Resolution',
    icon: GitMerge,
  },
  {
    index: '03',
    title: '4D/5D Simulation & Automated QTO',
    marker: '4D / 5D BIM',
    description:
      'Integrasi jadwal proyek konstruksi dengan elemen model 3D untuk validasi sekuens kerja lapangan, serta ekstraksi kuantitas material BOQ/QTO otomatis berbasis skrip Dynamo dan parameter WBS.',
    focus: '4D Timeliner Phasing · Automated BOQ · Dynamo Extraction',
    icon: Calculator,
  },
  {
    index: '04',
    title: 'Standar & Manajemen Informasi ISO 19650',
    marker: 'ISO 19650',
    description:
      'Implementasi BIM Execution Plan (BEP), struktur folder dan siklus status Common Data Environment (CDE), konvensi penamaan standar, serta audit kepatuhan pertukaran data OpenBIM IFC.',
    focus: 'BEP Governance · CDE Workflows · OpenBIM IFC 4.0',
    icon: ShieldCheck,
  },
];

const WORKFLOW_STAGES = [
  {
    step: '01',
    title: 'BEP & CDE Setup',
    detail: 'Penyelarasan koordinat bersama, template standar, dan protokol ISO 19650.',
  },
  {
    step: '02',
    title: 'Multi-Discipline Authoring',
    detail: 'Pemodelan terstruktur ARS, STR, MEP & Civil sesuai target LOD 300–400.',
  },
  {
    step: '03',
    title: 'Federation & Clash Audit',
    detail: 'Deteksi interferensi Navisworks, resolusi elevasi, dan pelacakan isu ACC.',
  },
  {
    step: '04',
    title: 'QTO, Shop Drawings & IFC',
    detail: 'Ekstraksi kuantitas 5D otomatis, gambar kerja fabrikasi, dan serah terima IFC.',
  },
];

const SOFTWARE_STACK_ITEMS = [
  {
    name: 'Autodesk Revit',
    abbr: 'RVT',
    role: 'BIM Authoring & LOD 400',
  },
  {
    name: 'Navisworks Manage',
    abbr: 'NWD',
    role: 'Clash Detection & 4D',
  },
  {
    name: 'Dynamo',
    abbr: 'DYN',
    role: 'Automation & QTO Script',
  },
  {
    name: 'Rhino / Grasshopper',
    abbr: 'GHX',
    role: 'Parametric Geometry',
  },
  {
    name: 'ACC / BIM 360',
    abbr: 'CDE',
    role: 'Cloud Coordination',
  },
  {
    name: 'AutoCAD',
    abbr: 'DWG',
    role: '2D Detailing & Shop Dwg',
  },
];

export const BimHomeView: React.FC<BimHomeViewProps> = ({
  featuredProjects,
  totalProjectCount,
  isAdmin,
  onNavigatePortfolio,
  onSelectProject,
  onEditProject,
  onDeleteProject,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const displayedFeatured = featuredProjects.slice(0, 4);

  return (
    <div className="space-y-20 sm:space-y-24 pb-20">
      {/* ===================================================================
          HERO SECTION — SPLIT ARCHITECTURAL BLUEPRINT VIEWPORT
         =================================================================== */}
      <section className="pt-8 sm:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Column: Identity & Value Proposition */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-8 py-1">
            <div className="space-y-5">
              <div className="font-mono-tech text-xs sm:text-[13px] text-[#06B6D4] tracking-wide">
                LOKA CHANDRA VIBHISANA · BIM Engineer &amp; Digital Construction
              </div>

              <h1
                className="font-bold text-[#F1F5F9] leading-[1.12]"
                style={{ fontSize: 'clamp(2.15rem, 3.7vw, 3.35rem)' }}
              >
                Rekayasa Digital Konstruksi &amp; Koordinasi BIM Presisi Tinggi.
              </h1>

              <p className="text-[15px] sm:text-base text-[#94A3B8] max-w-xl leading-relaxed">
                Menghubungkan desain arsitektur, rekayasa struktur, dan sistem MEP melalui
                pemodelan terintegrasi LOD 300–400, resolusi clash pra-konstruksi, simulasi
                4D/5D QTO, serta manajemen informasi berbasis ISO 19650 untuk meminimalkan
                risiko rework di lapangan.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onNavigatePortfolio}
                className="px-6 py-3 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-[#0B0F17] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Eksplorasi Portofolio BIM</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <a
                href="#capabilities"
                className="px-5 py-3 rounded-lg border border-[#1E293B] bg-[#131A26] hover:border-[#06B6D4]/60 text-[#E2E8F0] hover:text-[#06B6D4] text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Kapabilitas Inti</span>
                <ChevronRight className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Right Column: Technical Blueprint 3D BIM Visual */}
          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[290px] sm:min-h-[360px] rounded-xl overflow-hidden bg-[#131A26] border border-[#1E293B] drafting-corners">
              {!heroImgFailed ? (
                <img
                  src={BIM_HERO_VISUAL_URL}
                  alt="Isometric 3D BIM federated structural and MEP blueprint cutaway model"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-blueprint-dense flex flex-col items-center justify-center gap-3 p-8">
                  <Layers className="w-8 h-8 text-[#06B6D4]" />
                  <p className="font-mono-tech text-xs text-[#94A3B8]">
                    FEDERATED 3D BIM VIEWPORT · LOD 300–400
                  </p>
                </div>
              )}

              {/* Measured Bottom Gradient Scrim */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0B0F17] via-[#0B0F17]/75 to-transparent"
              />

              {/* Technical Drafting Readout Bar */}
              <div className="absolute inset-x-0 bottom-0 px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#1E293B]/80 bg-[#0B0F17]/70 backdrop-blur-xs">
                <div className="font-mono-tech text-[11px] text-[#CBD5E1]">
                  FEDERATED MODEL · ARS / STR / MEP
                </div>
                <div className="flex items-center gap-3 font-mono-tech text-[11px]">
                  <span className="text-[#F59E0B] font-semibold">LOD 400 READY</span>
                  <span className="text-[#475569]" aria-hidden="true">
                    |
                  </span>
                  <span className="text-[#06B6D4]">ISO 19650 CDE</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Quantitative Specification Strip */}
        <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 bg-[#131A26] border border-[#1E293B] rounded-xl divide-y lg:divide-y-0 sm:divide-x divide-[#1E293B]">
          <div className="p-5 space-y-1">
            <p className="font-mono-tech text-lg sm:text-xl font-semibold text-[#F59E0B]">
              LOD 300–400
            </p>
            <p className="text-xs text-[#94A3B8]">
              Authoring konstruksi &amp; fabrikasi
            </p>
          </div>
          <div className="p-5 space-y-1">
            <p className="font-mono-tech text-lg sm:text-xl font-semibold text-[#06B6D4]">
              ISO 19650
            </p>
            <p className="text-xs text-[#94A3B8]">
              Standar CDE, BEP &amp; OpenBIM IFC
            </p>
          </div>
          <div className="p-5 space-y-1">
            <p className="font-mono-tech text-lg sm:text-xl font-semibold text-[#F1F5F9]">
              4 Disiplin
            </p>
            <p className="text-xs text-[#94A3B8]">
              Architecture · Structure · MEP · Civil
            </p>
          </div>
          <div className="p-5 space-y-1">
            <p className="font-mono-tech text-lg sm:text-xl font-semibold text-[#F1F5F9]">
              {String(totalProjectCount).padStart(2, '0')} Models
            </p>
            <p className="text-xs text-[#94A3B8]">
              Arsip proyek BIM terverifikasi
            </p>
          </div>
        </div>
      </section>

      {/* ===================================================================
          BIM CORE CAPABILITIES — 4 ARCHITECTURAL DRAFTING BLOCKS
         =================================================================== */}
      <section id="capabilities" className="space-y-8 scroll-mt-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#1E293B] pb-5">
          <div className="space-y-1.5">
            <p className="font-mono-tech text-xs text-[#06B6D4]">
              Core Engineering Scope
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#F1F5F9]">
              Kapabilitas Inti BIM Engineering
            </h2>
          </div>
          <p className="text-sm text-[#94A3B8] max-w-md">
            Pendekatan rekayasa terukur dari pemodelan parametrik hingga koordinasi lapangan
            bebas benturan dan ekstraksi volume terotomasi.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {CORE_CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <div
                key={cap.index}
                className="drafting-card rounded-xl p-6 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-lg bg-[#0B0F17] border border-[#1E293B] text-[#06B6D4] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="font-mono-tech text-xs text-[#64748B]">
                        {cap.index}.
                      </span>
                    </div>
                    <span className="font-mono-tech text-[11px] font-medium text-[#F59E0B]">
                      {cap.marker}
                    </span>
                  </div>

                  <h3 className="text-lg font-semibold text-[#F1F5F9] leading-snug">
                    {cap.title}
                  </h3>

                  <p className="text-sm text-[#94A3B8] leading-relaxed">
                    {cap.description}
                  </p>
                </div>

                <div className="pt-3.5 border-t border-[#1E293B] font-mono-tech text-[11px] text-[#64748B]">
                  {cap.focus}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ===================================================================
          BIM WORKFLOW & SOFTWARE STACK
         =================================================================== */}
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#1E293B] pb-5">
          <div className="space-y-1.5">
            <p className="font-mono-tech text-xs text-[#06B6D4]">
              Methodology &amp; Tooling
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#F1F5F9]">
              Alur Kerja BIM &amp; Software Stack
            </h2>
          </div>
          <p className="text-sm text-[#94A3B8] max-w-md">
            Pipeline koordinasi terstruktur yang menghubungkan perangkat authoring,
            automasi skrip, hingga platform Common Data Environment.
          </p>
        </div>

        {/* 4-Stage Engineering Workflow Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-[#131A26] border border-[#1E293B] rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[#1E293B]">
          {WORKFLOW_STAGES.map((stage) => (
            <div key={stage.step} className="p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-xs font-semibold text-[#06B6D4]">
                  STAGE {stage.step}
                </span>
              </div>
              <h3 className="text-[15px] font-semibold text-[#F1F5F9]">
                {stage.title}
              </h3>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                {stage.detail}
              </p>
            </div>
          ))}
        </div>

        {/* Software Stack Technical Grid (6 Tools) */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {SOFTWARE_STACK_ITEMS.map((tool) => (
            <div
              key={tool.name}
              className="drafting-card rounded-xl p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tech text-xs font-semibold px-2 py-1 rounded bg-[#0B0F17] border border-[#1E293B] text-[#06B6D4]">
                  {tool.abbr}
                </span>
                <svg
                  viewBox="0 0 20 20"
                  className="w-4 h-4 text-[#334155]"
                  aria-hidden="true"
                >
                  <rect
                    x="3"
                    y="3"
                    width="14"
                    height="14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.2"
                  />
                  <line
                    x1="3"
                    y1="10"
                    x2="17"
                    y2="10"
                    stroke="currentColor"
                    strokeWidth="1"
                  />
                  <line
                    x1="10"
                    y1="3"
                    x2="10"
                    y2="17"
                    stroke="currentColor"
                    strokeWidth="1"
                  />
                </svg>
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-[#F1F5F9] leading-snug">
                  {tool.name}
                </p>
                <p className="font-mono-tech text-[11px] text-[#94A3B8]">
                  {tool.role}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ===================================================================
          SELECTED BIM WORKS (featuredOnHome = true, max 4)
         =================================================================== */}
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#1E293B] pb-5">
          <div className="space-y-1.5">
            <p className="font-mono-tech text-xs text-[#F59E0B]">
              Selected BIM Works
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#F1F5F9]">
              Proyek Unggulan Rekayasa BIM
            </h2>
          </div>

          <button
            type="button"
            onClick={onNavigatePortfolio}
            className="px-4 py-2.5 rounded-lg border border-[#1E293B] bg-[#131A26] hover:border-[#06B6D4] text-[#F1F5F9] hover:text-[#06B6D4] text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <span>Lihat Semua Portofolio</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {displayedFeatured.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {displayedFeatured.map((project) => (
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
          <div className="drafting-card rounded-xl p-10 text-center space-y-3">
            <p className="text-sm text-[#94A3B8]">
              Belum ada proyek BIM yang ditandai sebagai unggulan di Beranda.
            </p>
            <button
              type="button"
              onClick={onNavigatePortfolio}
              className="px-4 py-2 rounded-lg bg-[#06B6D4] text-[#0B0F17] text-xs font-semibold cursor-pointer"
            >
              Buka Semua Portofolio
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
