import React, { useState } from 'react';
import {
  Bell,
  User,
  Grid2X2,
  BarChart2,
  Users,
  Code2,
  LogOut,
  Database,
  Home
} from 'lucide-react';
import { UserAccount } from '../types';
import { PWAInstallButton } from './PWAInstallButton';
import { useBackOverlay } from '../utils/backNavigation';
import hkproLogo from '../assets/images/hkpro_logo_crest_1797582730674.jpg';

interface NavbarProps {
  currentUser: UserAccount;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
  dueSoonCount: number;
  overdueCount: number;
  syncStatus?: { isConnected: boolean; isLoading: boolean; lastSyncedAt: string | null };
  onOpenSyncModal?: () => void;
  onManualSync?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  activeTab,
  setActiveTab,
  onLogout,
  dueSoonCount,
  overdueCount,
  onOpenSyncModal
}) => {
  const [showUserMenu, setShowUserMenu] = useState(false);
  useBackOverlay(showUserMenu, () => setShowUserMenu(false));
  const urgentCount = dueSoonCount + overdueCount;

  return (
    <header className="sticky top-0 z-40 bg-[#0b3b3c] shadow-md">
      {/* Main Top Emerald Teal Header */}
      <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between text-white gap-4">
        {/* Left: App Icon & Title */}
        <div
          onClick={() => setActiveTab('home')}
          className="flex items-center gap-3 cursor-pointer group select-none min-w-0"
        >
          <div className="w-10 h-10 rounded-xl overflow-hidden border border-amber-300/40 shadow-md shadow-black/30 flex-shrink-0 group-hover:scale-105 transition bg-[#062324]">
            <img src={hkproLogo} alt="Logo HK-PRO" className="w-full h-full object-cover" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-black text-lg tracking-tight text-white leading-none whitespace-nowrap">
                HK-PRO
              </h1>
              <span className="text-[10px] font-bold tracking-wider uppercase text-amber-300 whitespace-nowrap">
                Housekeeping
              </span>
            </div>
            <p className="text-xs text-teal-200 mt-1 font-normal leading-none truncate">
              Project & Preventive Maintenance
            </p>
          </div>
        </div>

        {/* Right: PWA Install, Notifications & User Avatar */}
        <div className="flex items-center gap-2.5 relative shrink-0">
          <PWAInstallButton variant="navbar" />

          <button
            onClick={() => setActiveTab('reminder-simulator')}
            title="Pemberitahuan Jadwal & Target Project"
            className="relative p-2 rounded-full hover:bg-white/10 text-white transition cursor-pointer"
          >
            <Bell className="w-5 h-5" />
            {urgentCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center shadow-xs tabular-nums">
                {urgentCount > 9 ? '9+' : urgentCount}
              </span>
            )}
          </button>

          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 border border-white/30 flex items-center justify-center transition cursor-pointer text-white"
              title={`${currentUser.fullName} (${currentUser.role})`}
            >
              <User className="w-5 h-5" />
            </button>

            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-56 bg-white text-slate-800 rounded-2xl shadow-2xl border border-slate-100 p-2 z-50 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl mb-1">
                  <p className="font-bold text-slate-900 truncate">{currentUser.fullName}</p>
                  <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-500">
                    <span className="font-semibold text-teal-700">{currentUser.role}</span>
                    <span>&middot;</span>
                    <span className="truncate">{currentUser.username}</span>
                  </div>
                </div>

                {onOpenSyncModal && (
                  <button
                    onClick={() => {
                      setShowUserMenu(false);
                      onOpenSyncModal();
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 text-slate-700 font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <Database className="w-3.5 h-3.5 text-teal-700" />
                    <span>Koneksi Google Sheets Baru</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    setShowUserMenu(false);
                    onLogout();
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-rose-50 text-rose-600 font-semibold flex items-center gap-2 mt-1 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5 text-rose-500" />
                  <span>Keluar / Ganti Akun</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sub-Navigation Tabs Bar */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
          <button
            onClick={() => setActiveTab('home')}
            className={`py-2 px-3 text-xs font-bold whitespace-nowrap shrink-0 transition flex items-center gap-1.5 border-b-2 cursor-pointer ${
              activeTab === 'home'
                ? 'border-teal-700 text-teal-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Home className="w-4 h-4" />
            <span>Beranda</span>
          </button>

          <button
            onClick={() => setActiveTab('projects')}
            className={`py-2 px-3 text-xs font-bold whitespace-nowrap shrink-0 transition flex items-center gap-1.5 border-b-2 cursor-pointer ${
              activeTab === 'projects'
                ? 'border-teal-700 text-teal-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Grid2X2 className="w-4 h-4" />
            <span>Project HK ({urgentCount})</span>
          </button>

          <button
            onClick={() => setActiveTab('reminder-simulator')}
            className={`py-2 px-3 text-xs font-bold whitespace-nowrap shrink-0 transition flex items-center gap-1.5 border-b-2 cursor-pointer ${
              activeTab === 'reminder-simulator'
                ? 'border-teal-700 text-teal-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <BarChart2 className="w-4 h-4" />
            <span>Pengingat H-14</span>
          </button>

          {currentUser.role === 'Admin' && (
            <button
              onClick={() => setActiveTab('users')}
              className={`py-2 px-3 text-xs font-bold whitespace-nowrap shrink-0 transition flex items-center gap-1.5 border-b-2 cursor-pointer ${
                activeTab === 'users'
                  ? 'border-teal-700 text-teal-800'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Tim & Pengaturan</span>
            </button>
          )}

          <button
            onClick={() => setActiveTab('code-export')}
            className={`py-2 px-3 text-xs font-bold whitespace-nowrap shrink-0 transition flex items-center gap-1.5 border-b-2 cursor-pointer ${
              activeTab === 'code-export'
                ? 'border-teal-700 text-teal-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Code2 className="w-4 h-4" />
            <span>Kode & Panduan</span>
          </button>
        </div>
      </div>
    </header>
  );
};
