import React, { useState, useEffect, useRef } from 'react';
import {
  Users,
  UserPlus,
  ShieldCheck,
  User,
  Trash2,
  Edit,
  CheckCircle,
  XCircle,
  Mail,
  Shield,
  Clock,
  Eye,
  EyeOff,
  Link2,
  FolderOpen,
  RefreshCw,
  Save,
  ExternalLink,
  CheckCircle2,
  Check,
  HardDrive,
  FileSpreadsheet,
  Cloud,
  AlertTriangle,
  Building2,
  Camera,
  Upload,
  RotateCcw
} from 'lucide-react';
import { UserAccount, UserRole } from '../types';
import { extractDriveFolderId, testGoogleAppsScriptConnection } from '../services/googleSyncService';
import { uploadFileToServer } from '../services/serverSyncService';
import { useBackOverlay } from '../utils/backNavigation';

interface UserManagementViewProps {
  users: UserAccount[];
  currentUser: UserAccount;
  onAddUser: (user: Omit<UserAccount, 'id'>) => void;
  onUpdateUser: (id: string, updated: Partial<UserAccount>) => void;
  onDeleteUser: (id: string) => void;
  webAppUrl?: string;
  spreadsheetUrl?: string;
  driveFolderId?: string;
  propertyName?: string;
  bannerImageUrl?: string;
  onSaveConfig?: (
    webAppUrl: string,
    driveFolderId: string,
    spreadsheetUrl?: string,
    propertyName?: string,
    bannerImageUrl?: string
  ) => Promise<boolean>;
  onSyncAll?: () => Promise<void>;
  onSyncProjects?: () => Promise<void>;
  onSyncUsers?: () => Promise<void>;
  isSyncing?: boolean;
  lastSyncedAt?: string | null;
  projectCount?: number;
}

