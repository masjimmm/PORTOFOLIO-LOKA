export const BIM_CATEGORIES = [
  'BIM Coordination',
  'LOD 350-400',
  'MEP & Struktur',
  'Parametric BIM',
  '4D/5D QTO',
] as const;

export type BimCategory = (typeof BIM_CATEGORIES)[number];

export const BIM_LOD_LEVELS = [
  'LOD 200',
  'LOD 300',
  'LOD 350',
  'LOD 400',
  'LOD 500',
] as const;

export type BimLodLevel = (typeof BIM_LOD_LEVELS)[number];

export const BIM_FILTER_LOD_LEVELS: BimLodLevel[] = ['LOD 300', 'LOD 350', 'LOD 400'];

export const BIM_DISCIPLINES = [
  'Architecture',
  'Structure',
  'MEP',
  'Civil',
] as const;

export type BimDiscipline = (typeof BIM_DISCIPLINES)[number];

export const BIM_SOFTWARE_OPTIONS = [
  'Revit',
  'Navisworks',
  'Dynamo',
  'Rhino/Grasshopper',
  'ACC/BIM 360',
  'AutoCAD',
] as const;

export type BimSoftware = (typeof BIM_SOFTWARE_OPTIONS)[number];

export const BIM_DELIVERABLES = [
  'Federated 3D Model',
  'Clash Detection Report',
  'Automated QTO/BOQ',
  'Shop Drawings',
  'IFC Export',
] as const;

export type BimDeliverable = (typeof BIM_DELIVERABLES)[number];

export const BIM_VIEWPORT_LABELS = [
  '3D Model View',
  'Clash Detection',
  'MEP Routing',
  'Shop Drawing',
  'Render/As-Built',
] as const;

export type BimViewportLabel = (typeof BIM_VIEWPORT_LABELS)[number];

export interface BimMediaSlide {
  id: string;
  url: string;
  viewportLabel: BimViewportLabel;
  caption: string;
}

export interface BimProject {
  id: number;
  projectCode: string;
  title: string;
  location: string;
  year: string;
  category: BimCategory;
  lodLevel: BimLodLevel;
  disciplines: BimDiscipline[];
  softwareStack: BimSoftware[];
  bimScopeSummary: string;
  clashResolution: string;
  deliverables: BimDeliverable[];
  featuredOnHome: boolean;
  coverImageUrl: string;
  mediaSlides: BimMediaSlide[];
  isBuiltInSeed?: boolean;
  updatedAtMs?: number;
}
