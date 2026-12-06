import React, { useState } from 'react';
import { ArrowUpRight, Layers, Pencil, Trash2 } from 'lucide-react';
import type { BimProject } from '../types/bimProject';

interface BimProjectCardProps {
  project: BimProject;
  isAdmin: boolean;
  onSelect: (project: BimProject) => void;
  onEdit?: (project: BimProject) => void;
  onDelete?: (project: BimProject) => void;
}

export const BimProjectCard: React.FC<BimProjectCardProps> = ({
  project,
  isAdmin,
  onSelect,
  onEdit,
  onDelete,
}) => {
  const primaryImage = project.coverImageUrl || project.mediaSlides[0]?.url || '';
  const [imgFailed, setImgFailed] = useState(false);

  const isHighLod = project.lodLevel === 'LOD 400' || project.lodLevel === 'LOD 500';

  return (
    <article
      onClick={() => onSelect(project)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(project);
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`Buka detail proyek ${project.projectCode} ${project.title}`}
      className="drafting-card drafting-card-interactive group rounded-xl overflow-hidden flex flex-col cursor-pointer text-left"
    >
      {/* 16:10 Viewport Thumbnail Frame */}
      <div className="relative aspect-[16/10] w-full bg-[#0E141F] border-b border-[#1E293B] overflow-hidden">
        {primaryImage && !imgFailed ? (
          <img
            src={primaryImage}
            alt={`${project.projectCode} — ${project.title}`}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full bg-blueprint-dense flex flex-col items-center justify-center gap-2 p-6 text-center">
            <Layers className="w-6 h-6 text-[#06B6D4]/70" />
            <span className="font-mono-tech text-xs text-[#94A3B8]">
              {project.projectCode}
            </span>
          </div>
        )}

        {/* Measured bottom scrim for crisp image-to-card transition */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0B0F17]/90 via-[#0B0F17]/35 to-transparent"
        />

        {/* Viewport slide count & featured indicator (quiet monospace overlay) */}
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-[11px] font-mono-tech">
          <span className="text-[#E2E8F0] truncate">
            {project.mediaSlides[0]?.viewportLabel || '3D Model View'}
          </span>
          <span className="text-[#94A3B8] shrink-0">
            {String(Math.max(1, project.mediaSlides.length)).padStart(2, '0')} VIEWS
          </span>
        </div>

        {/* Admin-Only Quick Actions */}
        {isAdmin && (
          <div
            className="absolute top-2.5 right-2.5 flex items-center gap-1.5 z-10"
            onClick={(e) => e.stopPropagation()}
          >
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(project)}
                title="Edit Proyek BIM"
                aria-label={`Edit proyek ${project.title}`}
                className="w-8 h-8 rounded-lg bg-[#0B0F17]/90 border border-[#1E293B] hover:border-[#06B6D4] text-[#E2E8F0] hover:text-[#06B6D4] flex items-center justify-center transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(project)}
                title="Hapus Proyek BIM"
                aria-label={`Hapus proyek ${project.title}`}
                className="w-8 h-8 rounded-lg bg-[#0B0F17]/90 border border-[#1E293B] hover:border-[#F59E0B] text-[#E2E8F0] hover:text-[#F59E0B] flex items-center justify-center transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          {/* Code + Amber LOD Technical Marker + Year */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="font-mono-tech text-xs font-medium text-[#06B6D4] tracking-wide whitespace-nowrap">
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
            </div>
            <span className="font-mono-tech text-xs text-[#94A3B8] shrink-0">
              {project.year}
            </span>
          </div>

          {/* Title & Unboxed Category/Location */}
          <div className="space-y-1.5">
            <h3 className="text-[17px] font-semibold text-[#F1F5F9] group-hover:text-[#06B6D4] transition-colors leading-snug line-clamp-2">
              {project.title}
            </h3>
            <p className="text-xs text-[#94A3B8] truncate">
              <span>{project.category}</span>
              <span className="mx-1.5 text-[#475569]" aria-hidden="true">
                ·
              </span>
              <span>{project.location}</span>
            </p>
          </div>

          {/* Concise BIM Scope Summary */}
          <p className="text-[13.5px] text-[#CBD5E1]/85 leading-relaxed line-clamp-2">
            {project.bimScopeSummary}
          </p>
        </div>

        {/* Monospace Software Stack Footer */}
        <div className="pt-3.5 border-t border-[#1E293B] flex items-center justify-between gap-3">
          <div className="font-mono-tech text-[11px] text-[#94A3B8] truncate">
            {project.softwareStack.join(' · ')}
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#06B6D4] shrink-0 whitespace-nowrap">
            <span>Detail</span>
            <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </div>
      </div>
    </article>
  );
};
