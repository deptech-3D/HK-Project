import React, { useState } from 'react';
import {
  Lock,
  User,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff
} from 'lucide-react';
import { UserAccount } from '../types';
import { fetchServerUsers } from '../services/serverSyncService';
import { checkLoginWithGoogleSheets } from '../services/googleSyncService';
import { PWAInstallButton } from './PWAInstallButton';
import hkproLogo from '../assets/images/hkpro_logo_crest_1797582730674.jpg';

interface LoginViewProps {
  users: UserAccount[];
  webAppUrl?: string;
  onLoginSuccess: (user: UserAccount) => void;
  onRegisterUser?: (user: UserAccount) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  users,
  webAppUrl = '',
  onLoginSuccess,
  onRegisterUser
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    const cleanUser = username.trim().toLowerCase();
    const cleanPass = password.trim();

    if (!cleanUser || !cleanPass) {
      setErrorMsg('Mohon isi username/email dan password.');
      setLoading(false);
      return;
    }

    let activeUserList = users;
    try {
      const srvUsers = await fetchServerUsers();
      if (srvUsers && srvUsers.length > 0) {
        activeUserList = srvUsers;
      }
    } catch {
      // fallback
    }

    const matched = activeUserList.find((u) => {
      const uName = (u.username || '').trim().toLowerCase();
      const uEmail = (u.email || '').trim().toLowerCase();
      const uFull = (u.fullName || '').trim().toLowerCase();
      const isUserMatch = uName === cleanUser || uEmail === cleanUser || uFull === cleanUser;

      const userStoredPass = (u.password || '').trim();
      const isPassMatch =
        userStoredPass === cleanPass ||
        (u.username.toLowerCase() === 'admin' && (cleanPass === 'admin' || cleanPass === 'admin123')) ||
        (u.role === 'Staff' && (cleanPass === 'staff' || cleanPass === 'staff123'));

      return isUserMatch && isPassMatch;
    });

    if (matched) {
      if (!matched.active) {
        setErrorMsg('Akun Anda sedang dinonaktifkan oleh Administrator.');
        setLoading(false);
        return;
      }
      setLoading(false);
      onLoginSuccess(matched);
      return;
    }

    if (webAppUrl && webAppUrl.startsWith('http')) {
      try {
        const gsRes = await checkLoginWithGoogleSheets(webAppUrl, cleanUser, cleanPass);
        if (gsRes.success && gsRes.user) {
          if (onRegisterUser) {
            onRegisterUser(gsRes.user);
          }
          setLoading(false);
          onLoginSuccess(gsRes.user);
          return;
        } else if (gsRes.message && !gsRes.message.includes('belum tersambung')) {
          setErrorMsg(gsRes.message);
          setLoading(false);
          return;
        }
      } catch (gsErr) {
        console.warn('Google Sheets checkLogin failed:', gsErr);
      }
    }

    setErrorMsg('Username/email atau password tidak cocok! Default: admin / admin atau supervisor / staff.');
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#041b1c] via-[#072a2b] to-[#0b3b3c] flex flex-col justify-center items-center p-4 relative overflow-hidden text-slate-100">
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-12 bg-white text-slate-800 rounded-3xl shadow-2xl border border-teal-900/20 overflow-hidden">
        {/* Left Info Panel */}
        <div className="md:col-span-5 bg-gradient-to-br from-[#0b3b3c] via-[#0f4c4c] to-[#07292a] text-white p-8 flex flex-col justify-between">
          <div className="space-y-6">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-2xl overflow-hidden border border-amber-300/40 shadow-xl flex-shrink-0 bg-[#062324]">
                <img src={hkproLogo} alt="Logo HK-PRO" className="w-full h-full object-cover" />
              </div>
              <div>
                <h1 className="text-xl font-black tracking-tight leading-tight text-white">HK-PRO</h1>
                <p className="text-xs text-amber-300 font-semibold">Housekeeping Project Hub</p>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <h2 className="text-lg font-bold leading-snug text-white">
                Sistem Monitoring Project & Preventive Housekeeping Hotel
              </h2>
              <p className="text-xs text-teal-100/90 leading-relaxed">
                Kelola program Deep Cleaning kamar, kristalisasi marmer, shampooing karpet, pencucian gordyn,
                pest control, dan inspeksi QC secara terstruktur &amp; terdokumentasi.
              </p>
            </div>

            <div className="space-y-3 pt-2 text-xs">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-amber-300 flex-shrink-0 mt-0.5" />
                <span>Checklist SOP &amp; persentase progres per project</span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-amber-300 flex-shrink-0 mt-0.5" />
                <span>Dokumentasi foto Before/After &amp; folder Drive terpisah</span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-amber-300 flex-shrink-0 mt-0.5" />
                <span>Pengingat target penyelesaian H-14 otomatis via email</span>
              </div>
            </div>
          </div>

          <div className="pt-8 border-t border-white/15 text-[11px] text-teal-200 flex items-center justify-between">
            <span>Housekeeping Department</span>
            <span>Database Terisolasi</span>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="md:col-span-7 p-8 md:p-12 flex flex-col justify-center bg-white">
          <div className="mb-6">
            <h3 className="text-2xl font-black text-slate-900 tracking-tight">Selamat Datang</h3>
            <p className="text-xs text-slate-500 mt-1">
              Masuk dengan akun Housekeeping Anda (Default: <code>admin</code> / <code>admin</code> atau{' '}
              <code>supervisor</code> / <code>staff</code>).
            </p>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Username atau Email</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username atau email..."
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-[#0b3b3c] hover:bg-[#0f4c4c] text-white font-bold text-sm rounded-xl shadow-lg shadow-teal-900/20 transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer mt-2"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  <span>Memvalidasi Akun...</span>
                </>
              ) : (
                <>
                  <span>Masuk ke HK-PRO</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <PWAInstallButton variant="login" />
          </form>

          <div className="mt-8 pt-6 border-t border-slate-100 text-center">
            <p className="text-[11px] text-slate-400">
              Data aplikasi ini terisolasi penuh dari sistem Perizinan sehingga aman digunakan bersamaan.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
