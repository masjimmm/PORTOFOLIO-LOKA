import React, { useEffect, useState } from 'react';
import {
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { AlertCircle, Eye, EyeOff, Lock, Mail, ShieldCheck, X } from 'lucide-react';
import { auth, db, googleProvider } from '../firebase';

export const ADMIN_OWNER_EMAILS = [
  'jimmyjuan0305@gmail.com',
  'vibhisanaloka@gmail.com',
] as const;

export const ADMIN_OWNER_EMAIL = ADMIN_OWNER_EMAILS[0];

export interface AuthErrorDetail {
  summary: string;
  code?: string;
  rawMessage?: string;
}

export function formatFirebaseAuthError(err: unknown): AuthErrorDetail {
  const firebaseErr = err as { code?: string; message?: string } | null;
  const code = typeof firebaseErr?.code === 'string' ? firebaseErr.code : '';
  const rawMessage =
    typeof firebaseErr?.message === 'string'
      ? firebaseErr.message
      : err instanceof Error
        ? err.message
        : String(err || 'Unknown authentication error');

  switch (code) {
    case 'auth/popup-closed-by-user':
      return {
        summary: 'Jendela login Google ditutup sebelum proses selesai.',
        code,
        rawMessage,
      };
    case 'auth/popup-blocked':
      return {
        summary:
          'Popup diblokir browser. Mengalihkan ke halaman login Google secara otomatis...',
        code,
        rawMessage,
      };
    case 'auth/unauthorized-domain':
      return {
        summary:
          'Domain ini belum terdaftar di Firebase Authorized Domains. Tambahkan domain (mis. lokachandra.vercel.app) di Firebase Console → Authentication → Settings → Authorized domains.',
        code,
        rawMessage,
      };
    case 'auth/operation-not-allowed':
      return {
        summary:
          'Metode login ini belum diaktifkan pada proyek Firebase portofolio-loka. Aktifkan Google / Email-Password di Firebase Console → Authentication → Sign-in method.',
        code,
        rawMessage,
      };
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return {
        summary:
          'Email atau kata sandi tidak sesuai. Pastikan akun sudah dibuat di Firebase Authentication atau gunakan tombol Masuk dengan Google.',
        code,
        rawMessage,
      };
    case 'auth/invalid-email':
      return {
        summary: 'Format alamat email tidak valid.',
        code,
        rawMessage,
      };
    case 'auth/network-request-failed':
      return {
        summary: 'Koneksi jaringan ke server Firebase gagal. Periksa internet Anda lalu coba lagi.',
        code,
        rawMessage,
      };
    case 'auth/too-many-requests':
      return {
        summary: 'Terlalu banyak percobaan login gagal. Tunggu beberapa menit lalu coba kembali.',
        code,
        rawMessage,
      };
    default:
      return {
        summary: 'Autentikasi Firebase gagal. Periksa detail kode error di bawah untuk diagnosis.',
        code: code || 'auth/unknown',
        rawMessage,
      };
  }
}

export async function verifyAdminAccount(
  userOrUid: User | string,
  emailArg?: string | null,
  emailVerifiedArg?: boolean
): Promise<boolean> {
  const uid = typeof userOrUid === 'string' ? userOrUid : userOrUid.uid;
  const email = typeof userOrUid === 'string' ? (emailArg ?? null) : userOrUid.email;
  const emailVerified =
    typeof userOrUid === 'string' ? Boolean(emailVerifiedArg) : userOrUid.emailVerified;
  const providerIds =
    typeof userOrUid === 'string'
      ? []
      : userOrUid.providerData.map((p) => p.providerId);

  const normalized = email?.trim().toLowerCase() ?? '';
  const isPasswordProvider = providerIds.includes('password');
  const isWhitelistedEmail =
    normalized.length > 0 &&
    ADMIN_OWNER_EMAILS.some((allowed) => allowed.toLowerCase() === normalized);

  // Google sign-in always sets emailVerified = true; Email/Password users created
  // directly in Firebase Console start with emailVerified = false.
  if (isWhitelistedEmail && (emailVerified || isPasswordProvider)) {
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
  externalError?: AuthErrorDetail | null;
  onClose: () => void;
  onAdminAuthenticated: (label: string) => void;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  open,
  externalError = null,
  onClose,
  onAdminAuthenticated,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busyMode, setBusyMode] = useState<'google' | 'email' | null>(null);
  const [errorDetail, setErrorDetail] = useState<AuthErrorDetail | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorDetail(externalError);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busyMode) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, externalError, busyMode, onClose]);

  if (!open) return null;

  const finalizeAdminCheck = async (user: User) => {
    const allowed = await verifyAdminAccount(user);
    if (!allowed) {
      await signOut(auth);
      setErrorDetail({
        summary: `Akun ${user.email || '(tanpa email)'} tidak terdaftar sebagai Administrator.`,
        code: 'auth/admin-not-authorized',
        rawMessage: `Authorized admin accounts: ${ADMIN_OWNER_EMAILS.join(', ')}`,
      });
      return;
    }
    onAdminAuthenticated(user.displayName || user.email || 'Admin');
    onClose();
  };

  const handleGoogleLogin = async () => {
    if (busyMode) return;
    setBusyMode('google');
    setErrorDetail(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await finalizeAdminCheck(cred.user);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      // Automatic fallback to signInWithRedirect when browser blocks popups
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        try {
          setErrorDetail({
            summary:
              'Popup diblokir oleh browser. Mengalihkan secara otomatis ke halaman autentikasi Google...',
            code,
            rawMessage: 'Fallback otomatis ke signInWithRedirect(auth, googleProvider).',
          });
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr: unknown) {
          setErrorDetail(formatFirebaseAuthError(redirectErr));
          return;
        }
      }
      setErrorDetail(formatFirebaseAuthError(err));
    } finally {
      setBusyMode(null);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyMode) return;
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorDetail({
        summary: 'Masukkan Email Admin dan Kata Sandi terlebih dahulu.',
        code: 'auth/missing-credentials',
      });
      return;
    }

    setBusyMode('email');
    setErrorDetail(null);
    try {
      const cred = await signInWithEmailAndPassword(auth, trimmedEmail, password);
      await finalizeAdminCheck(cred.user);
    } catch (err: unknown) {
      setErrorDetail(formatFirebaseAuthError(err));
    } finally {
      setBusyMode(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06090F]/85 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-login-title"
      onClick={() => !busyMode && onClose()}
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
            disabled={Boolean(busyMode)}
            aria-label="Tutup dialog login admin"
            className="w-9 h-9 rounded-lg border border-[#1E293B] bg-[#0B0F17] text-[#94A3B8] hover:text-[#F1F5F9] hover:border-[#06B6D4]/50 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorDetail && (
          <div
            role="alert"
            className="mt-5 p-3.5 rounded-lg bg-[#F59E0B]/10 border border-[#F59E0B]/40 space-y-1.5"
          >
            <div className="flex items-start gap-2 text-xs text-[#FDE68A] leading-relaxed">
              <AlertCircle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
              <span>{errorDetail.summary}</span>
            </div>
            {(errorDetail.code || errorDetail.rawMessage) && (
              <p className="font-mono-tech text-[11px] text-[#F59E0B]/90 break-words pl-6">
                {errorDetail.code ? `[${errorDetail.code}] ` : ''}
                {errorDetail.rawMessage || ''}
              </p>
            )}
          </div>
        )}

        <div className="mt-5 space-y-4">
          <button
            type="button"
            onClick={() => void handleGoogleLogin()}
            disabled={Boolean(busyMode)}
            className="w-full py-2.5 px-4 rounded-lg bg-[#06B6D4] hover:bg-[#0891B2] text-[#0B0F17] text-sm font-semibold inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              {busyMode === 'google'
                ? 'Menghubungkan ke Google...'
                : 'Masuk dengan Akun Google Admin'}
            </span>
          </button>

          <div className="flex items-center gap-3 text-xs text-[#64748B]">
            <span className="h-px flex-1 bg-[#1E293B]" />
            <span className="font-mono-tech text-[11px]">atau email terdaftar</span>
            <span className="h-px flex-1 bg-[#1E293B]" />
          </div>

          <form onSubmit={(e) => void handleEmailLogin(e)} className="space-y-3.5">
            <label className="block space-y-1.5 text-xs">
              <span className="text-[#CBD5E1] font-medium">Email Admin</span>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  autoComplete="email"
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
                  autoComplete="current-password"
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
              disabled={Boolean(busyMode)}
              className="w-full py-2.5 px-4 rounded-lg border border-[#1E293B] bg-[#0B0F17] hover:border-[#06B6D4]/60 text-[#F1F5F9] text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
            >
              {busyMode === 'email' ? 'Memverifikasi email...' : 'Masuk dengan Email'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
