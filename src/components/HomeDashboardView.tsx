import React, { useState, useRef } from 'react';
import {
  ClipboardList,
  AlertTriangle,
  Clock,
  CheckCircle2,
  ArrowRight,
  ChevronRight,
  Laptop,
  Building2,
  Sparkles,
  RefreshCw,
  Camera,
  Upload,
  X,
  Check,
  RotateCcw,
  Link2,
  Plus,
  ListChecks
} from 'lucide-react';
import { HousekeepingProject, UserAccount } from '../types';
import { HOUSEKEEPING_PROJECT_TEMPLATES, HousekeepingTemplate } from '../data/initialData';
import { calculateRemainingDays, getHumanDuration, PROJECT_ALERT_DAYS } from '../utils/projectUtils';
import { SyncStatus } from '../services/googleSyncService';
import { uploadFileToServer } from '../services/serverSyncService';
import defaultHkBanner from '../assets/images/hkpro_hero_banner_1797582715050.jpg';
import { useBackOverlay } from '../utils/backNavigation';

interface HomeDashboardViewProps {
  projects: HousekeepingProject[];
  currentUser: UserAccount;
  syncStatus: SyncStatus;
  propertyName: string;
  bannerImageUrl: string;
  onSavePropertyBranding: (newPropertyName: string, newBannerUrl: string) => Promise<void>;
  onSelectProject: (project: HousekeepingProject) => void;
  onCreateFromTemplate: (template: HousekeepingTemplate) => void;
  onNavigateTab: (tab: string, filter?: string) => void;
  onOpenSyncModal: () => void;
  onManualSync: () => void;
}

