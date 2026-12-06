import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signOut,
  type User,
} from 'firebase/auth';
import { Check, LogOut, Plus, ShieldCheck } from 'lucide-react';
import {
  AdminLoginModal,
  formatFirebaseAuthError,
  verifyAdminAccount,
  type AuthErrorDetail,
} from './components/AdminLoginModal';
import { BimHomeView } from './components/BimHomeView';
import { BimPortfolioView } from './components/BimPortfolioView';
import { BimProjectDetailModal } from './components/BimProjectDetailModal';
import { BimProjectFormModal } from './components/BimProjectFormModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SEED_BIM_PROJECTS } from './data/bimProjectsSeed';
import { auth } from './firebase';
import type { BimMediaSlide, BimProject } from './types/bimProject';
import {
  deleteCloudBimProject,
  hideCloudSeedBimProject,
  loadLocalBimProjects,
  loadLocalHiddenBimIds,
  saveCloudBimProject,
  saveLocalBimProjects,
  saveLocalHiddenBimIds,
  subscribeHiddenBimProjects,
  subscribePublicBimProjects,
} from './utils/bimProjectStore';

type ActivePage = 'home' | 'portfolio';

const SEED_ID_SET = new Set(SEED_BIM_PROJECTS.map((p) => p.id));

export function App() {
  const [activePage, setActivePage] = useState<ActivePage>('home');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // Hidden Admin Login Modal (ONLY via #/admin hash OR 5 consecutive clicks on "LOKA")
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [adminLoginError, setAdminLoginError] = useState<AuthErrorDetail | null>(null);
  const brandClickCountRef = useRef(0);
  const brandClickTimerRef = useRef<number | null>(null);

  // BIM Projects state (Cloud Firestore + local cache + seed merge)
  const [cloudProjects, setCloudProjects] = useState<BimProject[]>(() =>
    loadLocalBimProjects()
  );
  const [hiddenSeedIds, setHiddenSeedIds] = useState<number[]>(() =>
    loadLocalHiddenBimIds()
  );

  // Active modals
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<BimProject | null>(null);

  // Subtle toast notification (shown primarily for admin actions)
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 3800);
  }, []);

  const clearAdminHash = useCallback(() => {
    const hash = window.location.hash.trim().toLowerCase();
    if (hash === '#/admin' || hash === '#admin') {
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search
      );
    }
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (brandClickTimerRef.current) window.clearTimeout(brandClickTimerRef.current);
    };
  }, []);

  // Complete Google signInWithRedirect fallback if returning from redirect flow
  useEffect(() => {
    let active = true;
    getRedirectResult(auth)
      .then(async (result) => {
        if (!active || !result?.user) return;
        const allowed = await verifyAdminAccount(result.user);
        if (!active) return;
        if (allowed) {
          setIsAdmin(true);
          setAdminLoginOpen(false);
          setAdminLoginError(null);
          clearAdminHash();
          showToast(
            `Mode Admin aktif — selamat datang, ${result.user.displayName || result.user.email || 'Admin'}.`
          );
        } else {
          await signOut(auth);
          setAdminLoginError({
            summary: `Akun ${result.user.email || '(tanpa email)'} tidak terdaftar sebagai Administrator.`,
            code: 'auth/admin-not-authorized',
          });
          setAdminLoginOpen(true);
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        setAdminLoginError(formatFirebaseAuthError(err));
        setAdminLoginOpen(true);
      });
    return () => {
      active = false;
    };
  }, [clearAdminHash, showToast]);

  // Listen to Firebase Auth & automatically synchronize Admin session state
  useEffect(() => {
    let active = true;
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      setCurrentUser(user);
      if (!user) {
        setIsAdmin(false);
        return;
      }
      const allowed = await verifyAdminAccount(user);
      if (!active) return;
      setIsAdmin(allowed);
      if (allowed) {
        setAdminLoginOpen(false);
        setAdminLoginError(null);
        clearAdminHash();
      }
    });
    return () => {
      active = false;
      unsub();
    };
  }, [clearAdminHash]);

  // Hidden Admin URL Hash Trigger (#/admin)
  useEffect(() => {
    const checkHashForAdmin = () => {
      const hash = window.location.hash.trim().toLowerCase();
      if (hash === '#/admin' || hash === '#admin') {
        if (!isAdmin) {
          setAdminLoginOpen(true);
        }
      }
    };
    checkHashForAdmin();
    window.addEventListener('hashchange', checkHashForAdmin);
    return () => window.removeEventListener('hashchange', checkHashForAdmin);
  }, [isAdmin]);

  // Real-time Firestore subscriptions for public BIM portfolio
  useEffect(() => {
    const unsubProjects = subscribePublicBimProjects((rows) => {
      setCloudProjects(rows);
      saveLocalBimProjects(rows);
    });
    const unsubHidden = subscribeHiddenBimProjects((ids) => {
      setHiddenSeedIds(ids);
      saveLocalHiddenBimIds(ids);
    });
    return () => {
      unsubProjects();
      unsubHidden();
    };
  }, []);

  // Merge cloud projects (custom & seed overrides) with non-hidden seed projects
  const allProjects = useMemo<BimProject[]>(() => {
    const hiddenSet = new Set(hiddenSeedIds);
    const cloudById = new Map<number, BimProject>();
    for (const p of cloudProjects) {
      cloudById.set(p.id, p);
    }

    const customProjects = cloudProjects.filter((p) => !SEED_ID_SET.has(p.id));
    const mergedSeeds = SEED_BIM_PROJECTS.filter((s) => !hiddenSet.has(s.id)).map(
      (seed) => cloudById.get(seed.id) || seed
    );

    return [...customProjects, ...mergedSeeds];
  }, [cloudProjects, hiddenSeedIds]);

  const featuredProjects = useMemo(
    () => allProjects.filter((p) => p.featuredOnHome).slice(0, 4),
    [allProjects]
  );

  const selectedProject = useMemo(
    () =>
      selectedProjectId !== null
        ? allProjects.find((p) => p.id === selectedProjectId) || null
        : null,
    [allProjects, selectedProjectId]
  );

  const suggestedNextCode = useMemo(() => {
    const year = new Date().getFullYear();
    const num = String(allProjects.length + 1).padStart(2, '0');
    return `BIM-${year}-${num}`;
  }, [allProjects.length]);

  // Secret 5-click trigger on "LOKA" brand mark
  const handleBrandClick = () => {
    brandClickCountRef.current += 1;
    if (brandClickTimerRef.current) {
      window.clearTimeout(brandClickTimerRef.current);
    }

    if (brandClickCountRef.current >= 5) {
      brandClickCountRef.current = 0;
      if (!isAdmin) {
        setAdminLoginOpen(true);
      } else {
        showToast('Mode Admin sudah aktif.');
      }
      return;
    }

    brandClickTimerRef.current = window.setTimeout(() => {
      brandClickCountRef.current = 0;
    }, 2600);

    if (activePage !== 'home') {
      setActivePage('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const navigateTo = (page: ActivePage) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCloseAdminLogin = () => {
    setAdminLoginOpen(false);
    setAdminLoginError(null);
    clearAdminHash();
  };

  const handleAdminSignOut = async () => {
    await signOut(auth);
    setIsAdmin(false);
    setFormModalOpen(false);
    setEditingProject(null);
    showToast('Keluar dari Mode Admin.');
  };

  const handleSaveProject = async (project: BimProject) => {
    if (!isAdmin || !currentUser) {
      throw new Error('Autentikasi Admin diperlukan untuk menyimpan proyek.');
    }
    const isSeed = SEED_ID_SET.has(project.id);
    const prepared: BimProject = {
      ...project,
      isBuiltInSeed: isSeed,
      coverImageUrl: project.mediaSlides[0]?.url || project.coverImageUrl,
    };

    await saveCloudBimProject(prepared, currentUser.uid);

    // Optimistic local sync
    setCloudProjects((prev) => {
      const next = [prepared, ...prev.filter((p) => p.id !== prepared.id)];
      saveLocalBimProjects(next);
      return next;
    });

    showToast(
      editingProject
        ? `Proyek ${prepared.projectCode} berhasil diperbarui.`
        : `Proyek ${prepared.projectCode} berhasil ditambahkan ke Firestore.`
    );
  };

  const handleUpdateProjectMedia = async (
    project: BimProject,
    nextSlides: BimMediaSlide[],
    nextCoverUrl: string
  ) => {
    if (!isAdmin || !currentUser) return;
    const updated: BimProject = {
      ...project,
      mediaSlides: nextSlides,
      coverImageUrl: nextCoverUrl,
      isBuiltInSeed: SEED_ID_SET.has(project.id),
      updatedAtMs: Date.now(),
    };
    await saveCloudBimProject(updated, currentUser.uid);
    setCloudProjects((prev) => {
      const next = [updated, ...prev.filter((p) => p.id !== updated.id)];
      saveLocalBimProjects(next);
      return next;
    });
  };

  const handleDeleteProject = async (project: BimProject) => {
    if (!isAdmin || !currentUser) return;
    if (SEED_ID_SET.has(project.id)) {
      await hideCloudSeedBimProject(project.id, currentUser.uid);
      setHiddenSeedIds((prev) => {
        const next = Array.from(new Set([...prev, project.id]));
        saveLocalHiddenBimIds(next);
        return next;
      });
    } else {
      await deleteCloudBimProject(project.id);
      setCloudProjects((prev) => {
        const next = prev.filter((p) => p.id !== project.id);
        saveLocalBimProjects(next);
        return next;
      });
    }
    if (selectedProjectId === project.id) {
      setSelectedProjectId(null);
    }
    showToast(`Proyek ${project.projectCode} dihapus dari portofolio.`);
  };

  const openAddModal = () => {
    setEditingProject(null);
    setFormModalOpen(true);
  };

  const openEditModal = (project: BimProject) => {
    setSelectedProjectId(null);
    setEditingProject(project);
    setFormModalOpen(true);
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-blueprint-canvas text-[#F1F5F9] flex flex-col">
        {/* =================================================================
            HIDDEN ADMIN CONTROL BAR (RENDERED STRICTLY AFTER ADMIN LOGIN)
           ================================================================= */}
        {isAdmin && (
          <div className="bg-[#0E1624] border-b border-[#06B6D4]/40 text-xs">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-11 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <ShieldCheck className="w-4 h-4 text-[#06B6D4] shrink-0" />
                <span className="font-mono-tech text-[11px] font-semibold text-[#06B6D4] whitespace-nowrap">
                  ADMIN MODE
                </span>
                <span className="hidden sm:inline text-[#94A3B8] truncate">
                  {currentUser?.email} · {String(allProjects.length).padStart(2, '0')} proyek
                  tersinkronisasi
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={openAddModal}
                  className="px-3 py-1 rounded-md bg-[#06B6D4] hover:bg-[#0891B2] text-[#0B0F17] text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Proyek BIM</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleAdminSignOut()}
                  className="px-2.5 py-1 rounded-md border border-[#1E293B] bg-[#131A26] hover:border-[#F59E0B]/60 text-[#CBD5E1] hover:text-[#F59E0B] text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Keluar</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =================================================================
            PUBLIC TOP NAVBAR — STRICTLY "LOKA" + "Beranda" & "Portofolio"
           ================================================================= */}
        <header className="sticky top-0 z-40 bg-[#0B0F17]/92 backdrop-blur-md border-b border-[#1E293B]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
            <button
              type="button"
              onClick={handleBrandClick}
              className="text-lg sm:text-xl font-bold tracking-[0.18em] text-[#F1F5F9] hover:text-[#06B6D4] transition-colors whitespace-nowrap shrink-0 cursor-pointer select-none"
            >
              LOKA
            </button>

            <nav aria-label="Navigasi utama" className="flex items-center gap-7 sm:gap-9">
              <button
                type="button"
                onClick={() => navigateTo('home')}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activePage === 'home'
                    ? 'text-[#06B6D4]'
                    : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                Beranda
                {activePage === 'home' && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[#06B6D4]"
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => navigateTo('portfolio')}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activePage === 'portfolio'
                    ? 'text-[#06B6D4]'
                    : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                Portofolio
                {activePage === 'portfolio' && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[#06B6D4]"
                  />
                )}
              </button>
            </nav>
          </div>
        </header>

        {/* =================================================================
            MAIN CONTENT AREA
           ================================================================= */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {activePage === 'home' ? (
            <BimHomeView
              featuredProjects={featuredProjects}
              totalProjectCount={allProjects.length}
              isAdmin={isAdmin}
              onNavigatePortfolio={() => navigateTo('portfolio')}
              onSelectProject={(project) => setSelectedProjectId(project.id)}
              onEditProject={openEditModal}
              onDeleteProject={(project) => void handleDeleteProject(project)}
            />
          ) : (
            <BimPortfolioView
              projects={allProjects}
              isAdmin={isAdmin}
              onSelectProject={(project) => setSelectedProjectId(project.id)}
              onAddProject={openAddModal}
              onEditProject={openEditModal}
              onDeleteProject={(project) => void handleDeleteProject(project)}
            />
          )}
        </main>

        {/* =================================================================
            MINIMAL ARCHITECTURAL FOOTER
           ================================================================= */}
        <footer className="border-t border-[#1E293B] bg-[#0B0F17]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#F1F5F9] tracking-wide">
                LOKA CHANDRA VIBHISANA
              </p>
              <p className="font-mono-tech text-xs text-[#64748B]">
                BIM Engineer &amp; Digital Construction · ISO 19650 · LOD 300–400
              </p>
            </div>

            <div className="flex items-center gap-6 text-xs text-[#94A3B8]">
              <button
                type="button"
                onClick={() => navigateTo('home')}
                className="hover:text-[#06B6D4] transition-colors cursor-pointer"
              >
                Beranda
              </button>
              <button
                type="button"
                onClick={() => navigateTo('portfolio')}
                className="hover:text-[#06B6D4] transition-colors cursor-pointer"
              >
                Portofolio
              </button>
              <span className="font-mono-tech text-[#475569]">
                © {new Date().getFullYear()} LOKA
              </span>
            </div>
          </div>
        </footer>

        {/* =================================================================
            MODALS (DETAIL SPLIT-VIEW, ADMIN ADD/EDIT FORM, HIDDEN ADMIN LOGIN)
           ================================================================= */}
        <BimProjectDetailModal
          project={selectedProject}
          isAdmin={isAdmin}
          onClose={() => setSelectedProjectId(null)}
          onEditProject={openEditModal}
          onDeleteProject={handleDeleteProject}
          onUpdateProjectMedia={handleUpdateProjectMedia}
        />

        {isAdmin && (
          <BimProjectFormModal
            open={formModalOpen}
            editingProject={editingProject}
            suggestedNextCode={suggestedNextCode}
            onClose={() => {
              setFormModalOpen(false);
              setEditingProject(null);
            }}
            onSubmitProject={handleSaveProject}
          />
        )}

        <AdminLoginModal
          open={adminLoginOpen}
          externalError={adminLoginError}
          onClose={handleCloseAdminLogin}
          onAdminAuthenticated={(label) => {
            setIsAdmin(true);
            handleCloseAdminLogin();
            showToast(`Mode Admin aktif — selamat datang, ${label}.`);
          }}
        />

        {/* Subtle Admin Toast Notification */}
        {toastMsg && (
          <div
            role="status"
            className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-lg bg-[#131A26] border border-[#06B6D4]/50 text-xs text-[#F1F5F9] shadow-xl inline-flex items-center gap-2.5 max-w-sm"
          >
            <Check className="w-4 h-4 text-[#06B6D4] shrink-0" />
            <span>{toastMsg}</span>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}

export default App;
