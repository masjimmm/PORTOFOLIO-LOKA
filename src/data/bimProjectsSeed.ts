import type { BimProject } from '../types/bimProject';

export const BIM_HERO_VISUAL_URL =
  '/src/assets/images/bim_hero_blueprint_1796556099680.jpg';

const IMG_HOSPITAL_COORD =
  '/src/assets/images/bim_hospital_coordination_1796556100250.jpg';
const IMG_STEEL_LOD400 =
  '/src/assets/images/bim_steel_lod400_1796556101663.jpg';
const IMG_MEP_PLANTROOM =
  '/src/assets/images/bim_mep_plantroom_1796556102866.jpg';
const IMG_PARAMETRIC_FACADE =
  '/src/assets/images/bim_parametric_facade_1796556102423.jpg';
const IMG_4D_QTO_TOWER =
  '/src/assets/images/bim_4d_qto_tower_1796556102541.jpg';

export const SEED_BIM_PROJECTS: BimProject[] = [
  {
    id: 101,
    projectCode: 'BIM-2026-01',
    title: 'RSUD Rujukan Regional — Multi-Discipline BIM Coordination',
    location: 'Semarang · Gedung Rumah Sakit 9 Lantai',
    year: '2026',
    category: 'BIM Coordination',
    lodLevel: 'LOD 400',
    disciplines: ['Architecture', 'Structure', 'MEP'],
    softwareStack: ['Revit', 'Navisworks', 'ACC/BIM 360', 'Dynamo'],
    bimScopeSummary:
      'Koordinasi model federasi lintas disiplin (ARS-STR-MEP) pada area koridor klinis berplenum sempit, ruang operasi, dan ICU dengan standar CDE ISO 19650.',
    clashResolution:
      'Menyelesaikan 1.420 hard clash dan clearance clash antara ducting HVAC utama, pipa chilled water, kabel tray medis, dan balok transfer beton bertulang sebelum pengecoran lantai. Re-routing elevasi kolektif berhasil mempertahankan tinggi plafon bersih 2,85 m tanpa pembobokan struktur di lapangan.',
    deliverables: [
      'Federated 3D Model',
      'Clash Detection Report',
      'Shop Drawings',
      'IFC Export',
    ],
    featuredOnHome: true,
    coverImageUrl: IMG_HOSPITAL_COORD,
    mediaSlides: [
      {
        id: 'seed-101-s1',
        url: IMG_HOSPITAL_COORD,
        viewportLabel: 'Clash Detection',
        caption:
          'Koordinasi zona plenum koridor kritis lantai 4 — resolusi persilangan ducting suplai HVAC, riser fire sprinkler, dan balok induk.',
      },
      {
        id: 'seed-101-s2',
        url: IMG_MEP_PLANTROOM,
        viewportLabel: 'MEP Routing',
        caption:
          'Detail jalur manifold ruang pompa chiller dan shaft vertikal MEP terkoordinasi dengan akses pemeliharaan.',
      },
      {
        id: 'seed-101-s3',
        url: BIM_HERO_VISUAL_URL,
        viewportLabel: '3D Model View',
        caption:
          'Potongan isometrik federasi model 9 lantai siap ekspor IFC 4.0 untuk audit pemilik proyek di ACC.',
      },
    ],
    isBuiltInSeed: true,
  },
  {
    id: 102,
    projectCode: 'BIM-2025-04',
    title: 'Terminal Ekspansi Bandara — Rangka Atap Baja & Rebar LOD 400',
    location: 'Surabaya · Infrastruktur Transportasi Bentang Lebar',
    year: '2025',
    category: 'LOD 350-400',
    lodLevel: 'LOD 400',
    disciplines: ['Structure', 'Architecture', 'Civil'],
    softwareStack: ['Revit', 'Navisworks', 'Dynamo', 'AutoCAD'],
    bimScopeSummary:
      'Pemodelan detail fabrikasi LOD 400 untuk sambungan truss baja bentang 48 meter, pelat buhul berbaut, serta penulangan pedestal kolom beton bertulang.',
    clashResolution:
      'Mengeliminasi 310 interferensi kepadatan tulangan pada joint kolom-balok serta benturan angkur baseplate dengan tulangan utama menggunakan skrip Dynamo untuk validasi jarak spasi tulangan otomatis dan produksi gambar kerja bengkel siap potong.',
    deliverables: [
      'Federated 3D Model',
      'Shop Drawings',
      'Automated QTO/BOQ',
      'Clash Detection Report',
    ],
    featuredOnHome: true,
    coverImageUrl: IMG_STEEL_LOD400,
    mediaSlides: [
      {
        id: 'seed-102-s1',
        url: IMG_STEEL_LOD400,
        viewportLabel: '3D Model View',
        caption:
          'Model fabrikasi simpul baja bentang lebar lengkap dengan gusset plate, baut mutu tinggi, dan cage tulangan pedestal kolom.',
      },
      {
        id: 'seed-102-s2',
        url: IMG_PARAMETRIC_FACADE,
        viewportLabel: 'Shop Drawing',
        caption:
          'Koordinasi antarmuka rangka atap baja dengan sub-struktur curtain wall parametrik area concourse.',
      },
    ],
    isBuiltInSeed: true,
  },
  {
    id: 103,
    projectCode: 'BIM-2025-02',
    title: 'Central Chiller Plantroom & Vertical MEP Riser Optimization',
    location: 'Jakarta Selatan · Gedung Perkantoran Grade-A',
    year: '2025',
    category: 'MEP & Struktur',
    lodLevel: 'LOD 350',
    disciplines: ['MEP', 'Structure'],
    softwareStack: ['Revit', 'Navisworks', 'ACC/BIM 360', 'AutoCAD'],
    bimScopeSummary:
      'Rekayasa tata letak ruang utilitas pusat (chiller plantroom, pompa distribusi, dan shaft riser 28 lantai) guna mendukung perakitan modul prefabrikasi.',
    clashResolution:
      'Mengonsolidasikan 6 jalur pipa utama dan 3 tingkat cable ladder ke dalam rak gantungan bersama (multi-service trapeze hanger), memangkas 22% kebutuhan ruang shaft vertikal dan menyelesaikan 100% isu akses perawatan katup pada Navisworks.',
    deliverables: [
      'Federated 3D Model',
      'Clash Detection Report',
      'Shop Drawings',
      'Automated QTO/BOQ',
    ],
    featuredOnHome: true,
    coverImageUrl: IMG_MEP_PLANTROOM,
    mediaSlides: [
      {
        id: 'seed-103-s1',
        url: IMG_MEP_PLANTROOM,
        viewportLabel: 'MEP Routing',
        caption:
          'Layout 3D ruang mesin chiller, header distribusi air dingin, dan integrasi shaft vertikal 28 lantai.',
      },
      {
        id: 'seed-103-s2',
        url: IMG_HOSPITAL_COORD,
        viewportLabel: 'Clash Detection',
        caption:
          'Audit clearance gantungan pipa dan jalur distribusi horizontal pada lantai transisi mekanikal.',
      },
    ],
    isBuiltInSeed: true,
  },
  {
    id: 104,
    projectCode: 'BIM-2024-09',
    title: 'Mixed-Use Commercial Tower — 4D Phasing & 5D Automated QTO',
    location: 'Bandung · Menara Komersial & Apartemen 22 Lantai',
    year: '2024',
    category: '4D/5D QTO',
    lodLevel: 'LOD 350',
    disciplines: ['Structure', 'Architecture', 'MEP', 'Civil'],
    softwareStack: ['Revit', 'Navisworks', 'Dynamo', 'ACC/BIM 360'],
    bimScopeSummary:
      'Integrasi jadwal konstruksi 4D Timeliner dengan ekstraksi kuantitas material 5D (beton, bekisting, tulangan, dan partisi) berbasis parameter WBS langsung dari model Revit.',
    clashResolution:
      'Menyelaraskan urutan pengecoran core wall dan slab tipikal dengan jangkauan tower crane serta memvalidasi deviasi volume BOQ di bawah 1,5% dibanding metode konvensional melalui skrip ekstraksi Dynamo terstandar.',
    deliverables: [
      'Automated QTO/BOQ',
      'Federated 3D Model',
      'Clash Detection Report',
      'IFC Export',
    ],
    featuredOnHome: true,
    coverImageUrl: IMG_4D_QTO_TOWER,
    mediaSlides: [
      {
        id: 'seed-104-s1',
        url: IMG_4D_QTO_TOWER,
        viewportLabel: '3D Model View',
        caption:
          'Simulasi sekuens pengecoran zona lantai 4D terhubung dengan perhitungan volume beton dan bekisting 5D per minggu.',
      },
      {
        id: 'seed-104-s2',
        url: BIM_HERO_VISUAL_URL,
        viewportLabel: 'Render/As-Built',
        caption:
          'Integrasi model struktur dan fasad untuk pelaporan progres konstruksi bulanan berbasis CDE.',
      },
    ],
    isBuiltInSeed: true,
  },
  {
    id: 105,
    projectCode: 'BIM-2024-05',
    title: 'Cultural Convention Center — Parametric Diagrid Facade Panelization',
    location: 'Bali · Gedung Konvensi & Ruang Publik',
    year: '2024',
    category: 'Parametric BIM',
    lodLevel: 'LOD 350',
    disciplines: ['Architecture', 'Structure'],
    softwareStack: ['Rhino/Grasshopper', 'Revit', 'Dynamo', 'AutoCAD'],
    bimScopeSummary:
      'Rasionalisasi geometri fasad diagrid lengkung ganda menggunakan Rhino/Grasshopper dan Rhino.Inside.Revit untuk menghasilkan famili panel kaca adaptif siap fabrikasi.',
    clashResolution:
      'Mengelompokkan 1.840 panel kaca unik menjadi 14 keluarga panel standar menggunakan optimasi algoritmik sehingga menekan biaya cetak kaca lengkung hingga 34% sekaligus menjamin toleransi sambungan mullion 0 mm terhadap struktur sekunder.',
    deliverables: [
      'Federated 3D Model',
      'Automated QTO/BOQ',
      'Shop Drawings',
      'IFC Export',
    ],
    featuredOnHome: false,
    coverImageUrl: IMG_PARAMETRIC_FACADE,
    mediaSlides: [
      {
        id: 'seed-105-s1',
        url: IMG_PARAMETRIC_FACADE,
        viewportLabel: '3D Model View',
        caption:
          'Panelisasi algoritmik fasad diagrid lengkung ganda yang ditransfer langsung ke Adaptive Component Revit.',
      },
      {
        id: 'seed-105-s2',
        url: IMG_STEEL_LOD400,
        viewportLabel: 'Shop Drawing',
        caption:
          'Detail simpul bracket konektor antara mullion aluminium parametrik dan rangka baja utama.',
      },
    ],
    isBuiltInSeed: true,
  },
  {
    id: 106,
    projectCode: 'BIM-2024-01',
    title: 'Smart Campus Engineering Complex — ISO 19650 CDE & LOD 300 Federation',
    location: 'Yogyakarta · Kompleks Laboratorium Teknik',
    year: '2024',
    category: 'BIM Coordination',
    lodLevel: 'LOD 300',
    disciplines: ['Architecture', 'Structure', 'MEP', 'Civil'],
    softwareStack: ['Revit', 'Navisworks', 'ACC/BIM 360', 'Dynamo'],
    bimScopeSummary:
      'Implementasi penuh BIM Execution Plan (BEP) berbasis ISO 19650-2, konvensi penamaan file CDE, validasi koordinat bersama (shared coordinates), dan audit kualitas model lintas konsultan.',
    clashResolution:
      'Menyusun matriks aturan clash otomatis pada Navisworks Manage dengan 18 test set lintas disiplin dan pelacakan isu terpusat di ACC, menurunkan siklus persetujuan desain dari 14 hari menjadi 4 hari kerja.',
    deliverables: [
      'Federated 3D Model',
      'Clash Detection Report',
      'IFC Export',
    ],
    featuredOnHome: false,
    coverImageUrl: BIM_HERO_VISUAL_URL,
    mediaSlides: [
      {
        id: 'seed-106-s1',
        url: BIM_HERO_VISUAL_URL,
        viewportLabel: '3D Model View',
        caption:
          'Model federasi penuh kompleks laboratorium teknik mencakup arsitektur, struktur, utilitas lab, dan tapak sipil.',
      },
      {
        id: 'seed-106-s2',
        url: IMG_HOSPITAL_COORD,
        viewportLabel: 'Clash Detection',
        caption:
          'Laporan audit interferensi otomatis antar-disiplin dengan penomoran isu BCF terhubung ke CDE.',
      },
    ],
    isBuiltInSeed: true,
  },
];