export const HomeDashboardView: React.FC<HomeDashboardViewProps> = ({
  projects,
  currentUser,
  syncStatus,
  propertyName,
  bannerImageUrl,
  onSavePropertyBranding,
  onSelectProject,
  onCreateFromTemplate,
  onNavigateTab,
  onOpenSyncModal,
  onManualSync
}) => {
  const [isBrandingModalOpen, setIsBrandingModalOpen] = useState(false);
  const [editPropertyName, setEditPropertyName] = useState(propertyName || 'Midtown Hotel Samarinda');
  const [editBannerUrl, setEditBannerUrl] = useState(bannerImageUrl || '');
  const [isUploadingBg, setIsUploadingBg] = useState(false);
  const [isSavingBranding, setIsSavingBranding] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useBackOverlay(isBrandingModalOpen, () => {
    if (!isSavingBranding) setIsBrandingModalOpen(false);
  });

  const isAdmin = currentUser?.role === 'Admin';
  const activeBannerSrc = bannerImageUrl && bannerImageUrl.trim() ? bannerImageUrl : defaultHkBanner;

  const formattedTodayIndo = React.useMemo(() => {
    try {
      return new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(new Date());
    } catch {
      return new Date().toLocaleDateString('id-ID');
    }
  }, []);

  const openBrandingModal = () => {
    setEditPropertyName(propertyName || 'Midtown Hotel Samarinda');
    setEditBannerUrl(bannerImageUrl || '');
    setIsBrandingModalOpen(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingBg(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64Data = reader.result as string;
        const uploaded = await uploadFileToServer(file.name, base64Data);
        if (uploaded && uploaded.fileUrl) {
          setEditBannerUrl(uploaded.fileUrl);
        } else {
          setEditBannerUrl(base64Data);
        }
        setIsUploadingBg(false);
      };
      reader.onerror = () => setIsUploadingBg(false);
      reader.readAsDataURL(file);
    } catch {
      setIsUploadingBg(false);
    }
  };

  const handleSaveBrandingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingBranding(true);
    await onSavePropertyBranding(
      editPropertyName.trim() || 'Midtown Hotel Samarinda',
      editBannerUrl.trim()
    );
    setIsSavingBranding(false);
    setIsBrandingModalOpen(false);
  };

  const stats = React.useMemo(() => {
    let warningCount = 0;
    let overdueCount = 0;
    let safeCount = 0;
    let completedCount = 0;

    projects.forEach((item) => {
      if (item.status === 'Selesai') {
        completedCount++;
        return;
      }
      const days = calculateRemainingDays(item.dueDate);
      if (days < 0) overdueCount++;
      else if (days <= PROJECT_ALERT_DAYS) warningCount++;
      else safeCount++;
    });

    return {
      total: projects.length,
      warningCount,
      overdueCount,
      safeCount,
      completedCount,
      urgentTotal: warningCount + overdueCount
    };
  }, [projects]);

  const urgentProjects = React.useMemo(() => {
    return projects
      .filter((item) => {
        if (item.status === 'Selesai') return false;
        const days = calculateRemainingDays(item.dueDate);
        return days <= PROJECT_ALERT_DAYS;
      })
      .sort((a, b) => calculateRemainingDays(a.dueDate) - calculateRemainingDays(b.dueDate));
  }, [projects]);

  return (
    <div className="space-y-5 max-w-5xl mx-auto pb-10">
      {/* 1. Connection & Storage Isolation Status Bar */}
      <div
        onClick={onOpenSyncModal}
        className="bg-white rounded-2xl p-3.5 shadow-xs border border-slate-200 flex items-center justify-between cursor-pointer hover:border-teal-300 transition"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 rounded-xl bg-teal-50 text-teal-700 flex-shrink-0">
            <Laptop className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-900">
              <span>{syncStatus.isConnected ? 'Terhubung ke Google Sheets HK' : 'Mode Lokal Terisolasi (Aman)'}</span>
              <span className="text-xs font-medium text-teal-700">
                &middot; {syncStatus.isConnected ? 'Cloud Sync Aktif' : 'Terpisah dari Data Perizinan'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
              {syncStatus.isConnected
                ? 'Data Project Housekeeping tersinkron ke spreadsheet khusus HK-PRO.'
                : 'Klik untuk menghubungkan Google Sheets & Drive baru khusus Housekeeping (opsional).'}
            </p>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
      </div>

      {/* 2. Welcome Hero Banner */}
      <div className="relative rounded-2xl overflow-hidden shadow-xl border border-slate-800/30 min-h-[220px] sm:min-h-[260px] flex flex-col justify-end p-5 sm:p-7 group bg-[#0b3b3c]">
        <img
          src={activeBannerSrc}
          alt={propertyName || 'Midtown Hotel Samarinda'}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.02]"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-[#041b1c]/90 via-[#041b1c]/45 to-slate-900/15" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#041b1c]/85 via-[#041b1c]/35 to-transparent" />

        {isAdmin && (
          <div className="absolute top-3.5 right-3.5 z-20">
            <button
              type="button"
              onClick={openBrandingModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950/65 hover:bg-slate-900/90 backdrop-blur-md text-white text-[11px] font-semibold border border-white/20 shadow-lg transition cursor-pointer whitespace-nowrap"
              title="Ubah Nama Property & Gambar Background"
            >
              <Camera className="w-3.5 h-3.5 text-amber-300" />
              <span>Ubah Property & Foto</span>
            </button>
          </div>
        )}

        <div className="relative z-10 flex items-end justify-between gap-4 w-full">
          <div className="space-y-1.5 max-w-[82%]">
            <div className="flex items-center gap-2 text-xs text-amber-300 font-semibold tracking-wide">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Housekeeping Excellence &middot; Cleanliness First</span>
            </div>

            <h2 className="text-xl sm:text-3xl font-black text-white tracking-tight leading-tight drop-shadow-md">
              Selamat datang, {currentUser.fullName || currentUser.username}
            </h2>

            <p className="text-xs sm:text-sm text-slate-200 font-medium">{formattedTodayIndo}</p>

            <div className="flex items-center gap-1.5 text-xs text-teal-100 pt-0.5">
              <Building2 className="w-3.5 h-3.5 text-amber-300 flex-shrink-0" />
              <span className="font-medium">{propertyName || 'Midtown Hotel Samarinda'}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onManualSync}
            title="Sinkronkan Data Sekarang"
            className="w-10 h-10 rounded-full bg-slate-950/60 hover:bg-slate-900/85 backdrop-blur-md border border-white/20 flex items-center justify-center text-white shadow-lg transition cursor-pointer flex-shrink-0 mb-1"
          >
            <RefreshCw className={`w-4 h-4 ${syncStatus.isLoading ? 'animate-spin text-amber-300' : ''}`} />
          </button>
        </div>
      </div>

      {/* Modal Pengaturan Property & Background */}
      {isBrandingModalOpen && isAdmin && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div className="bg-[#0b3b3c] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-white/10 text-amber-300 border border-white/15">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white">Pengaturan Property & Banner HK-PRO</h3>
                  <p className="text-[11px] text-teal-200">Tersimpan di server untuk seluruh perangkat</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsBrandingModalOpen(false)}
                className="text-teal-200 hover:text-white p-1 rounded-lg transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBrandingSubmit} className="p-5 space-y-4 text-xs">
              <div className="relative h-36 rounded-xl overflow-hidden border border-slate-200 bg-[#0b3b3c]">
                <img
                  src={editBannerUrl && editBannerUrl.trim() ? editBannerUrl : defaultHkBanner}
                  alt="Preview Banner"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
                <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                  <span className="text-[10px] text-amber-300 font-semibold">Housekeeping Excellence</span>
                  <h4 className="text-sm font-black mt-0.5 truncate">
                    Selamat datang, {currentUser.fullName || currentUser.username}
                  </h4>
                  <p className="text-[11px] text-slate-300 flex items-center gap-1 mt-0.5">
                    <Building2 className="w-3 h-3 text-amber-300" />
                    <span>{editPropertyName || 'Midtown Hotel Samarinda'}</span>
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-teal-700" />
                  <span>Nama Property / Hotel:</span>
                </label>
                <input
                  type="text"
                  value={editPropertyName}
                  onChange={(e) => setEditPropertyName(e.target.value)}
                  placeholder="Contoh: Midtown Hotel Samarinda"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-teal-600"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="font-bold text-slate-700 flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-teal-700" />
                  <span>Gambar Background Banner:</span>
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploadingBg}
                    className="px-3.5 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold border border-teal-200 flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isUploadingBg ? 'Mengunggah Foto...' : 'Upload Foto dari Perangkat'}</span>
                  </button>

                  {editBannerUrl && (
                    <button
                      type="button"
                      onClick={() => setEditBannerUrl('')}
                      className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Gunakan Gambar Default</span>
                    </button>
                  )}
                </div>

                <div className="relative pt-1">
                  <input
                    type="text"
                    value={editBannerUrl}
                    onChange={(e) => setEditBannerUrl(e.target.value)}
                    placeholder="Atau tempel URL gambar (https://...) / kosongkan untuk default"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 font-mono text-[11px] focus:outline-none focus:ring-2 focus:ring-teal-600 pr-8"
                  />
                  <Link2 className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3.5 pointer-events-none" />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsBrandingModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingBranding || isUploadingBg}
                  className="px-5 py-2 rounded-xl bg-[#0b3b3c] hover:bg-[#0f4c4c] text-white font-bold shadow-sm flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>{isSavingBranding ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Urgent Projects Card */}
      <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Project Prioritas & Mendekati Target</h3>
            <p className="text-[11px] text-slate-500">Tenggat &le; {PROJECT_ALERT_DAYS} hari atau melewati target selesai</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('projects', 'ALL')}
            className="text-xs font-bold text-teal-700 hover:text-teal-900 flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <span>Lihat Semua</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {urgentProjects.length === 0 ? (
          <div className="py-4 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Semua project housekeeping dalam jadwal aman atau sudah selesai.</span>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {urgentProjects.slice(0, 4).map((item) => {
              const days = calculateRemainingDays(item.dueDate);
              const isPast = days < 0;
              const dur = getHumanDuration(item.dueDate);
              const label = isPast
                ? `Lewat ${Math.abs(days) >= 30 ? dur.shortText : `${Math.abs(days)} hr`}`
                : days === 0
                ? 'Hari Ini'
                : `H-${days}`;

              return (
                <div
                  key={item.id}
                  onClick={() => onSelectProject(item)}
                  className="flex items-center justify-between gap-3 py-3 px-2 rounded-xl hover:bg-slate-50 transition cursor-pointer group"
                >
                  <div className="min-w-0 flex-1">
                    <h4 className="font-bold text-slate-900 text-xs sm:text-sm truncate group-hover:text-teal-700 transition">
                      {item.projectName}
                    </h4>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5 truncate">
                      <span>{item.areaCode}</span>
                      <span aria-hidden="true">&middot;</span>
                      <span>{item.teamOrVendor}</span>
                      <span aria-hidden="true">&middot;</span>
                      <span className="font-mono tabular-nums font-semibold text-teal-700">{item.progressPercent}%</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border whitespace-nowrap tabular-nums ${
                        isPast
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {label}
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. KPI Grid Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div
          onClick={() => onNavigateTab('projects', 'ALL')}
          className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:border-teal-400 transition cursor-pointer flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600">Total Project</span>
            <ClipboardList className="w-4 h-4 text-teal-700" />
          </div>
          <div className="mt-3">
            <p className="text-3xl font-black text-slate-900 tracking-tight tabular-nums">{stats.total}</p>
            <p className="text-[11px] text-slate-500 mt-1">Program kerja aktif & arsip</p>
          </div>
        </div>

        <div
          onClick={() => onNavigateTab('projects', 'WARNING')}
          className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:border-amber-400 transition cursor-pointer flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-700">Target H-14</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-3">
            <p className="text-3xl font-black text-slate-900 tracking-tight tabular-nums">{stats.warningCount}</p>
            <p className="text-[11px] text-slate-500 mt-1">&le; {PROJECT_ALERT_DAYS} hari menuju tenggat</p>
          </div>
        </div>

        <div
          onClick={() => onNavigateTab('projects', 'EXPIRED')}
          className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:border-rose-400 transition cursor-pointer flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-rose-700">Terlambat</span>
            <Clock className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-3">
            <p className="text-3xl font-black text-slate-900 tracking-tight tabular-nums">{stats.overdueCount}</p>
            <p className="text-[11px] text-slate-500 mt-1">Melewati target selesai</p>
          </div>
        </div>

        <div
          onClick={() => onNavigateTab('projects', 'COMPLETED')}
          className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:border-emerald-400 transition cursor-pointer flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-700">Selesai & QC</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-3">
            <p className="text-3xl font-black text-slate-900 tracking-tight tabular-nums">{stats.completedCount}</p>
            <p className="text-[11px] text-slate-500 mt-1">Terjadwal aman: {stats.safeCount}</p>
          </div>
        </div>
      </div>

      {/* 5. Rekomendasi Program Kerja / Template Project Housekeeping */}
      <div className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <ListChecks className="w-4 h-4 text-teal-700" />
              <span>Rekomendasi Project Housekeeping (Siap Pakai)</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Klik salah satu program di bawah untuk langsung membuat project baru lengkap dengan checklist SOP-nya.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {HOUSEKEEPING_PROJECT_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onCreateFromTemplate(tpl)}
              className="text-left p-3.5 rounded-xl border border-slate-200 hover:border-teal-500 hover:bg-teal-50/40 transition flex items-start justify-between gap-3 group cursor-pointer"
            >
              <div className="min-w-0 space-y-1">
                <div className="text-[11px] text-teal-700 font-semibold">
                  {tpl.category} &middot; {tpl.recommendedCycle}
                </div>
                <h4 className="font-bold text-slate-900 text-xs sm:text-sm group-hover:text-teal-800 transition">
                  {tpl.title}
                </h4>
                <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-2">{tpl.description}</p>
              </div>
              <span className="p-2 rounded-lg bg-slate-100 group-hover:bg-teal-700 group-hover:text-white text-slate-600 transition flex-shrink-0">
                <Plus className="w-4 h-4" />
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
