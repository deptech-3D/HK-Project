import React, { useState } from 'react';
import {
  Home,
  ClipboardList,
  BarChart2,
  MoreHorizontal,
  Users,
  Code2,
  LogOut,
  X,
  Database,
  RotateCcw,
  Download
} from 'lucide-react';
import { UserAccount } from '../types';
import { useBackOverlay } from '../utils/backNavigation';
import hkproLogo from '../assets/images/hkpro_logo_crest_1797582730674.jpg';

interface BottomNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  currentUser: UserAccount;
  onLogout: () => void;
  onOpenSyncModal: () => void;
  onResetData: () => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  setActiveTab,
  currentUser,
  onLogout,
  onOpenSyncModal,
  onResetData
}) => {
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  useBackOverlay(showMoreMenu, () => setShowMoreMenu(false));

  const handleNav = (tab: string) => {
    setActiveTab(tab);
    setShowMoreMenu(false);
  };

  return (
    <>
      {showMoreMenu && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end justify-center p-3">
          <div className="bg-white rounded-3xl w-full max-w-md p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl overflow-hidden border border-teal-200 bg-[#0b3b3c] flex-shrink-0 shadow-xs">
                  <img src={hkproLogo} alt="Logo HK-PRO" className="w-full h-full object-cover" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900 leading-tight">HK-PRO HOUSEKEEPING</h3>
                  <p className="text-[11px] text-slate-500">Project & Maintenance Hub</p>
                </div>
              </div>
              <button
                onClick={() => setShowMoreMenu(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <button
                onClick={() => {
                  setShowMoreMenu(false);
                  const installBtn = document.querySelector('[title*="Install Aplikasi"]') as HTMLElement;
                  if (installBtn) installBtn.click();
                }}
                className="p-3 rounded-2xl border border-teal-200 bg-teal-50/70 hover:bg-teal-100 text-left transition flex items-center gap-2.5 cursor-pointer col-span-2 shadow-xs"
              >
                <div className="p-2 rounded-xl bg-teal-700 text-white shadow-xs">
                  <Download className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-bold text-teal-950">Install Aplikasi HK-PRO ke HP / PC</p>
                  <p className="text-[10px] text-teal-700">Pasang aplikasi dengan logo resmi HK-PRO di layar utama</p>
                </div>
              </button>

              {currentUser.role === 'Admin' && (
                <button
                  onClick={() => handleNav('users')}
                  className="p-3 rounded-2xl border border-slate-200 hover:border-teal-500 hover:bg-teal-50/50 text-left transition flex items-center gap-2.5 cursor-pointer"
                >
                  <div className="p-2 rounded-xl bg-teal-100 text-teal-700">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-900">Tim & Pengaturan</p>
                    <p className="text-[10px] text-slate-500">Kelola user & koneksi</p>
                  </div>
                </button>
              )}

              <button
                onClick={() => handleNav('code-export')}
                className="p-3 rounded-2xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 text-left transition flex items-center gap-2.5 cursor-pointer"
              >
                <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
                  <Code2 className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-bold text-slate-900">Kode & Panduan</p>
                  <p className="text-[10px] text-slate-500">Apps Script HK baru</p>
                </div>
              </button>

              <button
                onClick={() => {
                  setShowMoreMenu(false);
                  onOpenSyncModal();
                }}
                className="p-3 rounded-2xl border border-slate-200 hover:border-teal-500 hover:bg-teal-50/50 text-left transition flex items-center gap-2.5 cursor-pointer"
              >
                <div className="p-2 rounded-xl bg-teal-100 text-teal-700">
                  <Database className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-bold text-slate-900">Koneksi Sheets</p>
                  <p className="text-[10px] text-slate-500">Spreadsheet HK terpisah</p>
                </div>
              </button>

              <button
                onClick={() => {
                  setShowMoreMenu(false);
                  onResetData();
                }}
                className="p-3 rounded-2xl border border-slate-200 hover:border-amber-400 hover:bg-amber-50/50 text-left transition flex items-center gap-2.5 cursor-pointer"
              >
                <div className="p-2 rounded-xl bg-amber-100 text-amber-700">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-bold text-slate-900">Reset Contoh</p>
                  <p className="text-[10px] text-slate-500">Data awal project HK</p>
                </div>
              </button>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <div className="text-[11px] text-slate-500">
                Login sebagai: <strong className="text-slate-800">{currentUser.fullName}</strong>
              </div>
              <button
                onClick={() => {
                  setShowMoreMenu(false);
                  onLogout();
                }}
                className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Persistent Bottom Bar */}
      <nav className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-slate-200 z-40 py-1.5 px-4 shadow-lg shadow-slate-900/10 max-w-xl mx-auto rounded-t-2xl">
        <div className="flex items-center justify-around">
          <button
            onClick={() => handleNav('home')}
            className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition cursor-pointer ${
              activeTab === 'home'
                ? 'text-teal-700 font-bold'
                : 'text-slate-400 hover:text-slate-600 font-medium'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[10px] whitespace-nowrap">Beranda</span>
          </button>

          <button
            onClick={() => handleNav('projects')}
            className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition cursor-pointer ${
              activeTab === 'projects'
                ? 'text-teal-700 font-bold'
                : 'text-slate-400 hover:text-slate-600 font-medium'
            }`}
          >
            <ClipboardList className="w-5 h-5" />
            <span className="text-[10px] whitespace-nowrap">Project HK</span>
          </button>

          <button
            onClick={() => handleNav('reminder-simulator')}
            className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition cursor-pointer ${
              activeTab === 'reminder-simulator'
                ? 'text-teal-700 font-bold'
                : 'text-slate-400 hover:text-slate-600 font-medium'
            }`}
          >
            <BarChart2 className="w-5 h-5" />
            <span className="text-[10px] whitespace-nowrap">Pengingat</span>
          </button>

          <button
            onClick={() => setShowMoreMenu(true)}
            className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition cursor-pointer ${
              ['users', 'code-export'].includes(activeTab) || showMoreMenu
                ? 'text-teal-700 font-bold'
                : 'text-slate-400 hover:text-slate-600 font-medium'
            }`}
          >
            <MoreHorizontal className="w-5 h-5" />
            <span className="text-[10px] whitespace-nowrap">Lainnya</span>
          </button>
        </div>
      </nav>
    </>
  );
};
