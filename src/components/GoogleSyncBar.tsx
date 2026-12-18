import React from 'react';
import {
  Database,
  RefreshCw,
  ShieldCheck,
  Settings,
  Link,
  Clock
} from 'lucide-react';
import { SyncStatus } from '../services/googleSyncService';

interface GoogleSyncBarProps {
  syncStatus: SyncStatus;
  onOpenSyncModal: () => void;
  onManualSync: () => void;
  onToggleAutoSync: () => void;
}

export const GoogleSyncBar: React.FC<GoogleSyncBarProps> = ({
  syncStatus,
  onOpenSyncModal,
  onManualSync,
  onToggleAutoSync
}) => {
  return (
    <div
      className={`p-4 rounded-2xl border transition shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 ${
        syncStatus.isConnected
          ? 'bg-gradient-to-r from-emerald-50 via-teal-50/50 to-white border-emerald-300'
          : 'bg-gradient-to-r from-teal-50/70 via-slate-50 to-white border-teal-200'
      }`}
    >
      <div className="flex items-start sm:items-center gap-3">
        <div
          className={`p-2.5 rounded-xl shadow-xs flex-shrink-0 ${
            syncStatus.isConnected ? 'bg-emerald-600 text-white' : 'bg-[#0b3b3c] text-amber-300'
          }`}
        >
          {syncStatus.isConnected ? <Database className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
        </div>

        <div className="space-y-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-extrabold text-slate-900 text-xs sm:text-sm">
              {syncStatus.isConnected
                ? 'Terhubung ke Google Sheets HK-PRO'
                : 'Database Lokal HK-PRO Terisolasi'}
            </h3>
            <span className="text-[11px] font-semibold text-teal-700">
              &middot; {syncStatus.isConnected ? 'Cloud Sync Aktif' : 'Terpisah dari Sistem Perizinan'}
            </span>
          </div>

          <p className="text-[11px] text-slate-600 leading-normal">
            {syncStatus.isConnected ? (
              <span>
                Data Project Housekeeping sinkron dua arah.{' '}
                {syncStatus.lastSyncedAt ? `Terakhir diperbarui: ${syncStatus.lastSyncedAt}` : 'Siap sinkronisasi.'}
              </span>
            ) : (
              <span>
                Koneksi Google Sheets/Drive lama telah diputus agar tidak mengganggu aplikasi Perizinan. Sambungkan URL Apps Script HK baru jika ingin sinkronisasi cloud.
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap justify-end">
        {syncStatus.isConnected ? (
          <>
            <button
              onClick={onToggleAutoSync}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                syncStatus.autoSync
                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                  : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
              }`}
              title="Perbarui otomatis data setiap 30 detik"
            >
              <Clock className="w-3.5 h-3.5 text-emerald-600" />
              <span>Auto-Sync: {syncStatus.autoSync ? 'Aktif (30s)' : 'Mati'}</span>
            </button>

            <button
              onClick={onManualSync}
              disabled={syncStatus.isLoading}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncStatus.isLoading ? 'animate-spin' : ''}`} />
              <span>{syncStatus.isLoading ? 'Menyinkronkan...' : 'Sinkronkan Sekarang'}</span>
            </button>
          </>
        ) : (
          <button
            onClick={onOpenSyncModal}
            className="px-4 py-2 rounded-xl bg-[#0b3b3c] hover:bg-[#0f4c4c] text-white font-bold text-xs shadow-xs transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Link className="w-3.5 h-3.5 text-amber-300" />
            <span>Hubungkan Sheets HK Baru</span>
          </button>
        )}

        <button
          onClick={onOpenSyncModal}
          title="Pengaturan Koneksi Google Apps Script HK"
          className="p-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 transition cursor-pointer"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