export const UserManagementView: React.FC<UserManagementViewProps> = ({
  users,
  currentUser,
  onAddUser,
  onUpdateUser,
  onDeleteUser,
  webAppUrl = '',
  spreadsheetUrl = '',
  driveFolderId = '',
  propertyName = 'Midtown Hotel Samarinda',
  bannerImageUrl = '',
  onSaveConfig,
  onSyncAll,
  onSyncProjects,
  onSyncUsers,
  isSyncing = false,
  lastSyncedAt = null,
  projectCount = 0
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  useBackOverlay(isModalOpen, () => setIsModalOpen(false));
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('Staff');
  const [active, setActive] = useState(true);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());
  const [showModalPassword, setShowModalPassword] = useState(false);

  const [inputUrl, setInputUrl] = useState(webAppUrl || spreadsheetUrl || '');
  const [inputFolder, setInputFolder] = useState(driveFolderId || '');
  const [inputPropertyName, setInputPropertyName] = useState(propertyName || 'Midtown Hotel Samarinda');
  const [inputBannerUrl, setInputBannerUrl] = useState(bannerImageUrl || '');
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const bannerFileRef = useRef<HTMLInputElement>(null);

  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [configSaveSuccess, setConfigSaveSuccess] = useState(false);
  const [isTestingConn, setIsTestingConn] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string; errorType?: string } | null>(null);

  useEffect(() => {
    setInputUrl(webAppUrl || spreadsheetUrl || '');
  }, [webAppUrl, spreadsheetUrl]);

  useEffect(() => {
    setInputFolder(driveFolderId || '');
  }, [driveFolderId]);

  useEffect(() => {
    if (propertyName) setInputPropertyName(propertyName);
  }, [propertyName]);

  useEffect(() => {
    setInputBannerUrl(bannerImageUrl || '');
  }, [bannerImageUrl]);

  const cleanFolderId = extractDriveFolderId(inputFolder);
  const isSpreadsheetLink = inputUrl.includes('docs.google.com/spreadsheets');
  const isAppsScriptUrl = inputUrl.includes('script.google.com/macros/s');

  const handleBannerFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingBanner(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64Data = reader.result as string;
        const uploaded = await uploadFileToServer(file.name, base64Data);
        if (uploaded && uploaded.fileUrl) {
          setInputBannerUrl(uploaded.fileUrl);
        } else {
          setInputBannerUrl(base64Data);
        }
        setIsUploadingBanner(false);
      };
      reader.onerror = () => setIsUploadingBanner(false);
      reader.readAsDataURL(file);
    } catch {
      setIsUploadingBanner(false);
    }
  };

  const handleTestConnection = async () => {
    if (!inputUrl.trim()) return;
    setIsTestingConn(true);
    setTestResult(null);
    const res = await testGoogleAppsScriptConnection(inputUrl.trim());
    setTestResult(res);
    setIsTestingConn(false);
  };

  const handleSaveIntegration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveConfig) return;

    setIsSavingConfig(true);
    const trimmedUrl = inputUrl.trim();
    const targetWebAppUrl = trimmedUrl;
    const targetSpreadsheetUrl = isSpreadsheetLink ? trimmedUrl : spreadsheetUrl;

    const success = await onSaveConfig(
      targetWebAppUrl,
      cleanFolderId,
      targetSpreadsheetUrl,
      inputPropertyName.trim() || 'Midtown Hotel Samarinda',
      inputBannerUrl.trim()
    );
    setIsSavingConfig(false);
    if (success) {
      setConfigSaveSuccess(true);
      setTimeout(() => setConfigSaveSuccess(false), 4000);
    }
  };

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const openAddModal = () => {
    setEditingUserId(null);
    setUsername('');
    setFullName('');
    setEmail('');
    setPassword('');
    setShowModalPassword(false);
    setRole('Staff');
    setActive(true);
    setIsModalOpen(true);
  };

  const openEditModal = (user: UserAccount) => {
    setEditingUserId(user.id);
    setUsername(user.username);
    setFullName(user.fullName);
    setEmail(user.email);
    setPassword(user.password || '');
    setShowModalPassword(false);
    setRole(user.role);
    setActive(user.active);
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingUserId) {
      onUpdateUser(editingUserId, {
        username,
        fullName,
        email,
        password: password || undefined,
        role,
        active
      });
    } else {
      onAddUser({
        username,
        fullName,
        email,
        password: password || '123456',
        role,
        active
      });
    }
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-teal-100 text-teal-800 rounded-lg">
              <Users className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              Manajemen Tim Housekeeping &amp; Pengaturan
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Kelola akun Executive Housekeeper, Floor Supervisor, dan Room Attendant. Seluruh data HK-PRO terpisah dari sistem Perizinan.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="px-4 py-2.5 text-xs font-bold text-white bg-[#0b3b3c] hover:bg-[#0f4c4c] rounded-xl shadow-md transition flex items-center gap-2 self-start md:self-auto cursor-pointer whitespace-nowrap"
        >
          <UserPlus className="w-4 h-4" />
          <span>Tambah Anggota Tim</span>
        </button>
      </div>

      {/* Role Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-teal-50/70 border border-teal-200">
          <div className="flex items-center gap-2 font-bold text-teal-950 text-sm mb-2">
            <ShieldCheck className="w-4 h-4 text-teal-700" />
            <span>Role: ADMIN (Executive Housekeeper)</span>
          </div>
          <ul className="text-xs text-teal-900 space-y-1 list-disc list-inside">
            <li>Melihat seluruh jadwal, progres, dan statistik Housekeeping Project.</li>
            <li>Membuat, mengedit, melakukan QC akhir, dan menghapus project.</li>
            <li>Mengelola akun tim, branding properti, dan koneksi Google Sheets HK baru.</li>
            <li>Mengunduh laporan CSV &amp; menjalankan simulasi pengingat H-14.</li>
          </ul>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
          <div className="flex items-center gap-2 font-bold text-slate-800 text-sm mb-2">
            <User className="w-4 h-4 text-slate-600" />
            <span>Role: STAFF (Floor Supervisor / Houseman Leader)</span>
          </div>
          <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside">
            <li>Melihat daftar project, tenggat waktu, dan checklist SOP area kerja.</li>
            <li>Memperbarui progres harian, mencentang checklist, dan mengubah status ke Menunggu QC.</li>
            <li>Mengunggah foto Before/After pengerjaan ke folder Drive HK.</li>
            <li>Tidak dapat menghapus project atau mengubah pengaturan akun tim.</li>
          </ul>
        </div>
      </div>

      {/* Cloud & Branding Settings Panel */}
      <div className="bg-gradient-to-br from-[#062324] via-[#0b3b3c] to-slate-900 text-white rounded-2xl p-6 border border-teal-900 shadow-lg relative overflow-hidden">
        <div className="relative z-10 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-white/15 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-white/10 text-amber-300 border border-amber-300/30">
                <Cloud className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  Pengaturan Property, Banner &amp; Sinkronisasi Google Sheets HK
                </h3>
                <p className="text-xs text-teal-200 mt-0.5">
                  Biarkan kolom Google URL kosong jika ingin berjalan murni pada database HK-PRO terisolasi.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start md:self-auto flex-wrap tabular-nums">
              <div className="bg-white/10 px-3 py-1.5 rounded-lg border border-white/15 text-xs">
                <span className="text-teal-200">Total Akun:</span>{' '}
                <strong className="text-white font-mono">{users.length} User</strong>
              </div>
              <div className="bg-white/10 px-3 py-1.5 rounded-lg border border-white/15 text-xs">
                <span className="text-teal-200">Total Project:</span>{' '}
                <strong className="text-white font-mono">{projectCount} Project</strong>
              </div>
              {lastSyncedAt && (
                <div className="bg-white/10 px-3 py-1.5 rounded-lg border border-white/15 text-xs">
                  <span className="text-teal-200">Sync:</span>{' '}
                  <strong className="text-emerald-300 font-mono">{lastSyncedAt}</strong>
                </div>
              )}
            </div>
          </div>

          <form onSubmit={handleSaveIntegration} className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* 1. Google Sheets / Web App URL */}
              <div className="space-y-2 bg-slate-900/50 p-4 rounded-xl border border-white/10">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-200 flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                    <span>1. URL Web App Apps Script HK atau Spreadsheet Baru (Opsional):</span>
                  </label>
                  {isSpreadsheetLink && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-900/60 text-emerald-300">
                      Link Spreadsheet
                    </span>
                  )}
                  {isAppsScriptUrl && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-teal-900/60 text-teal-200">
                      Web App Exec
                    </span>
                  )}
                </div>

                <div className="relative">
                  <input
                    type="text"
                    value={inputUrl}
                    onChange={(e) => setInputUrl(e.target.value)}
                    placeholder="Kosongkan untuk mode lokal terisolasi, atau tempel URL Apps Script HK baru..."
                    className="w-full bg-slate-950/80 border border-slate-700 rounded-lg px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400 font-mono pr-9"
                  />
                  <Link2 className="w-4 h-4 text-slate-500 absolute right-3 top-3 pointer-events-none" />
                </div>

                <div className="flex items-center justify-between text-[11px] text-teal-200/80 pt-1">
                  <span>Pastikan menggunakan Spreadsheet berbeda dari Perizinan.</span>
                  <button
                    type="button"
                    onClick={handleTestConnection}
                    disabled={isTestingConn || !inputUrl.trim()}
                    className="text-amber-300 hover:text-amber-200 font-bold flex items-center gap-1 cursor-pointer disabled:opacity-40"
                  >
                    <RefreshCw className={`w-3 h-3 ${isTestingConn ? 'animate-spin' : ''}`} />
                    <span>{isTestingConn ? 'Menguji...' : 'Uji Koneksi'}</span>
                  </button>
                </div>

                {testResult && (
                  <div
                    className={`p-3 rounded-lg border text-xs mt-2 ${
                      testResult.success
                        ? 'bg-emerald-950/80 border-emerald-700/80 text-emerald-200'
                        : 'bg-rose-950/80 border-rose-700/80 text-rose-200'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {testResult.success ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="font-bold">
                          {testResult.success ? 'Koneksi Berhasil!' : 'Perhatian Konfigurasi:'}
                        </div>
                        <p className="text-[11px] leading-relaxed">{testResult.message}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Drive Folder */}
              <div className="space-y-2 bg-slate-900/50 p-4 rounded-xl border border-white/10">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-200 flex items-center gap-2">
                    <FolderOpen className="w-4 h-4 text-amber-300" />
                    <span>2. Folder Google Drive Foto Before/After HK (Opsional):</span>
                  </label>
                  {cleanFolderId && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-amber-900/60 text-amber-300 font-mono">
                      ID: {cleanFolderId.slice(0, 10)}...
                    </span>
                  )}
                </div>

                <div className="relative">
                  <input
                    type="text"
                    value={inputFolder}
                    onChange={(e) => setInputFolder(e.target.value)}
                    placeholder="Tempel Link Folder Google Drive HK baru (jika ada)..."
                    className="w-full bg-slate-950/80 border border-slate-700 rounded-lg px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400 font-mono pr-9"
                  />
                  <HardDrive className="w-4 h-4 text-slate-500 absolute right-3 top-3 pointer-events-none" />
                </div>

                <div className="flex items-center justify-between text-[11px] text-teal-200/80 pt-1">
                  <span>Foto tersimpan di server lokal jika kolom ini kosong.</span>
                  {cleanFolderId && (
                    <a
                      href={`https://drive.google.com/drive/folders/${cleanFolderId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-amber-300 hover:text-amber-200 flex items-center gap-1 font-medium"
                    >
                      <span>Buka Folder</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>

              {/* 3. Nama Property */}
              <div className="space-y-2 bg-slate-900/50 p-4 rounded-xl border border-white/10">
                <label className="text-xs font-bold text-slate-200 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-teal-300" />
                  <span>3. Nama Property / Hotel (Ditampilkan di Beranda):</span>
                </label>
                <input
                  type="text"
                  value={inputPropertyName}
                  onChange={(e) => setInputPropertyName(e.target.value)}
                  placeholder="Contoh: Midtown Hotel Samarinda"
                  className="w-full bg-slate-950/80 border border-slate-700 rounded-lg px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400 font-semibold"
                />
              </div>

              {/* 4. Banner Background */}
              <div className="space-y-2 bg-slate-900/50 p-4 rounded-xl border border-white/10">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-200 flex items-center gap-2">
                    <Camera className="w-4 h-4 text-amber-300" />
                    <span>4. Gambar Banner Beranda HK-PRO:</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      ref={bannerFileRef}
                      type="file"
                      accept="image/*"
                      onChange={handleBannerFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => bannerFileRef.current?.click()}
                      disabled={isUploadingBanner}
                      className="text-[10px] px-2.5 py-1 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold flex items-center gap-1 transition cursor-pointer disabled:opacity-50"
                    >
                      <Upload className="w-3 h-3" />
                      <span>{isUploadingBanner ? 'Mengunggah...' : 'Upload Foto'}</span>
                    </button>
                    {inputBannerUrl && (
                      <button
                        type="button"
                        onClick={() => setInputBannerUrl('')}
                        className="text-[10px] px-2 py-1 rounded bg-slate-700 hover:bg-slate-600 text-slate-200 flex items-center gap-1 transition cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Default</span>
                      </button>
                    )}
                  </div>
                </div>
                <input
                  type="text"
                  value={inputBannerUrl}
                  onChange={(e) => setInputBannerUrl(e.target.value)}
                  placeholder="Kosongkan untuk foto default Housekeeping..."
                  className="w-full bg-slate-950/80 border border-slate-700 rounded-lg px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400 font-mono"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="submit"
                  disabled={isSavingConfig}
                  className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shadow-md transition flex items-center justify-center gap-2 cursor-pointer w-full sm:w-auto disabled:opacity-50"
                >
                  {isSavingConfig ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : configSaveSuccess ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>
                    {isSavingConfig
                      ? 'Menyimpan...'
                      : configSaveSuccess
                      ? 'Konfigurasi Tersimpan!'
                      : 'Simpan Konfigurasi HK-PRO'}
                  </span>
                </button>

                {configSaveSuccess && (
                  <span className="text-xs text-emerald-300 flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Tersimpan!
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto justify-end">
                {onSyncAll && (
                  <button
                    type="button"
                    onClick={onSyncAll}
                    disabled={isSyncing || (!inputUrl && !webAppUrl)}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition flex items-center gap-2 cursor-pointer disabled:opacity-40"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                    <span>{isSyncing ? 'Menyinkronkan...' : 'Sinkronkan Project & User'}</span>
                  </button>
                )}

                {onSyncProjects && (
                  <button
                    type="button"
                    onClick={onSyncProjects}
                    disabled={isSyncing || (!inputUrl && !webAppUrl)}
                    className="px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-amber-300" />
                    <span>Data Project</span>
                  </button>
                )}

                {onSyncUsers && (
                  <button
                    type="button"
                    onClick={onSyncUsers}
                    disabled={isSyncing || (!inputUrl && !webAppUrl)}
                    className="px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                  >
                    <Users className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Akun User</span>
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-sm text-slate-800">Daftar Akun Tim Housekeeping ({users.length})</h3>
          <span className="text-xs text-slate-400">Role RBAC</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs md:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                <th className="py-3 px-6">Pengguna</th>
                <th className="py-3 px-6">Username</th>
                <th className="py-3 px-6">Email</th>
                <th className="py-3 px-6">Password</th>
                <th className="py-3 px-6">Peran (Role)</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const isCurrent = u.id === currentUser.id;
                return (
                  <tr key={u.id} className="hover:bg-slate-50 transition">
                    <td className="py-3.5 px-6">
                      <div className="font-bold text-slate-900 flex items-center gap-2">
                        <span>{u.fullName}</span>
                        {isCurrent && (
                          <span className="text-[10px] px-1.5 py-0.5 bg-teal-100 text-teal-800 font-bold rounded">
                            Anda
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">{u.id}</span>
                    </td>
                    <td className="py-3.5 px-6 font-mono text-xs text-slate-700">{u.username}</td>
                    <td className="py-3.5 px-6 text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        <span>{u.email}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-6 font-mono text-xs">
                      <div className="flex items-center gap-2">
                        <span>{revealedIds.has(u.id) ? u.password : '••••••••'}</span>
                        <button
                          type="button"
                          onClick={() => toggleReveal(u.id)}
                          className="text-slate-400 hover:text-slate-600 transition cursor-pointer"
                        >
                          {revealedIds.has(u.id) ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-6">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                          u.role === 'Admin' ? 'bg-teal-100 text-teal-800' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        <Shield className="w-3 h-3" />
                        <span>{u.role}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-6">
                      {u.active ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 font-medium text-xs">
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Aktif</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-500 font-medium text-xs">
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Nonaktif</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEditModal(u)}
                          className="p-1.5 text-teal-700 hover:bg-teal-50 rounded-lg transition cursor-pointer"
                          title="Edit Pengguna"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        {!isCurrent && (
                          <button
                            onClick={() => onDeleteUser(u.id)}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                            title="Hapus Pengguna"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit User Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-100">
            <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-teal-700" />
              <span>{editingUserId ? 'Edit Akun Tim HK' : 'Tambah Akun Tim Housekeeping'}</span>
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap &amp; Jabatan
                </label>
                <input
                  type="text"
                  required
                  placeholder="Mis: Rina Kusuma (Floor Supervisor)"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Username (Login)</label>
                <input
                  type="text"
                  required
                  placeholder="Mis: spv.rina"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s+/g, ''))}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Notifikasi</label>
                <input
                  type="email"
                  required
                  placeholder="hk.spv@midtownhotel.co.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                <div className="relative">
                  <input
                    type={showModalPassword ? 'text' : 'password'}
                    required={!editingUserId}
                    placeholder={editingUserId ? 'Kosongkan jika tidak diubah' : 'Minimal 4 karakter'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none pr-8 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowModalPassword(!showModalPassword)}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showModalPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Peran (Role)</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none bg-white"
                  >
                    <option value="Staff">Staff (Supervisor / Leader)</option>
                    <option value="Admin">Admin (Exec. Housekeeper)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status Akun</label>
                  <select
                    value={active ? '1' : '0'}
                    onChange={(e) => setActive(e.target.value === '1')}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none bg-white"
                  >
                    <option value="1">Aktif</option>
                    <option value="0">Nonaktif</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-lg transition font-medium cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs bg-[#0b3b3c] hover:bg-[#0f4c4c] text-white rounded-lg transition font-bold shadow-md cursor-pointer"
                >
                  Simpan Akun
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
