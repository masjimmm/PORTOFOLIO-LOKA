import React, { useEffect, useState } from 'react';
import { signInWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { Eye, EyeOff, Lock, Mail, ShieldCheck, X } from 'lucide-react';
import { auth, db, googleProvider } from '../firebase';

export const ADMIN_OWNER_EMAILS = [
  'jimmyjuan0305@gmail.com',
  'vibhisanaloka@gmail.com',
] as const;

export const ADMIN_OWNER_EMAIL = ADMIN_OWNER_EMAILS[0];

export async function verifyAdminAccount(
  uid: string,
  email: string | null,
  emailVerified: boolean
): Promise<boolean> {
  if (!emailVerified) return false;
  const normalized = email?.trim().toLowerCase() ?? '';
  if (
    normalized &&
    ADMIN_OWNER_EMAILS.some((allowed) => allowed.toLowerCase() === normalized)
  ) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

interface AdminLoginModalProps {
  open: boolean;
  onClose: () => void;
  onAdminAuthenticated: (label: string) => void;
}

function formatAuthError(code: string): string {
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Jendela autentikasi Google ditutup sebelum selesai.';
    case 'auth/popup-blocked':
      return 'Popup diblokir browser. Izinkan popup lalu coba lagi.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Kredensial tidak valid. Periksa email/kata sandi atau masuk dengan Akun Google Admin.';
    case 'auth/operation-not-allowed':
      return 'Metode email/kata sandi belum aktif pada proyek Firebase. Gunakan tombol Masuk dengan Google.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan. Tunggu beberapa saat lalu coba lagi.';
    default:
      return 'Autentikasi belum dapat diselesaikan. Silakan coba kembali.';
  }
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  open,
  onClose,
  onAdminAuthenticated,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, busy, onClose]);

  if (!open) return null;

  const finalizeAdminCheck = async (
    uid: string,
    userEmail: string | null,
    emailVerified: boolean,
    displayName: string | null
  ) => {
    const allowed = await verifyAdminAccount(uid, userEmail, emailVerified);
    if (!allowed) {
      await signOut(auth);
      setErrorMsg(
        'Akses ditolak. Akun ini tidak terdaftar sebagai administrator terverifikasi.'
      );
      return;
    }
    onAdminAuthenticated(displayName || userEmail || 'Admin');
    onClose();
  };

  const handleGoogleLogin = async () => {
    if (busy) return;
    setBusy(true);
    setErrorMsg('');
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await finalizeAdminCheck(
        cred.user.uid,
        cred.user.email,
        cred.user.emailVerified,
        cred.user.displayName
      );
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      setErrorMsg(formatAuthError(code));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErrorMsg('');
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      await finalizeAdminCheck(
        cred.user.uid,
        cred.user.email,
        cred.user.emailVerified,
        cred.user.displayName
      );
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      setErrorMsg(formatAuthError(code));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06090F]/85 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-login-title"
      onClick={() => !busy && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#131A26] border border-[#1E293B] rounded-xl p-6 sm:p-7 drafting-corners shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#1E293B]">
          <div className="space-y-1">
            <p className="font-mono-tech text-xs text-[#06B6D4]">
              Restricted Access · Admin Console
            </p>
            <h2
              id="admin-login-title"
              className="text-xl font-semibold text-[#F1F5F9]"
            >
              Masuk Mode Administrator
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Tutup dialog login admin"
            className="w-9 h-9 rounded-lg border border-[#1E293B] bg-[#0B0F17] text-[#94A3B8] hover:text-[#F1F5F9] hover:border-[#06B6D4]/50 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-5 p-3.5 rounded-lg bg-[#F59E0B]/10 border border-[#F59E0B]/40 text-xs text-[#FDE68A] leading-relaxed"
          >
            {errorMsg}
          </div>
        )}

        <div className="mt-5 space-y-4">
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={busy}
            className="w-full py-2.5 px-4 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-[#0B0F17] text-sm font-semibold inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              {busy ? 'Memverifikasi akun...' : 'Masuk dengan Akun Google Admin'}
            </span>
          </button>

          <div className="flex items-center gap-3 text-xs text-[#64748B]">
            <span className="h-px flex-1 bg-[#1E293B]" />
            <span className="font-mono-tech text-[11px]">atau email terdaftar</span>
            <span className="h-px flex-1 bg-[#1E293B]" />
          </div>

          <form onSubmit={handleEmailLogin} className="space-y-3.5">
            <label className="block space-y-1.5 text-xs">
              <span className="text-[#CBD5E1] font-medium">Email Admin</span>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@domain.com"
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#0B0F17] border border-[#1E293B] text-sm text-[#F1F5F9] placeholder:text-[#475569] focus:border-[#06B6D4]"
                />
              </div>
            </label>

            <label className="block space-y-1.5 text-xs">
              <span className="text-[#CBD5E1] font-medium">Kata Sandi</span>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-10 py-2.5 rounded-lg bg-[#0B0F17] border border-[#1E293B] text-sm text-[#F1F5F9] placeholder:text-[#475569] focus:border-[#06B6D4]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#CBD5E1] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </label>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 px-4 rounded-lg border border-[#1E293B] bg-[#0B0F17] hover:border-[#06B6D4]/60 text-[#F1F5F9] text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
            >
              {busy ? 'Memproses...' : 'Masuk dengan Email'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
